import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { randomBytes } from 'crypto';
import { Op } from 'sequelize';
import { HistoryAuthor } from '../history/history.service';
import { WEBHOOK_PROPERTY } from '../settings/properties/system-properties';
import { InfoblockSettingsService } from '../settings/settings.service';
import {
  PropertyValuesService,
  ValuesCheck,
} from '../values/property-values.service';
import { WebhookDelivery } from './deliveries/webhook-delivery.model';
import {
  SaveWebhookDto,
  UpdateWebhookDto,
  WebhookDto,
} from './dto/webhook.dto';
import { WebhookEventsService } from './events/webhook-events.service';
import {
  DEFAULT_HOOK_EVENTS,
  HookEvent,
  HookList,
  WEBHOOKS_LIST,
} from './events/webhook-lists';
import {
  DEFAULT_ATTEMPTS,
  DEFAULT_RETRY_INTERVAL,
  Webhooks,
} from './webhooks.model';

/** https — всегда; http — только на свою машину, для разработки сайта. */
const HOOK_URL = /^https:\/\/[^\s/]+(\/\S*)?$/;
const LOCAL_URL =
  /^http:\/\/(localhost|127\.0\.0\.1|\[::1\]|[^\s/]+\.localhost)(:\d+)?(\/\S*)?$/;

/** Автор правки, которую делает сам сервер (секрет хука): журнала у хуков нет. */
const SERVER_AUTHOR: HistoryAuthor = {
  id: 0,
  email: 'server',
  ip: null,
  via: null,
};

/** Хук так, как его читает отправщик: правила плюс значения свойств. */
export interface HookConfig {
  hook: Webhooks;
  url: string;
  secret: string;
  /** Пусто — все разделы */
  lists: HookList[];
  /** Пусто — все типы контента */
  contentTypeIds: number[];
  /** Не выбрано ничего — все, кроме «Изменения свойств списка» */
  events: HookEvent[];
}

/**
 * Веб-хуки — список редактора контента: заводятся, правятся и удаляются,
 * как хранилища. Адрес, секрет и подписка — значения системных свойств;
 * адрес проверяется при сохранении, пустой секрет панель заполняет сама.
 *
 * Отправкой этот сервис не занимается — её ведёт `WebhookDispatcherService`.
 */
@Injectable()
export class WebhooksService implements OnModuleInit {
  constructor(
    @InjectModel(Webhooks) private readonly hookRepo: typeof Webhooks,
    @InjectModel(WebhookDelivery)
    private readonly deliveryRepo: typeof WebhookDelivery,
    private readonly values: PropertyValuesService,
    private readonly settings: InfoblockSettingsService,
    private readonly events: WebhookEventsService,
  ) {}

  onModuleInit(): void {
    this.values.registerCheck(WEBHOOKS_LIST, this.checkUrl);
  }

  async findAll(): Promise<WebhookDto[]> {
    const hooks = await this.hookRepo.findAll({ order: [['id', 'DESC']] });
    const latest = await this.latestDeliveries(hooks.map((hook) => hook.id));
    return hooks.map((hook) =>
      WebhookDto.from(hook, latest.get(hook.id) ?? null),
    );
  }

  /**
   * Новый хук получает только то, что случится после него: отметка очереди
   * встаёт на последнее событие. Секрет заводится сразу — карточка покажет
   * его, как только перечитает список.
   */
  async create(
    userId: number,
    dto: SaveWebhookDto,
    author: HistoryAuthor,
  ): Promise<WebhookDto> {
    const lastEventId = await this.events.lastId();
    const created = await this.hookRepo.create({
      name: dto.name,
      isActive: dto.isActive ?? true,
      attempts: dto.attempts ?? DEFAULT_ATTEMPTS,
      retryInterval: dto.retryInterval ?? DEFAULT_RETRY_INTERVAL,
      lastEventId,
    });
    await this.fillSecret(created.id, userId, author);
    return WebhookDto.from(created, null);
  }

  /** Включили хук — старое он не получает: отметка встаёт на последнее событие. */
  async update(id: number, dto: UpdateWebhookDto): Promise<WebhookDto> {
    const hook = await this.getOne(id);
    const isTurnedOn = dto.isActive === true && !hook.isActive;
    await hook.update({
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      ...(dto.attempts !== undefined ? { attempts: dto.attempts } : {}),
      ...(dto.retryInterval !== undefined
        ? { retryInterval: dto.retryInterval }
        : {}),
      ...(isTurnedOn ? { lastEventId: await this.events.lastId() } : {}),
    });
    const latest = await this.latestDeliveries([id]);
    return WebhookDto.from(hook, latest.get(id) ?? null);
  }

  /** Вместе с хуком уходят его доставки и значения свойств — адрес, секрет, подписка. */
  async remove(id: number): Promise<void> {
    const hook = await this.getOne(id);
    await this.deliveryRepo.destroy({ where: { webhookId: id } });
    await hook.destroy();
    await this.values.remove(WEBHOOKS_LIST, [String(id)]);
  }

