import { formatDateTime } from '../dateFormat';

/** Чистые функции экрана «Настройки → Веб-хуки»: подписи доставок и их статусов. */

export type DeliveriesView = 'all' | 'errors' | 'checks';

export const DELIVERIES_VIEWS: { value: DeliveriesView; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'errors', label: 'Ошибки' },
  { value: 'checks', label: 'Проверки' },
];

/** То, что нужно о доставке, чтобы подписать её статус: строка журнала и колонка хука. */
export interface DeliveryState {
  status: string;
  event: string;
  responseCode?: number | null;
  recordsCount: number;
  attempt: number;
  attemptsMax: number;
  nextAttemptAt?: string | null;
  createdAt: string;
}

/** Цвет метки antd: доставлено, ждёт повтора, ошибка, ещё не отправляли. */
export function deliveryTone(delivery: DeliveryState): 'success' | 'warning' | 'error' | 'default' {
  if (delivery.status === 'success') return 'success';
  if (delivery.status === 'error') return 'error';
  return delivery.attempt > 0 ? 'warning' : 'default';
}

/** Ответ сайта — меткой: «200», «503 · попытка 2 из 3», «Нет ответа», «Ждёт отправки». */
export function deliveryResult(delivery: DeliveryState): string {
  const code = delivery.responseCode ?? null;
  if (delivery.status === 'pending' && delivery.attempt === 0) return 'Ждёт отправки';
  const answer = code === null ? 'Нет ответа' : String(code);
  if (delivery.status === 'pending') return `${answer} · попытка ${delivery.attempt} из ${delivery.attemptsMax}`;
  return answer;
}

/** Что ушло: «37 записей», «Проверка после сохранения», «Сброс кеша». */
export function deliveryWhat(delivery: DeliveryState): string {
  if (delivery.event === 'ping') return 'Проверка после сохранения';
  if (delivery.event === 'reset') return 'Сброс кеша';
  return delivery.recordsCount > 0 ? recordsText(delivery.recordsCount) : 'Изменились свойства списка';
}

/** Попытки строкой: «с 1-й попытки», «2 из 3, следующая в 14:03», «3 из 3». */
export function attemptsText(delivery: DeliveryState): string {
  if (delivery.status === 'success') return `с ${delivery.attempt}-й попытки`;
  if (delivery.status === 'pending' && delivery.nextAttemptAt) {
    const next = timeOf(delivery.nextAttemptAt);
    return delivery.attempt === 0 ? `отправка в ${next}` : `${delivery.attempt} из ${delivery.attemptsMax}, следующая в ${next}`;
  }
  return `${delivery.attempt} из ${delivery.attemptsMax}`;
}

/** Колонка «Последняя доставка» у хука: ответ и когда. Не отправлялся — так и пишем. */
export function lastDeliveryText(delivery: DeliveryState | null | undefined): string {
  if (!delivery) return 'Ещё не отправлялся';
  return `${deliveryResult(delivery)} · ${formatDateTime(delivery.createdAt)}`;
}

/** Тело и заголовки — читаемым JSON: в базе они одной строкой. */
export function prettyJson(text: string | null | undefined): string {
  if (!text) return '';
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

/** «1 запись», «3 записи», «37 записей». */
export function recordsText(count: number): string {
  const tail = count % 100;
  const last = count % 10;
  const word =
    tail >= 11 && tail <= 14 ? 'записей' : last === 1 ? 'запись' : last >= 2 && last <= 4 ? 'записи' : 'записей';
  return `${count} ${word}`;
}

const timeOf = (value: string): string =>
  new Date(value).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
