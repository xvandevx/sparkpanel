import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  DeliveryStatus,
  WebhookDelivery,
} from '../deliveries/webhook-delivery.model';
import { Webhooks } from '../webhooks.model';

/** Попыток — не больше: дальше ошибка сайта копится часами. */
export const MAX_ATTEMPTS = 20;
/** Пауза между попытками — не дольше суток: доставки старше суток удаляются. */
export const MAX_RETRY_INTERVAL = 86_400;

/** Последняя доставка хука — для колонки таблицы. */
export class WebhookLastDeliveryDto {
  @ApiProperty({ enum: DeliveryStatus, example: DeliveryStatus.Success })
  status: DeliveryStatus;

  @ApiProperty({
    example: 200,
    nullable: true,
    description: 'Код ответа; нет ответа — null',
  })
  responseCode: number | null;

  @ApiProperty({ example: 37, description: 'Сколько записей в доставке' })
  recordsCount: number;

  @ApiProperty({ example: 'changes' })
  event: string;

  @ApiProperty({ example: 1 })
  attempt: number;

  @ApiProperty({ example: 3 })
  attemptsMax: number;

  @ApiProperty({ nullable: true, description: 'Когда следующая попытка' })
  nextAttemptAt: string | null;

  @ApiProperty({ description: 'Когда доставку собрали' })
  createdAt: string;

  static from(row: WebhookDelivery): WebhookLastDeliveryDto {
    return {
      status: row.status,
      responseCode: row.responseCode,
      recordsCount: row.recordsCount,
      event: row.event,
      attempt: row.attempt,
      attemptsMax: row.attemptsMax,
      nextAttemptAt: row.nextAttemptAt ? toIso(row.nextAttemptAt) : null,
      createdAt: toIso(row.createdAt),
    };
  }
}

/**
 * Хук в том виде, в каком его показывает админка. Адреса, секрета и подписки
 * здесь нет: это значения свойств списка, они приходят своим маршрутом.
 */
export class WebhookDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'farkop.ru — кеш' })
  name: string;

  @ApiProperty({ example: true })
  isActive: boolean;

  @ApiProperty({
    example: 3,
    description: 'Сколько раз отправить, пока сайт не ответит 2xx',
  })
  attempts: number;

  @ApiProperty({ example: 60, description: 'Пауза между попытками, секунд' })
  retryInterval: number;

  @ApiProperty({
    type: WebhookLastDeliveryDto,
    nullable: true,
    description: 'Ещё не отправлялся — null',
  })
  lastDelivery: WebhookLastDeliveryDto | null;

  @ApiProperty({ example: '2026-12-10T10:00:00.000Z' })
  createdAt: string;

  @ApiProperty({ example: '2026-12-10T10:00:00.000Z' })
  updatedAt: string;

  static from(
    hook: Webhooks,
    lastDelivery: WebhookDelivery | null,
  ): WebhookDto {
    return {
      id: hook.id,
      name: hook.name,
      isActive: hook.isActive,
      attempts: hook.attempts,
      retryInterval: hook.retryInterval,
      lastDelivery: lastDelivery
        ? WebhookLastDeliveryDto.from(lastDelivery)
        : null,
      createdAt: toIso(hook.createdAt),
      updatedAt: toIso(hook.updatedAt),
    };
  }
}

export const toIso = (value: Date | string): string =>
  value instanceof Date ? value.toISOString() : String(value ?? '');

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/** Новый хук. Адрес, секрет и подписка уходят вторым запросом, значениями свойств. */
export class SaveWebhookDto {
  @ApiProperty({ example: 'farkop.ru — кеш' })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Не прислали — у нового «да», у сохранённого прежнее',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    example: 3,
    description: `Попыток доставки, 1–${MAX_ATTEMPTS}; 1 — без повторов`,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_ATTEMPTS)
  attempts?: number;

  @ApiPropertyOptional({
    example: 60,
    description: `Пауза между попытками, секунд, 1–${MAX_RETRY_INTERVAL}`,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_RETRY_INTERVAL)
  retryInterval?: number;
}

/** Правка: присылают только то, что меняется, — быстрые действия таблицы шлют одну активность. */
export class UpdateWebhookDto extends PartialType(SaveWebhookDto) {}