  /** «Сбросить кеш на всех сайтах»: всем включённым хукам уйдёт `reset`. */
  async reset(): Promise<void> {
    await this.events.reset();
  }

  /**
   * Все хуки с адресом, секретом и подпиской. Варианты «Списка» хранятся
   * номерами — здесь они становятся кодами, на которые опирается отправщик.
   */
  async configs(): Promise<HookConfig[]> {
    const [hooks, valuesById, { properties }] = await Promise.all([
      this.hookRepo.findAll({ order: [['id', 'ASC']] }),
      this.values.codeValues(WEBHOOKS_LIST),
      this.settings.settingsOf(WEBHOOKS_LIST),
    ]);
    const optionCode = (code: string) => {
      const options =
        properties.find((item) => item.code === code)?.options ?? [];
      return new Map(options.map((option) => [option.id, option.code]));
    };
    const listCodes = optionCode(WEBHOOK_PROPERTY.lists);
    const eventCodes = optionCode(WEBHOOK_PROPERTY.events);

    return hooks.map((hook) => {
      const values = valuesById.get(String(hook.id)) ?? {};
      const events = codesOf(
        values[WEBHOOK_PROPERTY.events],
        eventCodes,
      ) as HookEvent[];
      return {
        hook,
        url: textOf(values[WEBHOOK_PROPERTY.url]),
        secret: textOf(values[WEBHOOK_PROPERTY.secret]),
        lists: codesOf(values[WEBHOOK_PROPERTY.lists], listCodes) as HookList[],
        contentTypeIds: linkIdsOf(values[WEBHOOK_PROPERTY.contentTypes]),
        events: events.length > 0 ? events : DEFAULT_HOOK_EVENTS,
      };
    });
  }

  /** Секрет стёрли или его ещё нет — кладём случайный: без него подпись не проверить. */
  async fillSecret(
    id: number,
    userId = 0,
    author: HistoryAuthor = SERVER_AUTHOR,
  ): Promise<string> {
    const { properties } = await this.settings.settingsOf(WEBHOOKS_LIST);
    const property = properties.find(
      (item) => item.code === WEBHOOK_PROPERTY.secret,
    );
    if (!property?.id) return '';
    const secret = newSecret();
    await this.values.save(
      userId,
      WEBHOOKS_LIST,
      String(id),
      { values: [{ propertyId: property.id, value: secret }] },
      author,
    );
    return secret;
  }

  /** Последняя доставка каждого хука — для колонки таблицы. */
  private async latestDeliveries(
    ids: number[],
  ): Promise<Map<number, WebhookDelivery>> {
    if (ids.length === 0) return new Map();
    const rows = await this.deliveryRepo.findAll({
      where: { webhookId: { [Op.in]: ids } },
      order: [['id', 'DESC']],
      // По одной на хук хватило бы, но хуков единицы, а доставок за сутки немного
      limit: 500,
    });
    const latest = new Map<number, WebhookDelivery>();
    for (const row of rows)
      if (!latest.has(row.webhookId)) latest.set(row.webhookId, row);
    return latest;
  }

  private async getOne(id: number): Promise<Webhooks> {
    const hook = await this.hookRepo.findByPk(id);
    if (!hook) throw new NotFoundException('Веб-хук не найден');
    return hook;
  }

  /** Адрес хука: панель сама ходит по нему, поэтому только https — кроме своей машины. */
  private readonly checkUrl: ValuesCheck = async ({ touched, values }) => {
    if (!touched.includes(WEBHOOK_PROPERTY.url)) return;
    const url = textOf(values[WEBHOOK_PROPERTY.url]);
    if (!HOOK_URL.test(url) && !LOCAL_URL.test(url)) {
      throw new BadRequestException(
        'Адрес начинается с https:// (http:// — только для localhost)',
      );
    }
  };
}

/** `whsec_` и 32 случайных символа: так секрет хука видно и в настройках сайта. */
const newSecret = (): string =>
  `whsec_${randomBytes(24).toString('base64url')}`;

const textOf = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

/** Номера вариантов «Списка» → их коды; варианта, которого уже нет, — пропускаем. */
function codesOf(
  value: unknown,
  codes: Map<number | undefined, string>,
): string[] {
  const ids = Array.isArray(value)
    ? value
    : value === null || value === undefined
      ? []
      : [value];
  return ids
    .map((id) => codes.get(Number(id)))
    .filter((code): code is string => Boolean(code));
}

/** Привязка к типам контента → номера типов. */
function linkIdsOf(value: unknown): number[] {
  const links = Array.isArray(value) ? value : value ? [value] : [];
  return links
    .map((link) => Number((link as { recordId?: unknown })?.recordId))
    .filter((id) => Number.isInteger(id));
}
