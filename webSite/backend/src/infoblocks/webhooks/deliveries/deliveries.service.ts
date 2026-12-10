import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, WhereOptions } from 'sequelize';
import { Webhooks } from '../webhooks.model';
import {
  ClearDeliveriesDto,
  DeliveriesCountDto,
  DeliveriesPageDto,
  DeliveriesQueryDto,
  DeliveriesScopeDto,
  DeliveriesView,
  DeliveryDto,
} from './dto/delivery.dto';
import {
  DeliveryEvent,
  DeliveryStatus,
  WebhookDelivery,
} from './webhook-delivery.model';

const DEFAULT_PAGE_SIZE = 50;

/**
 * Вкладка «Доставки»: журнал всех хуков за сутки, отбор по хуку и ошибкам,
 * ручной повтор и очистка. Отправляет доставки `WebhookDispatcherService` —
 * здесь их только ставят в очередь заново или удаляют.
 */
@Injectable()
export class DeliveriesService {
  constructor(
    @InjectModel(WebhookDelivery)
    private readonly deliveryRepo: typeof WebhookDelivery,
    @InjectModel(Webhooks) private readonly hookRepo: typeof Webhooks,
  ) {}

  async page(query: DeliveriesQueryDto): Promise<DeliveriesPageDto> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
    const scope = scopeOf(query);
    const view = query.view ?? DeliveriesView.All;

    const [{ rows, count }, errorsCount, hooks] = await Promise.all([
      this.deliveryRepo.findAndCountAll({
        where: { ...scope, ...viewWhere(view) },
        order: [['id', 'DESC']],
        offset: (page - 1) * pageSize,
        limit: pageSize,
      }),
      this.deliveryRepo.count({
        where: { ...scope, status: DeliveryStatus.Error },
      }),
      this.hookRepo.findAll({ attributes: ['id', 'name'] }),
    ]);
    const nameById = new Map(hooks.map((hook) => [hook.id, hook.name]));
    return {
      items: rows.map((row) =>
        DeliveryDto.from(row, nameById.get(row.webhookId) ?? ''),
      ),
      total: count,
      errorsCount,
    };
  }

  /** Отправить ещё раз: тот же номер и тело, попытки — заново, по правилам хука. */
  async retry(id: number): Promise<DeliveryDto> {
    const row = await this.deliveryRepo.findByPk(id);
    if (!row) throw new NotFoundException('Доставка не найдена');
    const hook = await this.hookRepo.findByPk(row.webhookId);
    await row.update(again(hook));
    return DeliveryDto.from(row, hook?.name ?? '');
  }

  /** Все ошибки — у хука или у всех — отправить ещё раз. */
  async retryErrors(dto: DeliveriesScopeDto): Promise<DeliveriesCountDto> {
    const rows = await this.deliveryRepo.findAll({
      where: { ...scopeOf(dto), status: DeliveryStatus.Error },
    });
    const hooks = await this.hookRepo.findAll();
    const hookById = new Map(hooks.map((hook) => [hook.id, hook]));
    for (const row of rows)
      await row.update(again(hookById.get(row.webhookId) ?? null));
    return { count: rows.length };
  }

  /** «Очистить»: ошибки или всё — у хука или у всех. Ждущие повтора тоже уходят. */
  async clear(dto: ClearDeliveriesDto): Promise<DeliveriesCountDto> {
    const count = await this.deliveryRepo.destroy({
      where: {
        ...scopeOf(dto),
        ...(dto.isErrorsOnly ? { status: DeliveryStatus.Error } : {}),
      },
    });
    return { count };
  }
}

const scopeOf = (dto: DeliveriesScopeDto): WhereOptions =>
  dto.webhookId ? { webhookId: dto.webhookId } : {};

function viewWhere(view: DeliveriesView): WhereOptions {
  if (view === DeliveriesView.Errors) return { status: DeliveryStatus.Error };
  if (view === DeliveriesView.Checks) return { event: DeliveryEvent.Ping };
  return { id: { [Op.gt]: 0 } };
}

/** Доставка снова в очереди: первая из новых попыток — сейчас же. */
const again = (hook: Webhooks | null) => ({
  status: DeliveryStatus.Pending,
  attempt: 0,
  attemptsMax: hook?.attempts ?? 1,
  nextAttemptAt: new Date(),
});
