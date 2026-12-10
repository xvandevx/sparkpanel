import { ApiProperty } from '@nestjs/swagger';
import { Column, DataType, Model, Table } from 'sequelize-typescript';

/** Что за доставка: обычная, проверка после сохранения хука или сброс кеша. */
export enum DeliveryEvent {
  Changes = 'changes',
  Ping = 'ping',
  Reset = 'reset',
}

/** Где доставка сейчас. «Ждёт» — и первая попытка, и повтор после ошибки. */
export enum DeliveryStatus {
  Pending = 'pending',
  Success = 'success',
  Error = 'error',
}

interface WebhookDeliveryCreationAttrs {
  webhookId: number;
  key: string;
  event: DeliveryEvent;
  body: string;
  summary: string;
  recordsCount: number;
  status: DeliveryStatus;
  attemptsMax: number;
  nextAttemptAt: Date;
}

/**
 * Доставка — один POST хука: тело, сколько раз его отправляли и что ответил
 * сайт. Повтор уходит с тем же номером (`key`) и телом. Хранится сутки —
 * старше удаляется сама, раньше — кнопкой «Очистить».
 */
@Table({
  tableName: 'webhook_deliveries',
  indexes: [
    { name: 'webhook_deliveries_webhook', fields: ['webhookId', 'createdAt'] },
    { name: 'webhook_deliveries_due', fields: ['status', 'nextAttemptAt'] },
  ],
})
export class WebhookDelivery extends Model<
  WebhookDelivery,
  WebhookDeliveryCreationAttrs
> {
  @ApiProperty({ example: 1 })
  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  id: number;

  @ApiProperty({ example: 2 })
  @Column({ type: DataType.INTEGER, allowNull: false })
  webhookId: number;

  @ApiProperty({
    example: 'd_8f3a1c9e',
    description: 'Номер доставки в заголовке `X-SparkPanel-Delivery`',
  })
  @Column({ type: DataType.STRING(32), allowNull: false })
  key: string;

  @ApiProperty({ enum: DeliveryEvent, example: DeliveryEvent.Changes })
  @Column({ type: DataType.STRING(16), allowNull: false })
  event: DeliveryEvent;

  @ApiProperty({ description: 'Тело запроса — JSON, как ушёл' })
  @Column({ type: DataType.TEXT, allowNull: false })
  body: string;

  @ApiProperty({
    example: 'Товары 30 · Страницы 5',
    description: 'Что ушло — по разделам',
  })
  @Column({ type: DataType.TEXT, allowNull: false, defaultValue: '' })
  summary: string;

  @ApiProperty({ example: 35, description: 'Сколько записей в доставке' })
  @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: 0 })
  recordsCount: number;

  @ApiProperty({ enum: DeliveryStatus, example: DeliveryStatus.Success })
  @Column({ type: DataType.STRING(16), allowNull: false })
  status: DeliveryStatus;

  @ApiProperty({ example: 1, description: 'Сколько раз уже отправляли' })
  @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: 0 })
  attempt: number;

  @ApiProperty({
    example: 3,
    description: 'Сколько раз отправить всего — из хука на момент сборки',
  })
  @Column({ type: DataType.INTEGER, allowNull: false })
  attemptsMax: number;

  @ApiProperty({
    nullable: true,
    description: 'Когда следующая попытка; у доставленной и ошибки — null',
  })
  @Column({ type: DataType.DATE, allowNull: true })
  nextAttemptAt: Date | null;

  @ApiProperty({
    example: 200,
    nullable: true,
    description: 'Код ответа; нет ответа — null',
  })
  @Column({ type: DataType.INTEGER, allowNull: true })
  responseCode: number | null;

  @ApiProperty({
    example: '{"ok":true}',
    nullable: true,
    description: 'Ответ сайта, до 2 КБ, или текст ошибки',
  })
  @Column({ type: DataType.TEXT, allowNull: true })
  responseText: string | null;

  @ApiProperty({
    example: 84,
    nullable: true,
    description: 'Сколько ждали ответа, мс',
  })
  @Column({ type: DataType.INTEGER, allowNull: true })
  durationMs: number | null;

  @ApiProperty({
    nullable: true,
    description: 'Заголовки последней попытки — JSON',
  })
  @Column({ type: DataType.TEXT, allowNull: true })
  requestHeaders: string | null;

  @ApiProperty({
    nullable: true,
    description: 'Когда отправляли последний раз',
  })
  @Column({ type: DataType.DATE, allowNull: true })
  sentAt: Date | null;

  createdAt: Date;
  updatedAt: Date;
}
