import {
  clearDeliveries,
  fetchDeliveries,
  resetWebhooks,
  retryDelivery,
  retryErrorDeliveries,
  type DeliveriesQuery,
} from '../../api/webhooks';
import type { DeliveryDto } from '../../src/api/client';
import { apiErrorMessage } from '../apiError';

/** Доставка на вкладке «Доставки». */
export type Delivery = DeliveryDto;

/**
 * Доставки в стор не кладутся: их видит одна вкладка и читает при каждом
 * показе, как журнал MCP. Сами хуки — список редактора контента, их грузит
 * редактор. Ошибку бросают текстом.
 */
const webhooksCall = async <T>(run: () => Promise<T>, failure: string): Promise<T> => {
  try {
    return await run();
  } catch (error) {
    throw new Error(apiErrorMessage(error, failure));
  }
};

export const loadDeliveriesThunk =
  (query: DeliveriesQuery) =>
  async (): Promise<{ items: Delivery[]; total: number; errorsCount: number }> =>
    webhooksCall(() => fetchDeliveries(query), 'Не удалось загрузить доставки');

export const retryDeliveryThunk = (id: number) => async (): Promise<void> =>
  webhooksCall(() => retryDelivery(id), 'Не удалось поставить доставку в очередь');

export const retryErrorDeliveriesThunk = (webhookId?: number) => async (): Promise<number> =>
  webhooksCall(() => retryErrorDeliveries(webhookId), 'Не удалось поставить ошибки в очередь');

export const clearDeliveriesThunk =
  (webhookId: number | undefined, isErrorsOnly: boolean) => async (): Promise<number> =>
    webhooksCall(() => clearDeliveries(webhookId, isErrorsOnly), 'Не удалось очистить доставки');

export const resetWebhooksThunk = () => async (): Promise<void> =>
  webhooksCall(() => resetWebhooks(), 'Не удалось отправить сброс');
