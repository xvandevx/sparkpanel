import { useState } from 'react';
import { Tabs, Typography } from 'antd';
import { PageTitle } from '../../ui';
import DeliveryLog from './DeliveryLog';
import WebhookList from './WebhookList';

type WebhooksTab = 'hooks' | 'deliveries';

/**
 * «Веб-хуки» — подпункт «Настроек», только главному администратору: панель
 * сама сообщает сайтам об изменениях контента, и сайт сбрасывает свой кеш.
 * «Хуки» — список на редакторе контента; «Доставки» — журнал всех хуков
 * за сутки с отбором по хуку.
 */
export default function WebhooksScreen() {
  const [tab, setTab] = useState<WebhooksTab>('hooks');

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <PageTitle>Веб-хуки</PageTitle>
        <Typography.Text type="secondary">
          Когда в панели меняются страницы, контент, товары, категории, домены или файлы, она сама отправляет POST на
          адрес хука. Сайт по нему сбрасывает свой кеш или пересобирается.
        </Typography.Text>
      </div>
      <Tabs
        activeKey={tab}
        onChange={(key) => setTab(key as WebhooksTab)}
        // Список и журнал читаются при каждом показе вкладки — статусы доставок свежие
        destroyOnHidden
        items={[
          { key: 'hooks', label: 'Хуки', children: <WebhookList /> },
          { key: 'deliveries', label: 'Доставки', children: <DeliveryLog /> },
        ]}
      />
    </div>
  );
}
