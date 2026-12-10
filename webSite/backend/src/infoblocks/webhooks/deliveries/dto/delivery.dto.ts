import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { toIso } from '../../dto/webhook.dto';
import {
  DeliveryEvent,
  DeliveryStatus,
  WebhookDelivery,
} from '../webhook-delivery.model';

/** Что показать на вкладке «Доставки». */
export enum DeliveriesView {
  All = 'all',
  Errors = 'errors',
  /** Проверки после сохранения хука (`ping`) */
  Checks = 'checks',
}

/** Доставка на вкладке «Доставки»: что ушло, кому и что ответил сайт. */
export class DeliveryDto {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 2 })
  webhookId: number;

  @ApiProperty({ example: 'farkop.ru — кеш' })
  webhookName: string;

  @ApiProperty({ example: 'd_8f3a1c9e' })
  key: string;

  @ApiProperty({ enum: DeliveryEvent, example: DeliveryEvent.Changes })
  event: DeliveryEvent;

  @ApiProperty({ example: 'Товары 30 · Страницы 5' })
  summary: string;

  @ApiProperty({ example: 35 })
  recordsCount: number;

  @ApiProperty({ enum: DeliveryStatus, example: DeliveryStatus.Success })
  status: DeliveryStatus;

  @ApiProperty({ example: 1 })
  attempt: number;

  @ApiProperty({ example: 3 })
  attemptsMax: number;

  @ApiProperty({ nullable: true })
  nextAttemptAt: string | null;

  @ApiProperty({ example: 200, nullable: true })
  responseCode: number | null;

  @ApiProperty({ example: '{"ok":true}', nullable: true })
  responseText: string | null;

  @ApiProperty({ example: 84, nullable: true })
  durationMs: number | null;

  @ApiProperty({ description: 'Тело запроса — JSON, как ушёл' })
  body: string;

  @ApiProperty({
    nullable: true,
    description: 'Заголовки последней попытки — JSON',
  })
  requestHeaders: string | null;

  @ApiProperty({ nullable: true })
  sentAt: string | null;

  @ApiProperty()
  createdAt: string;

  static from(row: WebhookDelivery, webhookName: string): DeliveryDto {
    return {
      id: row.id,
      webhookId: row.webhookId,
      webhookName,
      key: row.key,
      event: row.event,
      summary: row.summary,
      recordsCount: row.recordsCount,
      status: row.status,
      attempt: row.attempt,
      attemptsMax: row.attemptsMax,
      nextAttemptAt: row.nextAttemptAt ? toIso(row.nextAttemptAt) : null,
      responseCode: row.responseCode,
      responseText: row.responseText,
      durationMs: row.durationMs,
      body: row.body,
      requestHeaders: row.requestHeaders,
      sentAt: row.sentAt ? toIso(row.sentAt) : null,
      createdAt: toIso(row.createdAt),
    };
  }
}

export class DeliveriesPageDto {
  @ApiProperty({ type: [DeliveryDto] })
  items: DeliveryDto[];

  @ApiProperty({ example: 42 })
  total: number;

  @ApiProperty({
    example: 3,
    description: 'Ошибок — по выбранному хуку или по всем',
  })
  errorsCount: number;
}

const toBool = ({ value }: { value: unknown }) =>
  value === true || value === 'true';

export class DeliveriesQueryDto {
  @ApiPropertyOptional({
    example: 2,
    description: 'Только этот хук; не прислали — все',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  webhookId?: number;

  @ApiPropertyOptional({ enum: DeliveriesView, example: DeliveriesView.All })
  @IsOptional()
  @IsEnum(DeliveriesView)
  view?: DeliveriesView;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ example: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  pageSize?: number;
}

/** Повторить ошибки или очистить доставки — у одного хука или у всех. */
export class DeliveriesScopeDto {
  @ApiPropertyOptional({
    example: 2,
    description: 'Только этот хук; не прислали — все',
  })
  @IsOptional()
  @IsInt()
  webhookId?: number;
}

export class ClearDeliveriesDto extends DeliveriesScopeDto {
  @ApiPropertyOptional({
    example: true,
    description: 'Только ошибки; иначе — всё',
  })
  @IsOptional()
  @Transform(toBool)
  @IsBoolean()
  isErrorsOnly?: boolean;
}

export class DeliveriesCountDto {
  @ApiProperty({ example: 3, description: 'Сколько доставок затронуло' })
  count: number;
}
