import Chip from '@mui/material/Chip';

import { chipProps, FiltersBlock, FiltersResult } from 'src/admin/components/filters-result';

// ----------------------------------------------------------------------

export type ActiveFilter = {
  /** Block label, e.g. "Status:". */
  label: string;
  /** Chip text, e.g. "Active". */
  value: string;
  onRemove: () => void;
};

type Props = {
  filters: ActiveFilter[];
  totalResults: number;
  onReset: () => void;
};

/** "N results found" + removable chips for every active filter (kit's FiltersResult). */
export function ActiveFilters({ filters, totalResults, onReset }: Props) {
  if (!filters.length) return null;

  return (
    <FiltersResult totalResults={totalResults} onReset={onReset} sx={{ p: 2.5, pt: 0 }}>
      {filters.map((filter) => (
        <FiltersBlock key={filter.label} label={filter.label} isShow>
          <Chip
            {...chipProps}
            label={filter.value}
            onDelete={filter.onRemove}
            sx={{ textTransform: 'capitalize' }}
          />
        </FiltersBlock>
      ))}
    </FiltersResult>
  );
}
