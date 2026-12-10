import { DownOutlined, ReloadOutlined } from '@ant-design/icons';
import { Alert, App, Button, Card, Dropdown, Segmented, Select, Table, Tag, Typography } from 'antd';
import { formatDateTime } from '../../../logic/dateFormat';
import {
  attemptsText,
  DELIVERIES_VIEWS,
  deliveryResult,
  deliveryTone,
  deliveryWhat,
  prettyJson,
  useDeliveries,
  useWebhookOptions,
  type DeliveriesView,
  type Delivery,
} from '../../../logic/webhooks';

const errorText = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

const CODE_STYLE = { margin: 0, maxHeight: 320, overflow: 'auto', fontSize: 12 } as const;

/**
 * Вкладка «Доставки»: журнал всех хуков за сутки, новые сверху. Отбор по хуку
 * и виду; ошибку можно отправить ещё раз, ошибки или всё — очистить
 * (по выбранному хуку или по всем). Строка раскрывается: тело, заголовки, ответ.
 */
export default function DeliveryLog() {
  const log = useDeliveries();
  const { options } = useWebhookOptions();
  const { message, modal } = App.useApp();
  const scopeText = log.filter.webhookId === null ? 'у всех хуков' : 'у выбранного хука';

  const run = async (action: () => Promise<unknown>, success: string, failure: string) => {
    try {
      await action();
      message.success(success);
    } catch (error) {
      message.error(errorText(error, failure));
    }
  };

  const confirmClear = (isErrorsOnly: boolean) =>
    modal.confirm({
      title: isErrorsOnly ? 'Очистить ошибки?' : 'Очистить все доставки?',
      content: `Удалятся ${isErrorsOnly ? 'доставки с ошибкой' : 'все доставки, и ждущие повтора тоже'} ${scopeText}.`,
      okText: 'Очистить',
      okButtonProps: { danger: !isErrorsOnly },
      cancelText: 'Отмена',
      onOk: () => run(() => log.clear(isErrorsOnly), 'Доставки очищены', 'Не удалось очистить доставки'),
    });

  return (
    <div className="flex flex-col gap-4">
      {log.error && <Alert type="error" showIcon title={log.error} />}

      <Card title="Доставки за сутки" styles={{ body: { padding: 0 } }}>
        <div className="flex flex-wrap items-center gap-3" style={{ padding: '12px 16px' }}>
          <Select<number>
            style={{ minWidth: 240 }}
            allowClear
            placeholder="Все хуки"
            value={log.filter.webhookId ?? undefined}
            onChange={(webhookId) => log.changeFilter({ webhookId: webhookId ?? null })}
            options={options}
          />
          <Segmented<DeliveriesView>
            options={DELIVERIES_VIEWS}
            value={log.filter.view}
            onChange={(view) => log.changeFilter({ view })}
          />
          <div className="ml-auto flex flex-wrap gap-2">
            <Button icon={<ReloadOutlined />} onClick={log.reload}>
              Обновить
            </Button>
            <Button
              disabled={log.errorsCount === 0}
              onClick={() =>
                run(log.retryErrors, 'Ошибки поставлены в очередь', 'Не удалось поставить ошибки в очередь')
              }
            >
              Повторить ошибки · {log.errorsCount}
            </Button>
            <Dropdown
              trigger={['click']}
              menu={{
                items: [
                  { key: 'errors', label: `Очистить ошибки ${scopeText}` },
                  { key: 'all', label: `Очистить всё ${scopeText}`, danger: true },
                ],
                onClick: ({ key }) => confirmClear(key === 'errors'),
              }}
            >
              <Button>
                Очистить <DownOutlined />
              </Button>
            </Dropdown>
          </div>
        </div>
        <Table<Delivery>
          rowKey="id"
          loading={log.isLoading}
          dataSource={log.deliveries}
          scroll={{ x: 960 }}
          locale={{ emptyText: 'Доставок за сутки не было' }}
          pagination={{
            current: log.page,
            pageSize: log.pageSize,
            total: log.total,
            pageSizeOptions: [20, 50, 100],
            showSizeChanger: true,
            onChange: log.changePage,
          }}
          expandable={{
            expandedRowRender: (delivery) => (
              <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                <div className="flex min-w-0 flex-col gap-1">
                  <Typography.Text strong>Тело запроса</Typography.Text>
                  <Typography.Paragraph copyable={{ text: delivery.body }} style={{ margin: 0 }}>
                    <pre style={CODE_STYLE}>{prettyJson(delivery.body)}</pre>
                  </Typography.Paragraph>
                </div>
                <div className="flex min-w-0 flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <Typography.Text strong>Заголовки</Typography.Text>
                    <pre style={CODE_STYLE}>{prettyJson(delivery.requestHeaders) || 'Ещё не отправляли'}</pre>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Typography.Text strong>Ответ сайта</Typography.Text>
                    <pre style={CODE_STYLE}>{delivery.responseText || '—'}</pre>
                  </div>
                </div>
              </div>
            ),
          }}
          columns={[
            {
              key: 'createdAt',
              title: 'Время',
              width: 170,
              render: (_, delivery) => formatDateTime(delivery.createdAt),
            },
            { key: 'webhook', title: 'Хук', width: 200, render: (_, delivery) => delivery.webhookName || '—' },
            {
              key: 'what',
              title: 'Что ушло',
              render: (_, delivery) => (
                <div className="flex flex-col">
                  <Typography.Text>{deliveryWhat(delivery)}</Typography.Text>
                  {delivery.summary && <Typography.Text type="secondary">{delivery.summary}</Typography.Text>}
                </div>
              ),
            },
            {
              key: 'result',
              title: 'Ответ',
              width: 200,
              render: (_, delivery) => (
                <div className="flex flex-col items-start gap-1">
                  <Tag color={deliveryTone(delivery)}>{deliveryResult(delivery)}</Tag>
                  {delivery.durationMs !== null && delivery.durationMs !== undefined && (
                    <Typography.Text type="secondary">{delivery.durationMs} мс</Typography.Text>
                  )}
                </div>
              ),
            },
            {
              key: 'attempts',
              title: 'Попытки',
              width: 220,
              render: (_, delivery) => (
                <div className="flex flex-col items-start">
                  <Typography.Text>{attemptsText(delivery)}</Typography.Text>
                  {delivery.status === 'error' && (
                    <Button
                      type="link"
                      size="small"
                      style={{ padding: 0 }}
                      onClick={() =>
                        run(
                          () => log.retry(delivery.id),
                          'Доставка поставлена в очередь',
                          'Не удалось поставить доставку в очередь',
                        )
                      }
                    >
                      Отправить ещё раз
                    </Button>
                  )}
                </div>
              ),
            },
          ]}
        />
        <Typography.Paragraph type="secondary" style={{ margin: 0, padding: '12px 16px' }}>
          Доставки хранятся сутки — старше удаляются сами. Повтор уходит с тем же номером доставки и тем же телом;
          сколько попыток и через сколько секунд — задаётся в хуке.
        </Typography.Paragraph>
      </Card>
    </div>
  );
}
