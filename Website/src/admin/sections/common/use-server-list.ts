import type { Paginated } from 'src/admin/lib/api-client';
import type { ListQuery } from 'src/admin/services/query-utils';
import type { IDateRangeFilters } from 'src/admin/types/common';

import { useCallback } from 'react';
import { useDebounce, useSetState } from 'minimal-shared/hooks';

import { useApiQuery } from 'src/admin/hooks/use-api-query';

import { dateRangeParams } from 'src/admin/services/query-utils';

import { useTable } from 'src/admin/components/table';

// ----------------------------------------------------------------------

export type ListFilters = IDateRangeFilters & { search: string };

type Options<T, F extends ListFilters> = {
  defaults: F;
  fetch: (params: ListQuery & Record<string, unknown>) => Promise<Paginated<T>>;
  /** Extra API params from the filters (and fixed ones like customer_id). */
  toParams?: (filters: F) => Record<string, unknown>;
  defaultOrderBy?: string;
  defaultOrder?: 'asc' | 'desc';
  defaultRowsPerPage?: number;
};

/**
 * Server-side list state: table (page/sort/selection), filters, debounced search,
 * date range → API params, and the fetch itself.
 */
export function useServerList<T, F extends ListFilters>({
  defaults,
  fetch,
  toParams,
  defaultOrderBy = 'createdAt',
  defaultOrder = 'desc',
  defaultRowsPerPage = 10,
}: Options<T, F>) {
  const table = useTable({ defaultOrderBy, defaultOrder, defaultRowsPerPage });
  const filters = useSetState<F>(defaults);
  const f = filters.state;

  const search = useDebounce(f.search.trim(), 400);

  const params: ListQuery & Record<string, unknown> = {
    page: table.page + 1,
    limit: table.rowsPerPage,
    search: search || undefined,
    sort_by: table.orderBy,
    order: table.order,
    ...dateRangeParams(f),
    ...toParams?.(f),
  };

  const query = useApiQuery(JSON.stringify(params), () => fetch(params));

  const { onResetPage } = table;
  const { setState, resetState } = filters;

  const update = useCallback(
    (value: Partial<F>) => {
      onResetPage();
      setState(value);
    },
    [onResetPage, setState]
  );

  const reset = useCallback(() => {
    onResetPage();
    resetState();
  }, [onResetPage, resetState]);

  return {
    table,
    filters: f,
    update,
    reset,
    params,
    rows: query.data?.data ?? [],
    total: query.data?.pagination.total ?? 0,
    loading: query.loading,
    error: query.error,
    reload: query.reload,
  };
}
