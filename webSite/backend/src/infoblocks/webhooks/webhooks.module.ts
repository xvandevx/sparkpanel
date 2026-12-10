import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { Contents } from '../contents/contents.model';
import { InfoblockSettingsModule } from '../settings/settings.module';
import { InfoblockValuesModule } from '../values/values.module';
import { DeliveriesController } from './deliveries/deliveries.controller';
import { DeliveriesService } from './deliveries/deliveries.service';
import { WebhookDelivery } from './deliveries/webhook-delivery.model';
import { WebhookEvent } from './events/webhook-event.model';
import { WebhookEventsModule } from './events/webhook-events.module';
import { WebhookDispatcherService } from './webhook-dispatcher.service';
import { WebhooksController } from './webhooks.controller';
import { Webhooks } from './webhooks.model';
import { WebhooksService } from './webhooks.service';

/**
 * Веб-хуки: список хуков (редактор контента в «Настройках»), доставки и их
 * отправка. Очередь изменений — отдельный `WebhookEventsModule`: её пишут
 * разделы панели, а этот модуль её читает.
 *
 * Типы контента здесь только читаются: ключ раздела в теле — `/contents/{код}`.
 */
@Module({
  imports: [
    SequelizeModule.forFeature([
      Webhooks,
      WebhookDelivery,
      WebhookEvent,
      Contents,
    ]),
    WebhookEventsModule,
    // Адрес, секрет и подписка — значения свойств списка; варианты — в его настройках
    InfoblockValuesModule,
    InfoblockSettingsModule,
  ],
  controllers: [WebhooksController, DeliveriesController],
  providers: [WebhooksService, DeliveriesService, WebhookDispatcherService],
  exports: [WebhooksService],
})
export class WebhooksModule {}
