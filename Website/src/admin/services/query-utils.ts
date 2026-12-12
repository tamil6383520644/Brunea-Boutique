import type { IDateRangeFilters, IDatePickerControl } from 'src/admin/types/common';

import { fIsAfter } from 'src/admin/utils/format-time';

// ----------------------------------------------------------------------

/** Query params shared by the paginated back-office lists. */
export type ListQuery = {
  page?: number;
  limit?: number;
  search?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  /** Inclusive, YYYY-MM-DD */
  created_from?: string;
  /** Inclusive, YYYY-MM-DD */
  created_to?: string;
};

/** Result shape of the backend's delete endpoints (some deactivate instead of deleting). */
export type DeleteResult = { message: string };

export function toDateParam(value: IDatePickerControl) {
  return value && value.isValid() ? value.format('YYYY-MM-DD') : undefined;
}

/** created_from/created_to params for a date range (ignored while the range is invalid). */
export function dateRangeParams(range: IDateRangeFilters) {
  if (fIsAfter(range.startDate, range.endDate)) return {};
  return { created_from: toDateParam(range.startDate), created_to: toDateParam(range.endDate) };
}
