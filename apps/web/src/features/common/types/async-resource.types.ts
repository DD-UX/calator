import type { ApiError } from '@calator/sdk/errors';

/**
 * The four states a fetched thing can be in — as a value map, so the type is derived
 * rather than hand-written alongside it.
 *
 * `idle` and `loading` are separate because the screens treat them differently: `idle`
 * means "the request has not been made", which is what a structural skeleton is for, and
 * `loading` after data already exists is a refresh, which must NOT blank the screen.
 */
export const ASYNC_STATUS = {
  idle: 'idle',
  loading: 'loading',
  ready: 'ready',
  error: 'error',
} as const;

export type AsyncStatusType = (typeof ASYNC_STATUS)[keyof typeof ASYNC_STATUS];

export interface AsyncResourceType<TData> {
  status: AsyncStatusType;

  /**
   * Retained across a reload, deliberately. Throwing the previous page away the moment a
   * refresh starts is what makes a filter change flash an empty grid — the skeleton is
   * for a FIRST load, and a refresh should dim, not vanish.
   */
  data: TData | null;
  error: ApiError | null;

  /** True only while there is nothing to show yet — what a structural skeleton keys off. */
  isFirstLoad: boolean;

  /** True while a refresh is in flight over data that is already on screen. */
  isRefreshing: boolean;

  /**
   * Runs the fetch. Returns the data, so a caller that needs to act on the result can
   * `await` it instead of watching state with an effect — which is the whole point of
   * keeping the flow imperative.
   */
  load: () => Promise<TData | null>;
}
