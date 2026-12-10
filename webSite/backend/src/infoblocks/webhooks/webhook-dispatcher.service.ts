import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { createHash, createHmac, randomBytes } from 'crypto';
import { Op } from 'sequelize';
import { Contents } from '../contents/contents.model';
import {
  DeliveryEvent,
  DeliveryStatus,
  WebhookDelivery,
} from './deliveries/webhook-delivery.model';
import { WebhookEvent, WebhookSignal } from './events/webhook-event.model';
import { WebhookEventsService } from './events/webhook-events.service';
import {
  HookEvent,
  HookList,
  hookApiKey,
  hookListName,
} from './events/webhook-lists';
import { Webhooks } from './webhooks.model';
import { HookConfig, WebhooksService } from './webhooks.service';

/** Раз в секунду: собрать новые изменения и отправить, что пора. */
const TICK_MS = 1_000;
/** Сайт отвечает за это время — иначе попытка не удалась. */
const TIMEOUT_MS = 10_000;
/** Ответ сайта храним не длиннее: в журнале он нужен, чтобы понять ошибку. */
const RESPONSE_LIMIT = 2_048;
/** Доставки старше — удаляются сами. */
const DELIVERY_TTL_MS = 24 * 60 * 60 * 1_000;
/** Как часто перечитывать хуки без повода: поменяли адрес или секрет — уйдёт проверка. */
const CONFIGS_EVERY_MS = 5_000;
/** Как часто чистить доставки и очередь. */
const CLEANUP_EVERY_MS = 60_000;
/** Сколько доставок отправлять за один проход. */
const SEND_BATCH = 50;

/** Тело запроса — ровно то, что подписывается и уходит. */
interface DeliveryBody {
  delivery: string;
  event: DeliveryEvent;
  sentAt: string;
  changes: Record<string, number[]>;
  properties: string[];
}

/**
 * Отправка веб-хуков. Логика намеренно простая: панель только доставляет
 * данные, а разбирает их сайт.
 *
 * Раз в секунду для каждого включённого хука берутся все новые события
 * очереди (после его отметки `lastEventId`), отбираются по его подписке
 * и уходят одним запросом — номерами записей по разделу API, без деления
 * и ограничений. Не ответил сайт 2xx за 10 секунд — повтор с тем же телом
 * через интервал хука, пока не кончатся попытки.
 *
 * Работает в процессе панели: проход не начинается, пока не кончился прежний.
 */
