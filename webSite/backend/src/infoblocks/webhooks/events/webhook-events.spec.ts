import { WebhookEventsService } from './webhook-events.service';
import { HookEvent, HookList, hookApiKey, hookTargetOf } from './webhook-lists';

function setup() {
  const eventRepo = { create: jest.fn(async () => undefined) };
  return { service: new WebhookEventsService(eventRepo as never), eventRepo };
}

describe('hookTargetOf', () => {
  it('знает разделы хука, остальные списки — мимо', () => {
    expect(hookTargetOf('pages')).toEqual({
      list: HookList.Pages,
      contentId: null,
    });
    expect(hookTargetOf('product-categories')).toEqual({
      list: HookList.Categories,
      contentId: null,
    });
    expect(hookTargetOf('content-items.3')).toEqual({
      list: HookList.Contents,
      contentId: 3,
    });
    expect(hookTargetOf('files.10')).toEqual({
      list: HookList.Files,
      contentId: null,
    });
    expect(hookTargetOf('property-files.6')).toEqual({
      list: HookList.Files,
      contentId: null,
    });
    // Типы контента, пользователи, роли, формы, сами хуки — не контент сайта
    for (const key of [
      'contents',
      'users',
      'roles',
      'forms',
      'webhooks',
      'storages',
    ]) {
      expect(hookTargetOf(key)).toBeNull();
    }
  });

  it('ключ раздела — его адрес во внешнем API', () => {
    expect(hookApiKey({ list: HookList.Products, contentId: null }, null)).toBe(
      '/catalog/products',
    );
    expect(hookApiKey({ list: HookList.Contents, contentId: 3 }, 'news')).toBe(
      '/contents/news',
    );
    expect(hookApiKey({ list: HookList.Files, contentId: null }, null)).toBe(
      'files',
    );
  });
});

describe('WebhookEventsService.recordChanged', () => {
  it('правка только активности — включение или выключение', async () => {
    const { service, eventRepo } = setup();
    await service.recordChanged({
      listKey: 'products',
      recordId: '5',
      action: 'update',
      fields: ['isActive'],
      isActive: false,
    });
    await service.recordChanged({
      listKey: 'products',
      recordId: '5',
      action: 'update',
      fields: ['isActive'],
      isActive: true,
    });
    await service.recordChanged({
      listKey: 'products',
      recordId: '5',
      action: 'update',
      fields: ['isActive', 'name'],
    });
    expect(
      eventRepo.create.mock.calls.map((call) => (call as unknown[])[0]),
    ).toEqual([
      {
        list: HookList.Products,
        contentId: null,
        recordId: 5,
        action: HookEvent.Deactivate,
      },
      {
        list: HookList.Products,
        contentId: null,
        recordId: 5,
        action: HookEvent.Activate,
      },
      {
        list: HookList.Products,
        contentId: null,
        recordId: 5,
        action: HookEvent.Update,
      },
    ]);
  });

  it('список, которого хук не касается, ничего не пишет', async () => {
    const { service, eventRepo } = setup();
    await service.recordChanged({
      listKey: 'users',
      recordId: '1',
      action: 'create',
    });
    await service.recordChanged({
      listKey: 'pages',
      recordId: 'element-3',
      action: 'create',
    });
    expect(eventRepo.create).not.toHaveBeenCalled();
  });
});
