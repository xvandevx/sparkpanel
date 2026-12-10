import { ApiProperty } from '@nestjs/swagger';
import { Column, DataType, Model, Table } from 'sequelize-typescript';

interface WebhookCreationAttrs {
  name: string;
  isActive?: boolean;
  attempts?: number;
  retryInterval?: number;
  lastEventId?: number;
}

/** Попыток доставки по умолчанию: первая и два повтора. */
export const DEFAULT_ATTEMPTS = 3;
/** Пауза между попытками по умолчанию, секунд. */
export const DEFAULT_RETRY_INTERVAL = 60;

/**
 * Веб-хук — запись списка редактора контента (ключ `webhooks`) в «Настройках».
 * Своё у хука — название, активность и правила повторов; адрес, секрет
 * и подписка («Списки», «Типы контента», «События») — системные свойства
 * списка (`system-properties.ts`). Как и хранилища, хуки общие на сайт —
 * владельца у строки нет, а видит и правит их только главный администратор.
 *
 * Поля «Сортировка» у хука нет, как у файлов: хуков единицы.
 */
@Table({ tableName: 'infoblock_webhooks' })
export class Webhooks extends Model<Webhooks, WebhookCreationAttrs> {
  @ApiProperty({ example: 1 })
  @Column({ type: DataType.INTEGER, autoIncrement: true, primaryKey: true })
  id: number;

  @ApiProperty({ example: 'farkop.ru — кеш' })
  @Column({ type: DataType.STRING, allowNull: false })
  name: string;

  @ApiProperty({
    example: true,
    description: 'Выключенный хук ничего не копит и не отправляет',
  })
  @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
  isActive: boolean;

  @ApiProperty({
    example: 3,
    description: 'Сколько раз отправить, пока сайт не ответит 2xx',
  })
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: DEFAULT_ATTEMPTS,
  })
  attempts: number;

  @ApiProperty({ example: 60, description: 'Пауза между попытками, секунд' })
  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: DEFAULT_RETRY_INTERVAL,
  })
  retryInterval: number;

  @ApiProperty({
    example: 0,
    description: 'До какого события очереди хук уже собрал доставки',
  })
  @Column({ type: DataType.INTEGER, allowNull: false, defaultValue: 0 })
  lastEventId: number;

  @ApiProperty({
    example: null,
    nullable: true,
    description:
      'Адрес и секрет, которые уже проверяли запросом `ping`: поменялись — проверка уйдёт снова',
  })
  @Column({ type: DataType.STRING(64), allowNull: true })
  checkedKey: string | null;

  @ApiProperty({ example: '2026-12-10T10:00:00.000Z' })
  createdAt: Date;

  @ApiProperty({ example: '2026-12-10T10:00:00.000Z' })
  updatedAt: Date;
}
