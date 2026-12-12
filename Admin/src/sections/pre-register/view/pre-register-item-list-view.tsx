import type { ApiPreRegisterItem } from 'src/services/pre-register-service';
import type { CrudColumn, ListFilters, ActiveFilter } from 'src/sections/common';

import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';

import { useRouter } from 'src/routes/hooks';

import { useApiQuery } from 'src/hooks/use-api-query';

import { fDate } from 'src/utils/format-time';
import { fCurrency } from 'src/utils/format-number';

import { refName } from 'src/services/item-service';
import { DashboardContent } from 'src/layouts/dashboard';
import { collectionService } from 'src/services/collection-service';
import {
  preRegisterCover,
  preRegisterService,
  getPreRegisterItemState,
} from 'src/services/pre-register-service';

import { Label } from 'src/components/label';
import { toast } from 'src/components/snackbar';
import { FiltersDrawer } from 'src/components/filters-drawer';

import {
  ALL,
  runBulk,
  CrudTable,
  ActionIcon,
  ListHeader,
  toastError,
  ProductCell,
  ListToolbar,
  OptionFilter,
  dateRangeChip,
  ActiveFilters,
  useFormDialog,
  useServerList,
  DateRangeFilter,
} from 'src/sections/common';

import { PreRegisterItemFormDialog } from '../pre-register-item-form-dialog';

// ----------------------------------------------------------------------

type Filters = ListFilters & { state: string };

const DEFAULT_FILTERS: Filters = { search: '', state: ALL, startDate: null, endDate: null };

const STATE_OPTIONS = [
  { value: ALL, label: 'All' },
  { value: 'open', label: 'Open (shown on website)' },
  { value: 'sold_out', label: 'Count finished' },
  { value: 'closed', label: 'Closed' },
  { value: 'hidden', label: 'Hidden' },
];

const STATE_LABEL = {
  open: { label: 'Open', color: 'success' },
  sold_out: { label: 'Count finished', color: 'error' },
  closed: { label: 'Closed', color: 'warning' },
  hidden: { label: 'Hidden', color: 'default' },
} as const;

function SlotsCell({ row }: { row: ApiPreRegisterItem }) {
  const pct = row.total_slots ? (row.booked_count / row.total_slots) * 100 : 0;
  return (
    <Box sx={{ minWidth: 130 }}>
      <Typography variant="body2">
        <strong>{row.booked_count}</strong> / {row.total_slots} booked
      </Typography>
      <LinearProgress
        variant="determinate"
        value={pct}
        color={row.remaining === 0 ? 'error' : pct >= 75 ? 'warning' : 'primary'}
        sx={{ my: 0.5, height: 6, borderRadius: 1 }}
      />
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {row.remaining} left
      </Typography>
    </Box>
  );
}

