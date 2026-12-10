import { CONTENT_ITEMS_KIND } from '../../contents/content-lists';
import { PROPERTY_FILES_KIND } from '../../files/file-lists';
import { CATEGORIES_LIST, PRODUCTS_LIST } from '../../products/product-lists';

/** Ключ списка хуков в редакторе контента: под ним свойства хука и их значения. */
export const WEBHOOKS_LIST = 'webhooks';

/**
 * Разделы, чьи правки уходят в хук. Код — вариант системного свойства
 * «Списки» у хука и раздел события в очереди. Типов контента здесь нет:
 * это настройка, а не запись сайта, — сайт берёт элементы по коду типа.
 */
export enum HookList {
  Pages = 'pages',
  Contents = 'contents',
  Products = 'products',
  Categories = 'categories',
  Domains = 'domains',
  Files = 'files',
}

export const HOOK_LISTS: { code: HookList; name: string }[] = [
  { code: HookList.Pages, name: 'Страницы' },
  { code: HookList.Contents, name: 'Контент' },
  { code: HookList.Products, name: 'Товары' },
  { code: HookList.Categories, name: 'Категории товаров' },
  { code: HookList.Domains, name: 'Домены' },
  { code: HookList.Files, name: 'Файлы' },
];

/**
 * Что случилось с записью. Код — вариант системного свойства «События»:
 * в тело запроса событие не уходит, оно только отбирает, что слать хуку.
 */
export enum HookEvent {
  Create = 'create',
  Update = 'update',
  Delete = 'delete',
  Publish = 'publish',
  Activate = 'activate',
  Deactivate = 'deactivate',
  /** В настройках списка поменяли свойства — записи при этом не менялись */
  Properties = 'properties',
}

export const HOOK_EVENTS: { code: HookEvent; name: string }[] = [
  { code: HookEvent.Create, name: 'Создание' },
  { code: HookEvent.Update, name: 'Изменение' },
  { code: HookEvent.Delete, name: 'Удаление' },
  { code: HookEvent.Publish, name: 'Публикация черновика' },
  { code: HookEvent.Activate, name: 'Включение' },
  { code: HookEvent.Deactivate, name: 'Выключение' },
  { code: HookEvent.Properties, name: 'Изменение свойств списка' },
];

/** События, которые хук получает, когда в «Событиях» ничего не выбрано. */
export const DEFAULT_HOOK_EVENTS: HookEvent[] = HOOK_EVENTS.map(
  (item) => item.code,
).filter((code) => code !== HookEvent.Properties);

/** Раздел хука и тип контента у его элементов. */
export interface HookTarget {
  list: HookList;
  /** Номер типа контента — только у элементов контента */
  contentId: number | null;
}

/**
 * Ключ списка панели → раздел хука. Списки, которых хук не касается
 * (пользователи, роли, формы, типы контента, хранилища), — null.
 */
export function hookTargetOf(listKey: string): HookTarget | null {
  const [kind, owner] = listKey.split('.');
  switch (kind) {
    case 'pages':
      return { list: HookList.Pages, contentId: null };
    case PRODUCTS_LIST:
      return { list: HookList.Products, contentId: null };
    case CATEGORIES_LIST:
      return { list: HookList.Categories, contentId: null };
    case 'domains':
      return { list: HookList.Domains, contentId: null };
    case 'files':
    case PROPERTY_FILES_KIND:
      return { list: HookList.Files, contentId: null };
    case CONTENT_ITEMS_KIND: {
      const contentId = Number(owner);
      return Number.isInteger(contentId)
        ? { list: HookList.Contents, contentId }
        : null;
    }
    default:
      return null;
  }
}

/**
 * Ключ раздела в теле запроса — его адрес во внешнем API: сайт дописывает
 * `/items/{номер}` и сразу получает запись. Файлов во внешнем API нет —
 * у них просто `files`. Тип контента без кода — по номеру: так он и
 * останется узнаваемым в журнале доставок.
 */
export function hookApiKey(
  target: HookTarget,
  contentCode: string | null,
): string {
  switch (target.list) {
    case HookList.Pages:
      return '/pages';
    case HookList.Products:
      return '/catalog/products';
    case HookList.Categories:
      return '/catalog/categories';
    case HookList.Domains:
      return '/domains';
    case HookList.Files:
      return 'files';
    case HookList.Contents:
      return `/contents/${contentCode || target.contentId}`;
  }
}

/** Название раздела для журнала доставок: «Товары 30 · Страницы 5». */
export const hookListName = (list: HookList): string =>
  HOOK_LISTS.find((item) => item.code === list)?.name ?? list;