@Injectable()
export class WebhookDispatcherService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(WebhookDispatcherService.name);
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;
  private cleanedAt = 0;
  private configsReadAt = 0;

  constructor(
    @InjectModel(Webhooks) private readonly hookRepo: typeof Webhooks,
    @InjectModel(WebhookEvent) private readonly eventRepo: typeof WebhookEvent,
    @InjectModel(WebhookDelivery)
    private readonly deliveryRepo: typeof WebhookDelivery,
    @InjectModel(Contents) private readonly contentRepo: typeof Contents,
    private readonly webhooks: WebhooksService,
    private readonly events: WebhookEventsService,
  ) {}

  onApplicationBootstrap(): void {
    // Тесты поднимают модули без таймеров: отправка там не нужна
    if (process.env.NODE_ENV === 'test') return;
    this.timer = setInterval(() => void this.tick(), TICK_MS);
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async tick(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;
    try {
      if (await this.hasWork()) {
        const configs = await this.webhooks.configs();
        this.configsReadAt = Date.now();
        await this.collect(configs);
        await this.sendDue(configs);
      }
      if (Date.now() - this.cleanedAt > CLEANUP_EVERY_MS) await this.cleanup();
    } catch (error) {
      this.logger.error(
        `Веб-хуки: ${error instanceof Error ? error.message : error}`,
      );
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Есть ли что делать: новые события, доставки, которым пора, или пора
   * перечитать хуки (вдруг поменяли адрес или секрет — уйдёт проверка).
   * Три лёгких запроса без журнала SQL: опрос идёт каждую секунду.
   */
  private async hasWork(): Promise<boolean> {
    const hooks = await this.hookRepo.findAll({
      attributes: ['isActive', 'lastEventId'],
      logging: false,
    });
    if (hooks.length === 0) return false;
    if (Date.now() - this.configsReadAt > CONFIGS_EVERY_MS) return true;
    const lastId =
      ((await this.eventRepo.max('id', { logging: false })) as number | null) ??
      0;
    if (hooks.some((hook) => hook.lastEventId < lastId)) return true;
    const due = await this.deliveryRepo.count({
      where: {
        status: DeliveryStatus.Pending,
        nextAttemptAt: { [Op.lte]: new Date() },
      },
      logging: false,
    });
    return due > 0;
  }

  /** Новые события очереди → доставки: по одной на хук, если есть что слать. */
  private async collect(configs: HookConfig[]): Promise<void> {
    const lastId = await this.events.lastId();

    for (const config of configs) {
      const { hook } = config;
      // Выключенный хук ничего не копит: включат — получит только новое
      if (!hook.isActive) {
        if (hook.lastEventId < lastId)
          await hook.update({ lastEventId: lastId });
        continue;
      }
      if (!config.secret)
        config.secret = await this.webhooks.fillSecret(hook.id);
      if (config.url) await this.checkOnce(config);

      if (hook.lastEventId >= lastId) continue;
      const rows = await this.eventRepo.findAll({
        where: { id: { [Op.gt]: hook.lastEventId, [Op.lte]: lastId } },
        order: [['id', 'ASC']],
      });
      if (config.url) await this.deliver(config, rows);
      await hook.update({ lastEventId: lastId });
    }
  }

  /** Адрес или секрет хука поменялись — уходит проверка `ping`. */
  private async checkOnce(config: HookConfig): Promise<void> {
    const key = createHash('sha256')
      .update(`${config.url}\n${config.secret}`)
      .digest('hex');
    if (config.hook.checkedKey === key) return;
    await this.create(config.hook, DeliveryEvent.Ping, {}, [], '');
    await config.hook.update({ checkedKey: key });
  }

  /** События хука → одна доставка. Сброс в очереди — `reset`: он и так обо всём. */
  private async deliver(
    config: HookConfig,
    rows: WebhookEvent[],
  ): Promise<void> {
    if (rows.some((row) => row.action === WebhookSignal.Reset)) {
      await this.create(config.hook, DeliveryEvent.Reset, {}, [], '');
      return;
    }

    const picked = rows.filter((row) => matches(config, row));
    if (picked.length === 0) return;

    const codes = await this.contentCodes(picked);
    const changes = new Map<string, Set<number>>();
    const names = new Map<string, { name: string; count: number }>();
    const properties = new Set<string>();

    for (const row of picked) {
      const list = row.list as HookList;
      const key = hookApiKey(
        { list, contentId: row.contentId },
        codes.get(row.contentId ?? 0) ?? null,
      );
      if (row.action === HookEvent.Properties) {
        properties.add(key);
        continue;
      }
      const ids = changes.get(key) ?? new Set<number>();
      if (row.recordId !== null && !ids.has(row.recordId)) {
        ids.add(row.recordId);
        const label = names.get(key) ?? { name: labelOf(list, key), count: 0 };
        names.set(key, { ...label, count: label.count + 1 });
      }
      changes.set(key, ids);
    }

    const summary = [
      ...Array.from(names.values()).map((item) => `${item.name} ${item.count}`),
      ...Array.from(properties).map((key) => `свойства ${key}`),
    ].join(' · ');
    await this.create(
      config.hook,
      DeliveryEvent.Changes,
      Object.fromEntries(
        Array.from(changes, ([key, ids]) => [key, Array.from(ids)]),
      ),
      Array.from(properties),
      summary,
    );
  }

  private async create(
    hook: Webhooks,
    event: DeliveryEvent,
    changes: Record<string, number[]>,
    properties: string[],
    summary: string,
  ): Promise<void> {
    const key = `d_${randomBytes(6).toString('hex')}`;
    const body: DeliveryBody = {
      delivery: key,
      event,
      sentAt: new Date().toISOString(),
      changes,
      properties,
    };
    await this.deliveryRepo.create({
      webhookId: hook.id,
      key,
      event,
      body: JSON.stringify(body),
      summary,
      recordsCount: Object.values(changes).reduce(
        (sum, ids) => sum + ids.length,
        0,
      ),
      status: DeliveryStatus.Pending,
      attemptsMax: event === DeliveryEvent.Ping ? 1 : hook.attempts,
      nextAttemptAt: new Date(),
    });
  }

  /** Коды типов контента: ключ раздела — `/contents/{код}`. */
  private async contentCodes(
    rows: WebhookEvent[],
  ): Promise<Map<number, string>> {
    const ids = [
      ...new Set(
        rows
          .map((row) => row.contentId)
          .filter((id): id is number => id !== null),
      ),
    ];
    if (ids.length === 0) return new Map();
    const contents = await this.contentRepo.findAll({
      where: { id: ids },
      attributes: ['id', 'code'],
    });
    return new Map(contents.map((item) => [item.id, item.code]));
  }

  /** Доставки, которым пора: первая попытка или повтор. Выключенный хук ждёт. */
  private async sendDue(configs: HookConfig[]): Promise<void> {
    const rows = await this.deliveryRepo.findAll({
      where: {
        status: DeliveryStatus.Pending,
        nextAttemptAt: { [Op.lte]: new Date() },
      },
      order: [['id', 'ASC']],
      limit: SEND_BATCH,
    });
    const configById = new Map(
      configs.map((config) => [config.hook.id, config]),
    );
    await Promise.all(
      rows.map(async (row) => {
        const config = configById.get(row.webhookId);
        if (!config) {
          await row.update({
            status: DeliveryStatus.Error,
            nextAttemptAt: null,
            responseText: 'Хук удалён',
          });
          return;
        }
        if (!config.hook.isActive) return;
        await this.send(row, config);
      }),
    );
  }

  /** Одна попытка: подписать, отправить, записать ответ и решить, что дальше. */
  private async send(row: WebhookDelivery, config: HookConfig): Promise<void> {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = createHmac('sha256', config.secret)
      .update(`${timestamp}.${row.body}`)
      .digest('hex');
    const headers = {
      'Content-Type': 'application/json',
      'User-Agent': 'SparkPanel-Webhook',
      'X-SparkPanel-Delivery': row.key,
      'X-SparkPanel-Event': row.event,
      'X-SparkPanel-Timestamp': timestamp,
      'X-SparkPanel-Signature': `sha256=${signature}`,
    };

    const startedAt = Date.now();
    let responseCode: number | null = null;
    let responseText: string;
    try {
      const response = await fetch(config.url, {
        method: 'POST',
        headers,
        body: row.body,
        // Переадресация — ошибка: адрес хука надо поправить, а не ходить за ней
        redirect: 'manual',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      responseCode = response.status;
      responseText = (await response.text()).slice(0, RESPONSE_LIMIT);
    } catch (error) {
      responseText = failureOf(error);
    }

    const attempt = row.attempt + 1;
    const isDelivered =
      responseCode !== null && responseCode >= 200 && responseCode < 300;
    const isLast = attempt >= row.attemptsMax;
    await row.update({
      attempt,
      responseCode,
      responseText,
      durationMs: Date.now() - startedAt,
      sentAt: new Date(),
      requestHeaders: JSON.stringify(headers),
      status: isDelivered
        ? DeliveryStatus.Success
        : isLast
          ? DeliveryStatus.Error
          : DeliveryStatus.Pending,
      nextAttemptAt:
        isDelivered || isLast
          ? null
          : new Date(Date.now() + config.hook.retryInterval * 1_000),
    });
  }

  /** Доставки старше суток и события, которые забрали все хуки, — удаляются. */
  private async cleanup(): Promise<void> {
    this.cleanedAt = Date.now();
    await this.deliveryRepo.destroy({
      where: { createdAt: { [Op.lt]: new Date(Date.now() - DELIVERY_TTL_MS) } },
    });
    const minCursor = (await this.hookRepo.min('lastEventId')) as number | null;
    // Хуков нет — очередь не нужна никому; новый хук начнёт с последнего события
    const upTo = minCursor ?? (await this.events.lastId());
    await this.eventRepo.destroy({ where: { id: { [Op.lte]: upTo } } });
  }
}

/** Подходит ли событие под подписку хука: раздел, тип контента, событие. */
function matches(config: HookConfig, row: WebhookEvent): boolean {
  if (row.list === null) return false;
  if (config.lists.length > 0 && !config.lists.includes(row.list)) return false;
  if (
    row.list === HookList.Contents &&
    config.contentTypeIds.length > 0 &&
    !config.contentTypeIds.includes(row.contentId ?? 0)
  ) {
    return false;
  }
  return config.events.includes(row.action as HookEvent);
}

/** «Товары», а у контента — его раздел целиком: «Контент /contents/news». */
const labelOf = (list: HookList, key: string): string =>
  list === HookList.Contents ? key : hookListName(list);

/** Ответа нет — почему: таймаут, отказ соединения, неверный адрес. */
function failureOf(error: unknown): string {
  if (error instanceof Error && error.name === 'TimeoutError')
    return `Нет ответа за ${TIMEOUT_MS / 1000} секунд`;
  const cause = (error as { cause?: { code?: string; message?: string } })
    ?.cause;
  if (cause?.code) return `Соединение не удалось (${cause.code})`;
  return error instanceof Error ? error.message : String(error);
}
