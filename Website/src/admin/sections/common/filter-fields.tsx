import type { IDateRangeFilters, IDatePickerControl } from 'src/admin/types/common';

import Box from '@mui/material/Box';
import Radio from '@mui/material/Radio';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import RadioGroup from '@mui/material/RadioGroup';
import InputAdornment from '@mui/material/InputAdornment';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import FormControlLabel from '@mui/material/FormControlLabel';

import { fDate, fIsAfter, fDateRangeShortLabel } from 'src/admin/utils/format-time';

import { FiltersSection } from 'src/admin/components/filters-drawer';

import type { ActiveFilter } from './active-filters';

// ----------------------------------------------------------------------

export type Option<V extends string = string> = { value: V; label: string };

export const ALL = 'all';

export const STATUS_FILTER_OPTIONS: Option[] = [
  { value: ALL, label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

/** True when both dates are set and the end is before the start. */
export function hasDateError({ startDate, endDate }: IDateRangeFilters) {
  return fIsAfter(startDate, endDate);
}

/** Chip for the active date range (none when both dates are empty). */
export function dateRangeChip(
  { startDate, endDate }: IDateRangeFilters,
  onRemove: () => void,
  label = 'Created:'
): ActiveFilter[] {
  if (!startDate && !endDate) return [];
  const value =
    startDate && endDate
      ? fDateRangeShortLabel(startDate, endDate)
      : startDate
        ? `From ${fDate(startDate)}`
        : `Until ${fDate(endDate)}`;
  return [{ label, value, onRemove }];
}

// ----------------------------------------------------------------------

type OptionFilterProps = {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
};

/** Single-choice filter (radio list) for the filters drawer. */
export function OptionFilter({ label, value, options, onChange }: OptionFilterProps) {
  return (
    <FiltersSection label={label}>
      <RadioGroup value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <FormControlLabel
            key={option.value}
            value={option.value}
            control={<Radio />}
            label={option.label}
          />
        ))}
      </RadioGroup>
    </FiltersSection>
  );
}

// ----------------------------------------------------------------------

type DateRangeFilterProps = IDateRangeFilters & {
  label?: string;
  onChange: (value: Partial<IDateRangeFilters>) => void;
};

/** Start/end date pickers for the filters drawer (same UX as the kit's tour filters). */
export function DateRangeFilter({
  label = 'Created date',
  startDate,
  endDate,
  onChange,
}: DateRangeFilterProps) {
  const dateError = hasDateError({ startDate, endDate });

  return (
    <FiltersSection label={label}>
      <DatePicker
        label="Start date"
        value={startDate}
        onChange={(value: IDatePickerControl) => onChange({ startDate: value })}
        slotProps={{ field: { clearable: true } }}
        sx={{ mb: 2.5 }}
      />

      <DatePicker
        label="End date"
        value={endDate}
        onChange={(value: IDatePickerControl) => onChange({ endDate: value })}
        slotProps={{
          field: { clearable: true },
          textField: {
            error: dateError,
            helperText: dateError ? 'End date must be later than start date' : null,
          },
        }}
      />
    </FiltersSection>
  );
}

// ----------------------------------------------------------------------

/** Single-choice dropdown for long option lists (e.g. categories). First option should be "All". */
export function SelectFilter({ label, value, options, onChange }: OptionFilterProps) {
  return (
    <FiltersSection label={label}>
      <TextField
        select
        fullWidth
        size="small"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>
    </FiltersSection>
  );
}

// ----------------------------------------------------------------------

type RangeFilterProps = {
  label: string;
  min: string;
  max: string;
  onChange: (value: { min?: string; max?: string }) => void;
  prefix?: string;
};

/** Min/max number inputs (values kept as strings; '' = no bound). */
export function RangeFilter({ label, min, max, onChange, prefix = '₹' }: RangeFilterProps) {
  const clean = (value: string) => value.replace(/[^0-9.]/g, '');
  const adornment = { startAdornment: <InputAdornment position="start">{prefix}</InputAdornment> };

  return (
    <FiltersSection label={label}>
      <Box sx={{ gap: 1.5, display: 'flex', alignItems: 'center' }}>
        <TextField
          size="small"
          placeholder="Min"
          value={min}
          onChange={(e) => onChange({ min: clean(e.target.value) })}
          slotProps={{ input: adornment, htmlInput: { inputMode: 'decimal' } }}
        />
        –
        <TextField
          size="small"
          placeholder="Max"
          value={max}
          onChange={(e) => onChange({ max: clean(e.target.value) })}
          slotProps={{ input: adornment, htmlInput: { inputMode: 'decimal' } }}
        />
      </Box>
    </FiltersSection>
  );
}
