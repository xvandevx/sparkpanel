import { createWebhook, fetchWebhooks, removeWebhook, updateWebhook } from '../../api/webhooks';
import type { SaveWebhookDto, UpdateWebhookDto } from '../../src/api/client';

/**
 * Где лежат веб-хуки. Всё, что экран рассказывает редактору контента
 * о данных: загрузку, перечитывание и ошибки ведёт сам редактор.
 *
 * Ключ записи у редактора строковый; в базе хук адресуется числом —
 * перевод только здесь.
 */
export const webhooksApi = {
  list: fetchWebhooks,
  create: (payload: Record<string, unknown>) => createWebhook(payload as unknown as SaveWebhookDto),
  update: (id: string, payload: Record<string, unknown>) =>
    updateWebhook(Number(id), payload as unknown as UpdateWebhookDto),
  remove: (id: string) => removeWebhook(Number(id)),
};
