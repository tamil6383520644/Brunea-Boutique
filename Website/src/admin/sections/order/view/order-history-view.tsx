import type { ApiHistoryEntry } from 'src/admin/services/order-service';
import type { CrudColumn, ListFilters, ActiveFilter } from 'src/admin/sections/common';

import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';

import { fDate, fTime } from 'src/admin/utils/format-time';

import { DashboardContent } from 'src/admin/layouts/dashboard';
import { orderService, ORDER_STATUSES, ORDER_STATUS_COLOR } from 'src/admin/services/order-service';

import { Label } from 'src/admin/components/label';
import { FiltersDrawer } from 'src/admin/components/filters-drawer';

import {
  ALL,
  OrderLink,
  CrudTable,
  ListHeader,
  ListToolbar,
  SelectFilter,
  dateRangeChip,
  ActiveFilters,
  useServerList,
  DateRangeFilter,
} from 'src/admin/sections/common';

// ----------------------------------------------------------------------

type Filters = ListFilters & { status: string };

const DEFAULTS: Filters = { search: '', status: ALL, startDate: null, endDate: null };

const STATUS_OPTIONS = [
  { value: ALL, label: 'All' },
  ...ORDER_STATUSES.map((s) => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) })),
];

const orderOf = (row: ApiHistoryEntry) => (typeof row.order_id === 'object' ? row.order_id : null);

const COLUMNS: CrudColumn<ApiHistoryEntry>[] = [
  {
    id: 'updated_at',
    label: 'When',
    width: 150,
    render: (row) => (
      <Box>
        <Typography variant="body2">{fDate(row.updated_at)}</Typography>
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          {fTime(row.updated_at)}
        </Typography>
      </Box>
    ),
  },
  {
    id: 'order',
    label: 'Order',
    width: 190,
    sortable: false,
    render: (row) => <OrderLink order={orderOf(row)} />,
  },
  {
    id: 'customer',
    label: 'Customer',
    sortable: false,
    render: (row) => orderOf(row)?.customer_id?.customer_name ?? '—',
  },
  {
    id: 'status',
    label: 'Status',
    width: 130,
    render: (row) => (
      <Label
        color={ORDER_STATUS_COLOR[row.status as keyof typeof ORDER_STATUS_COLOR] ?? 'default'}
        sx={{ textTransform: 'capitalize' }}
      >
        {row.status}
      </Label>
    ),
  },
  {
    id: 'note',
    label: 'Note',
    sortable: false,
    render: (row) =>
      row.note || (
        <Box component="span" sx={{ color: 'text.disabled' }}>
          —
        </Box>
      ),
  },
  {
    id: 'updated_by',
    label: 'By',
    width: 150,
    sortable: false,
    render: (row) =>
      row.updated_by?.name ?? (
        <Box component="span" sx={{ color: 'text.secondary' }}>
          Customer / system
        </Box>
      ),
  },
];

/** Every status change and note across all orders, newest first. */
export function OrderHistoryView() {
  const drawer = useBoolean();

  const list = useServerList<ApiHistoryEntry, Filters>({
    defaults: DEFAULTS,
    fetch: orderService.historyLog,
    toParams: (f) => ({ status: f.status === ALL ? undefined : f.status }),
    defaultOrderBy: 'updated_at',
  });
  const { table, filters: f, update, reset } = list;

  const activeFilters: ActiveFilter[] = [
    ...(f.status !== ALL
      ? [{ label: 'Status:', value: f.status, onRemove: () => update({ status: ALL }) }]
      : []),
    ...dateRangeChip(f, () => update({ startDate: null, endDate: null }), 'Date:'),
    ...(f.search
      ? [{ label: 'Order:', value: f.search, onRemove: () => update({ search: '' }) }]
      : []),
  ];

  return (
    <DashboardContent>
      <ListHeader heading="Order history" />

      {list.error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {list.error}
        </Alert>
      )}

      <Card>
        <ListToolbar
          search={f.search}
          onSearch={(search) => update({ search })}
          placeholder="Search order number..."
        >
          <FiltersDrawer
            open={drawer.value}
            onOpen={drawer.onTrue}
            onClose={drawer.onFalse}
            canReset={f.status !== ALL || !!(f.startDate || f.endDate)}
            onReset={() => update({ status: ALL, startDate: null, endDate: null })}
          >
            <SelectFilter
              label="Status"
              value={f.status}
              options={STATUS_OPTIONS}
              onChange={(status) => update({ status })}
            />
            <DateRangeFilter
              label="Date"
              startDate={f.startDate}
              endDate={f.endDate}
              onChange={update}
            />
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
          getRowLabel={(row) => row.status}
          minWidth={1000}
        />
      </Card>
    </DashboardContent>
  );
}
