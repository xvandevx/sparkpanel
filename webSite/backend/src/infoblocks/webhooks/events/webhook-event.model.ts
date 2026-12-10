import { ApiProperty } from '@nestjs/swagger';
import { Column, DataType, Model, Table } from 'sequelize-typescript';
import { HookEvent, HookList } from './webhook-lists';

interface WebhookEventCreationAttrs {
  list: HookList | null;
  contentId: number | null;
  recordId: number | null;
  action: HookEvent | WebhookSignal;
}

/** Служебные строки очереди: они не про запись, а про всех хуков сразу. */
export enum WebhookSignal {
  /** «Сбросить кеш на всех сайтах» и восстановление из резервной копии */
  Reset = 'reset',
}

/**
 * Очередь веб-хуков: строка на правку записи. Пишется в той же транзакции,
 * что сама правка, — откатилась правка, нет и строки. Одна на всех хуков:
 * у каждого хука своя отметка «до какого события отправлено»
 * (`infoblock_webhooks.lastEventId`), а строки, которые забрали все, удаляются.
 */
@Table({ tableName: 'webhook_events', updatedAt: false })
export class WebhookEvent extends Model<
  WebhookEvent,
  WebhookEventCreationAttrs
> {
  @ApiProperty({ example: 1 })
  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  id: number;

  @ApiProperty({
    example: 'products',
    nullable: true,
    description: 'Раздел хука; у сброса — null',
  })
  @Column({ type: DataType.STRING(32), allowNull: true })
  list: HookList | null;

  @ApiProperty({
    example: 3,
    nullable: true,
    description: 'Тип контента — у его элементов',
  })
  @Column({ type: DataType.INTEGER, allowNull: true })
  contentId: number | null;

  @ApiProperty({
    example: 128,
    nullable: true,
    description: 'Номер записи; у правки свойств и сброса — null',
  })
  @Column({ type: DataType.INTEGER, allowNull: true })
  recordId: number | null;

  @ApiProperty({ example: 'update' })
  @Column({ type: DataType.STRING(32), allowNull: false })
  action: HookEvent | WebhookSignal;

  @ApiProperty({ example: '2026-12-10T14:32:13.000Z' })
  createdAt: Date;
}
