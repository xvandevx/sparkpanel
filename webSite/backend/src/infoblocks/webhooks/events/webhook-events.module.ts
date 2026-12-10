import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { WebhookEvent } from './webhook-event.model';
import { WebhookEventsService } from './webhook-events.service';

/**
 * Очередь веб-хуков — отдельным модулем без зависимостей: её пишут журнал,
 * значения свойств, домены, файлы, черновики и настройки списков, а сами хуки
 * (`WebhooksModule`) зависят от значений свойств. Будь очередь частью модуля
 * хуков, импорты замкнулись бы в кольцо.
 */
@Module({
  imports: [SequelizeModule.forFeature([WebhookEvent])],
  providers: [WebhookEventsService],
  exports: [WebhookEventsService],
})
export class WebhookEventsModule {}
