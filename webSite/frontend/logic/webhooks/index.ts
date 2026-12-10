/**
 * Веб-хуки: куда панель шлёт изменения контента. Хуки — список редактора
 * контента (`webhooksApi`), доставки — журнал за сутки со своим отбором.
 * Экран — `components/settings/webhooks/`.
 */
export { webhooksApi } from './webhooksApi';
export { useWebhookOptions, useWebhooksActions } from './useWebhooks';
export { useDeliveries, type DeliveriesFilter } from './useDeliveries';
export {
  attemptsText,
  DELIVERIES_VIEWS,
  deliveryResult,
  deliveryTone,
  deliveryWhat,
  lastDeliveryText,
  prettyJson,
  recordsText,
  type DeliveriesView,
  type DeliveryState,
} from './deliveryFormat';
export type { Delivery } from '../../redux/action-creaters/webhooks';
