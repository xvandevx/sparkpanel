import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import type { AppDispatch } from '../../redux';
import {
  clearDeliveriesThunk,
  loadDeliveriesThunk,
  retryDeliveryThunk,
  retryErrorDeliveriesThunk,
  type Delivery,
} from '../../redux/action-creaters/webhooks';
import type { DeliveriesView } from './deliveryFormat';

export interface DeliveriesFilter {
  /** Только доставки этого хука; null — всех */
  webhookId: number | null;
  view: DeliveriesView;
}

const FIRST_PAGE = { page: 1, pageSize: 50 };

/**
 * Вкладка «Доставки»: журнал всех хуков за сутки — отбор по хуку и виду,
 * страница с сервера; повтор и очистка — по выбранному хуку или по всем.
 * Сменили отбор — снова первая страница; после действия журнал перечитывается.
 */
export function useDeliveries() {
  const dispatch = useDispatch<AppDispatch>();
  const [filter, setFilter] = useState<DeliveriesFilter>({ webhookId: null, view: 'all' });
  const [paging, setPaging] = useState(FIRST_PAGE);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [total, setTotal] = useState(0);
  const [errorsCount, setErrorsCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    setIsLoading(true);
    dispatch(
      loadDeliveriesThunk({
        webhookId: filter.webhookId ?? undefined,
        view: filter.view,
        ...paging,
      }),
    )
      .then((page) => {
        if (!isCurrent) return;
        setDeliveries(page.items);
        setTotal(page.total);
        setErrorsCount(page.errorsCount);
        setError(null);
      })
      .catch((reason: unknown) => {
        if (isCurrent) setError(reason instanceof Error ? reason.message : 'Не удалось загрузить доставки');
      })
      .finally(() => isCurrent && setIsLoading(false));
    return () => {
      isCurrent = false;
    };
  }, [dispatch, filter, paging, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);

  const changeFilter = (patch: Partial<DeliveriesFilter>) => {
    setFilter((prev) => ({ ...prev, ...patch }));
    setPaging((prev) => ({ ...prev, page: 1 }));
  };

  const changePage = (page: number, pageSize: number) => setPaging({ page, pageSize });

  /** Действие — и журнал заново: статусы поменялись. Ошибку бросает текстом. */
  const act = async <T>(run: () => Promise<T>): Promise<T> => {
    try {
      return await run();
    } finally {
      reload();
    }
  };

  const scope = filter.webhookId ?? undefined;
  const retry = (id: number) => act(() => dispatch(retryDeliveryThunk(id)));
  const retryErrors = () => act(() => dispatch(retryErrorDeliveriesThunk(scope)));
  const clear = (isErrorsOnly: boolean) => act(() => dispatch(clearDeliveriesThunk(scope, isErrorsOnly)));

  return {
    deliveries,
    total,
    errorsCount,
    ...paging,
    filter,
    isLoading,
    error,
    changeFilter,
    changePage,
    reload,
    retry,
    retryErrors,
    clear,
  };
}
