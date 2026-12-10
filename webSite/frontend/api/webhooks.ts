import {
  api,
  DeliveriesControllerPageViewEnum,
  DeliveriesPageDto,
  SaveWebhookDto,
  UpdateWebhookDto,
  WebhookDto,
} from '../src/api/client';

/**
 * Сетевой слой веб-хуков (`/api/infoblocks/webhooks` — список редактора
 * контента, `…/deliveries` — журнал доставок). Только главному администратору.
 */

export const fetchWebhooks = async (): Promise<WebhookDto[]> => {
  const { data } = await api.infoblockWebhooks.webhooksControllerFindAll();
  return data;
};

/** Новый хук: название, активность, попытки. Адрес и подписка уходят значениями свойств. */
export const createWebhook = async (dto: SaveWebhookDto): Promise<WebhookDto> => {
  const { data } = await api.infoblockWebhooks.webhooksControllerCreate(dto);
  return data;
};

export const updateWebhook = async (id: number, dto: UpdateWebhookDto): Promise<WebhookDto> => {
  const { data } = await api.infoblockWebhooks.webhooksControllerUpdate(id, dto);
  return data;
};

export const removeWebhook = async (id: number): Promise<void> => {
  await api.infoblockWebhooks.webhooksControllerRemove(id);
};

/** «Сбросить кеш на всех сайтах»: включённым хукам уйдёт `reset`. */
export const resetWebhooks = async (): Promise<void> => {
  await api.infoblockWebhooks.webhooksControllerReset();
};

export interface DeliveriesQuery {
  webhookId?: number;
  view: 'all' | 'errors' | 'checks';
  page: number;
  pageSize: number;
}

export const fetchDeliveries = async (query: DeliveriesQuery): Promise<DeliveriesPageDto> => {
  const { data } = await api.infoblockWebhooks.deliveriesControllerPage(
    query.webhookId,
    query.view as DeliveriesControllerPageViewEnum,
    query.page,
    query.pageSize,
  );
  return data;
};

export const retryDelivery = async (id: number): Promise<void> => {
  await api.infoblockWebhooks.deliveriesControllerRetry(id);
};

/** Ошибки хука или всех — ещё раз. Ответ — сколько доставок поставили в очередь. */
export const retryErrorDeliveries = async (webhookId?: number): Promise<number> => {
  const { data } = await api.infoblockWebhooks.deliveriesControllerRetryErrors({ webhookId });
  return data.count;
};

/** Очистить ошибки или всё — у хука или у всех. Ответ — сколько удалено. */
export const clearDeliveries = async (webhookId: number | undefined, isErrorsOnly: boolean): Promise<number> => {
  const { data } = await api.infoblockWebhooks.deliveriesControllerClear({ webhookId, isErrorsOnly });
  return data.count;
};
