import { useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../../redux';
import { loadEditorListThunk } from '../../redux/action-creaters/contentEditorNew';
import { resetWebhooksThunk } from '../../redux/action-creaters/webhooks';
import { emptyNewEditorList } from '../../redux/reducers/contentEditorNewReducer';
import type { WebhookDto } from '../../src/api/client';
import { ListKey } from '../listSettings';
import { webhooksApi } from './webhooksApi';

/**
 * Хуки для выбора в отборе «Доставок». Это тот же список редактора контента,
 * что на вкладке «Хуки»: вкладку могут не открывать, поэтому список грузится
 * при показе выбора.
 */
export function useWebhookOptions() {
  const dispatch = useDispatch<AppDispatch>();
  const list =
    useSelector((state: RootState) => state.contentEditorNew[ListKey.webhooks]) ?? emptyNewEditorList;

  useEffect(() => {
    dispatch(loadEditorListThunk(ListKey.webhooks, webhooksApi.list));
  }, [dispatch]);

  const options = useMemo(
    () => (list.items as WebhookDto[]).map((hook) => ({ value: hook.id, label: hook.name })),
    [list.items],
  );
  return { options };
}

/** «Сбросить кеш на всех сайтах»: всем включённым хукам уйдёт `reset`. Ошибку бросает текстом. */
export function useWebhooksActions() {
  const dispatch = useDispatch<AppDispatch>();
  const reset = () => dispatch(resetWebhooksThunk());
  return { reset };
}