const COLUMNS: CrudColumn<ApiPreRegisterItem>[] = [
  {
    id: 'title_name',
    label: 'Item',
    render: (row) => (
      <ProductCell
        product={{ _id: row._id, title_name: row.title_name }}
        image={preRegisterCover(row)}
        caption={[
          refName(row.collection_id, 'collection_name'),
          row.variants.length > 0 &&
            `${row.variants.length} color${row.variants.length === 1 ? '' : 's'}`,
          row.sizes.join(', '),
        ]
          .filter(Boolean)
          .join(' · ')}
        href={`/pre-register-items/${row._id}`}
      />
    ),
  },
  {
    id: 'price',
    label: 'Price',
    width: 120,
    render: (row) => (
      <Box>
        <Typography variant="body2">{fCurrency(row.price)}</Typography>
        {row.mrp && row.mrp > row.price ? (
          <Typography
            variant="caption"
            sx={{ color: 'text.disabled', textDecoration: 'line-through' }}
          >
            {fCurrency(row.mrp)}
          </Typography>
        ) : null}
      </Box>
    ),
  },
  { id: 'booked_count', label: 'Count', width: 170, render: (row) => <SlotsCell row={row} /> },
  {
    id: 'expected_date',
    label: 'Expected',
    width: 130,
    render: (row) => (row.expected_date ? fDate(row.expected_date) : '—'),
  },
  {
    id: 'is_active',
    label: 'Status',
    width: 150,
    render: (row) => {
      const s = STATE_LABEL[getPreRegisterItemState(row)];
      return (
        <Box sx={{ gap: 0.5, display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
          <Label color={s.color}>{s.label}</Label>
          {row.show_in_banner && row.is_active && (
            <Label variant="soft" color="info">
              Home banner
            </Label>
          )}
        </Box>
      );
    },
  },
];

/** Items customers can reserve before the stock arrives. Search, filters and paging run in the backend. */
export function PreRegisterItemListView() {
  const router = useRouter();
  const dialog = useFormDialog<ApiPreRegisterItem>();
  const drawer = useBoolean();
  const collections = useApiQuery('collections', collectionService.list);

  const list = useServerList<ApiPreRegisterItem, Filters>({
    defaults: DEFAULT_FILTERS,
    fetch: preRegisterService.listItems,
    toParams: (f) =>
      f.state === 'hidden'
        ? { is_active: false }
        : f.state === ALL
          ? {}
          : { state: f.state, is_active: true },
    defaultOrderBy: 'sort_order',
    defaultOrder: 'asc',
  });
  const { table, filters: f, update, reset, reload } = list;

  const activeFilters: ActiveFilter[] = [
    ...(f.state !== ALL
      ? [
          {
            label: 'Status:',
            value: STATE_OPTIONS.find((o) => o.value === f.state)?.label ?? f.state,
            onRemove: () => update({ state: ALL }),
          },
        ]
      : []),
    ...dateRangeChip(f, () => update({ startDate: null, endDate: null })),
    ...(f.search
      ? [{ label: 'Keyword:', value: f.search, onRemove: () => update({ search: '' }) }]
      : []),
  ];

  const handleDelete = async (row: ApiPreRegisterItem) => {
    try {
      const res = await preRegisterService.removeItem(row._id);
      toast.success(res.message);
      reload();
    } catch (err) {
      toastError(err);
    }
  };

  const handleDeleteSelected = async (ids: string[]) => {
    await runBulk(ids, preRegisterService.removeItem);
    reload();
  };

  return (
    <DashboardContent>
      <ListHeader
        heading="Pre-register items"
        createLabel="New pre-register item"
        onCreate={dialog.onCreate}
      />

      {list.error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {list.error}
        </Alert>
      )}

      <Card>
        <ListToolbar
          search={f.search}
          onSearch={(search) => update({ search })}
          placeholder="Search item name..."
        >
          <FiltersDrawer
            open={drawer.value}
            onOpen={drawer.onTrue}
            onClose={drawer.onFalse}
            canReset={f.state !== ALL || !!(f.startDate || f.endDate)}
            onReset={() => update({ state: ALL, startDate: null, endDate: null })}
          >
            <OptionFilter
              label="Status"
              value={f.state}
              options={STATE_OPTIONS}
              onChange={(state) => update({ state })}
            />
            <DateRangeFilter startDate={f.startDate} endDate={f.endDate} onChange={update} />
          </FiltersDrawer>
        </ListToolbar>

        <ActiveFilters filters={activeFilters} totalResults={list.total} onReset={reset} />

        <CrudTable
          table={table}
          columns={COLUMNS}
          rows={list.rows}
          total={list.total}
          loading={list.loading}
          getRowId={(row) => row._id}
          getRowLabel={(row) => row.title_name}
          onEdit={dialog.onEdit}
          onDelete={handleDelete}
          onDeleteSelected={handleDeleteSelected}
          deleteHint="Items that already have pre-registrations are hidden instead of deleted."
          rowActions={(row) => (
            <>
              <ActionIcon
                title="View details"
                icon="solar:eye-bold"
                onClick={() => router.push(`/pre-register-items/${row._id}`)}
              />
              <ActionIcon
                title="View pre-registrations"
                icon="solar:users-group-rounded-bold"
                onClick={() => router.push(`/pre-registrations?item=${row._id}`)}
              />
            </>
          )}
          minWidth={980}
        />
      </Card>

      <PreRegisterItemFormDialog
        open={dialog.open}
        onClose={dialog.onClose}
        current={dialog.current}
        onSaved={reload}
        collections={collections.data ?? []}
      />
    </DashboardContent>
  );
}
