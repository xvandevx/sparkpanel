import { Alert, App, Button, Popconfirm } from 'antd';
import {
  ContentEditor,
  FieldType,
  standardColumns,
  type BlockedSettings,
  type EditorColumns,
  type EditorFields,
  type EditorSettings,
} from '../../contentEditorNew';
import { CodeMode, ListKey } from '../../../logic/listSettings';
import { lastDeliveryText, useWebhooksActions, webhooksApi, type DeliveryState } from '../../../logic/webhooks';

/**
 * Вкладка «Хуки»: веб-хуки списком на редакторе контента, как «Хранилища».
 * Своё у хука — название, активность и правила повторов; адрес, секрет
 * и подписка («Списки», «Типы контента», «События») — системные свойства
 * списка: их сервер заводит сам, и карточка ставит их рядом с полями хука.
 * Сортировки у хуков нет, как у файлов: хуков единицы.
 */
const WEBHOOK_FIELDS: EditorFields = {
  name: { name: 'Название', isRequired: true, note: 'Так хук называется в списке и в доставках' },
  isActive: {
    name: 'Активность',
    type: FieldType.Switch,
    note: 'Выключенный хук ничего не копит и не отправляет; включат — получит только новое',
  },
  attempts: {
    name: 'Попыток',
    type: FieldType.Number,
    note: 'Сколько раз отправить, если сайт не ответил 2xx за 10 секунд. 1 — без повторов. Пусто — 3',
  },
  retryInterval: {
    name: 'Интервал между попытками, с',
    type: FieldType.Number,
    note: 'Пауза перед следующей попыткой. Пусто — 60',
  },
};

const WEBHOOK_COLUMNS: EditorColumns = {
  name: { name: 'Веб-хук', size: 220, isSort: true, isSearch: true },
  isActive: standardColumns.isActive,
  lastDelivery: {
    name: 'Последняя доставка',
    size: 260,
    logic: (row) => lastDeliveryText(row.lastDelivery as DeliveryState | null | undefined),
  },
};

/** Журнала у хуков нет (в нём осел бы секрет), свойства только системные, выгрузки нет. */
const WEBHOOK_VIEW: EditorSettings = {
  addLabel: 'Добавить веб-хук',
  isTitleHidden: true,
  isHistoryHidden: true,
  isListSettingsHidden: true,
  // В выгрузке оказались бы адреса и секреты — выгружать хуки незачем
  isExportHidden: true,
};

const WEBHOOK_BLOCKED: BlockedSettings = {
  maxDepth: 1,
  codeMode: CodeMode.None,
  isHistoryEnabled: false,
  isDraftEnabled: false,
};

export default function WebhookList() {
  const { reset } = useWebhooksActions();
  const { message } = App.useApp();

  const sendReset = async () => {
    try {
      await reset();
      message.success('Сброс отправлен включённым хукам');
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Не удалось отправить сброс');
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Alert
        type="info"
        showIcon
        title="Раз в секунду панель отправляет каждому включённому хуку все новые изменения его списков одним POST — номерами записей по разделу API. После сохранения адреса или секрета уходит проверочный запрос."
        action={
          <Popconfirm
            title="Сбросить кеш на всех сайтах?"
            description="Включённые хуки получат reset — сайты сбросят кеш целиком."
            okText="Сбросить"
            cancelText="Отмена"
            onConfirm={sendReset}
          >
            <Button>Сбросить кеш на всех сайтах</Button>
          </Popconfirm>
        }
      />
      <ContentEditor
        listKey={ListKey.webhooks}
        api={webhooksApi}
        blockedSettings={WEBHOOK_BLOCKED}
        settings={WEBHOOK_VIEW}
        fields={WEBHOOK_FIELDS}
        columns={WEBHOOK_COLUMNS}
      />
    </div>
  );
}

