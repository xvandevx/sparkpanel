import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Transaction } from 'sequelize';
import { WebhookEvent, WebhookSignal } from './webhook-event.model';
import { HookEvent, hookTargetOf } from './webhook-lists';

/** Правка записи так, как её видит журнал: что было и что стало. */
export interface RecordChange {
  listKey: string;
  recordId: string | number;
  action: 'create' | 'update' | 'delete';
  /** Поля, которые поменялись (у правки); только `isActive` — это включение или выключение */
  fields?: string[];
  /** Активность после правки — чтобы отличить включение от выключения */
  isActive?: unknown;
}

/**
 * Очередь веб-хуков: разделы панели сообщают сюда о правках, а отправляет
 * их на сайт `WebhookDispatcherService`, раз в секунду. Здесь только запись
 * строки в той же транзакции, что и правка: сохранение записи сайт не ждёт.
 *
 * Модуль без зависимостей — его подключают журнал, значения свойств, домены,
 * файлы и настройки списков, и кольца импортов не возникает.
 */
@Injectable()
export class WebhookEventsService {
  constructor(
    @InjectModel(WebhookEvent) private readonly eventRepo: typeof WebhookEvent,
  ) {}

  /** Правка записи. Список, которого хук не касается, ничего не пишет. */
  async recordChanged(
    change: RecordChange,
    transaction?: Transaction,
  ): Promise<void> {
    const target = hookTargetOf(change.listKey);
    const recordId = Number(change.recordId);
    if (!target || !Number.isInteger(recordId)) return;
    await this.eventRepo.create(
      { ...target, recordId, action: actionOf(change) },
      { transaction },
    );
  }

  /** Черновик записи опубликован. */
  async published(
    listKey: string,
    recordId: string,
    transaction?: Transaction,
  ): Promise<void> {
    const target = hookTargetOf(listKey);
    const id = Number(recordId);
    if (!target || !Number.isInteger(id)) return;
    await this.eventRepo.create(
      { ...target, recordId: id, action: HookEvent.Publish },
      { transaction },
    );
  }

  /** В настройках списка поменяли свойства или варианты «Списка». */
  async propertiesChanged(
    listKey: string,
    transaction?: Transaction,
  ): Promise<void> {
    const target = hookTargetOf(listKey);
    if (!target) return;
    await this.eventRepo.create(
      { ...target, recordId: null, action: HookEvent.Properties },
      { transaction },
    );
  }

  /** Номер последнего события: новый или включённый хук начинает после него. */
  async lastId(): Promise<number> {
    const max = (await this.eventRepo.max('id')) as number | null;
    return max ?? 0;
  }

  /** Сбросить кеш у всех хуков: кнопка в «Веб-хуках» и восстановление из копии. */
  async reset(transaction?: Transaction): Promise<void> {
    await this.eventRepo.create(
      {
        list: null,
        contentId: null,
        recordId: null,
        action: WebhookSignal.Reset,
      },
      { transaction },
    );
  }
}

/** Правка, которая только включила или выключила запись, — отдельное событие. */
function actionOf(change: RecordChange): HookEvent {
  if (change.action === 'create') return HookEvent.Create;
  if (change.action === 'delete') return HookEvent.Delete;
  const fields = change.fields ?? [];
  if (fields.length === 1 && fields[0] === 'isActive') {
    return change.isActive === true ? HookEvent.Activate : HookEvent.Deactivate;
  }
  return HookEvent.Update;
}
