import type { Dayjs } from 'dayjs';

// ----------------------------------------------------------------------

export type IDatePickerControl = Dayjs | null;

/** Filter state shared by every list page's date range. */
export type IDateRangeFilters = {
  startDate: IDatePickerControl;
  endDate: IDatePickerControl;
};
