import type { IDateRangeFilters } from 'src/admin/types/common';
import type { CrudColumn, ActiveFilter } from 'src/admin/sections/common';
import type { ApiCoupon, DiscountType, CouponListParams } from 'src/admin/services/coupon-service';

import { useBoolean, useDebounce, useSetState } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';

import { useApiQuery } from 'src/admin/hooks/use-api-query';

import { fDate } from 'src/admin/utils/format-time';
import { fCurrency } from 'src/admin/utils/format-number';

import { DashboardContent } from 'src/admin/layouts/dashboard';
import { dateRangeParams } from 'src/admin/services/query-utils';
import { couponService, DISCOUNT_TYPE_OPTIONS } from 'src/admin/services/coupon-service';

import { Label } from 'src/admin/components/label';
import { toast } from 'src/admin/components/snackbar';
import { useTable } from 'src/admin/components/table';
import { FiltersDrawer } from 'src/admin/components/filters-drawer';

import {
  ALL,
  runBulk,
  CrudTable,
  ListHeader,
  toastError,
  ListToolbar,
  OptionFilter,
  dateRangeChip,
  ActiveFilters,
  useFormDialog,
  DateRangeFilter,
  STATUS_FILTER_OPTIONS,
} from 'src/admin/sections/common';

import { CouponFormDialog } from '../coupon-form-dialog';

// ----------------------------------------------------------------------

type Filters = IDateRangeFilters & { search: string; status: string; type: string };

const DEFAULT_FILTERS: Filters = {
  search: '',
  status: ALL,
  type: ALL,
  startDate: null,
  endDate: null,
};

const TYPE_OPTIONS = [{ value: ALL, label: 'All' }, ...DISCOUNT_TYPE_OPTIONS];

function couponState(c: ApiCoupon, now = new Date()) {
  if (!c.is_active) return 'inactive';
  if (c.valid_from && new Date(c.valid_from) > now) return 'scheduled';
  if (c.valid_until && new Date(c.valid_until) < now) return 'expired';
  if (c.total_usage_limit && c.used_count >= c.total_usage_limit) return 'used up';
  return 'active';
}

const STATE_COLOR = {
  active: 'success',
  scheduled: 'info',
  expired: 'warning',
  'used up': 'warning',
  inactive: 'default',
} as const;

const COLUMNS: CrudColumn<ApiCoupon>[] = [
  {
    id: 'code',
    label: 'Code',
    render: (row) => (
      <Box>
        <Typography variant="subtitle2">{row.code}</Typography>
        {row.description && (
          <Typography variant="caption" sx={{ color: 'text.secondary' }} noWrap>
            {row.description}
          </Typography>
        )}
      </Box>
    ),
  },
  {
    id: 'discount_value',
    label: 'Discount',
    width: 180,
    render: (row) =>
      row.discount_type === 'percentage'
        ? `${row.discount_value}%${row.max_discount_amount ? ` (max ${fCurrency(row.max_discount_amount)})` : ''}`
        : fCurrency(row.discount_value),
  },
  {
    id: 'min_order_value',
    label: 'Min order',
    width: 120,
    sortable: false,
    render: (row) => (row.min_order_value ? fCurrency(row.min_order_value) : '—'),
  },
  {
    id: 'used_count',
    label: 'Used',
    width: 100,
    align: 'center',
    render: (row) => `${row.used_count} / ${row.total_usage_limit ?? '∞'}`,
  },
  {
    id: 'valid_until',
    label: 'Validity',
    width: 220,
    render: (row) =>
      !row.valid_from && !row.valid_until
        ? 'Always'
        : `${row.valid_from ? fDate(row.valid_from) : '…'} – ${row.valid_until ? fDate(row.valid_until) : '…'}`,
  },
  {
    id: 'is_active',
    label: 'Status',
    width: 110,
    render: (row) => {
      const state = couponState(row);
      return (
        <Label color={STATE_COLOR[state]} sx={{ textTransform: 'capitalize' }}>
          {state}
        </Label>
      );
    },
  },
];

export function CouponListView() {
  const table = useTable({
    defaultOrderBy: 'createdAt',
    defaultOrder: 'desc',
    defaultRowsPerPage: 10,
  });
  const dialog = useFormDialog<ApiCoupon>();
  const drawer = useBoolean();

  const filters = useSetState<Filters>(DEFAULT_FILTERS);
  const { state: f, setState: setFilters, resetState: resetFilters } = filters;

  const search = useDebounce(f.search.trim(), 400);

  const params: CouponListParams = {
    page: table.page + 1,
    limit: table.rowsPerPage,
    search: search || undefined,
    sort_by: table.orderBy,
    order: table.order,
    is_active: f.status === ALL ? undefined : f.status === 'active',
    discount_type: f.type === ALL ? undefined : (f.type as DiscountType),
    ...dateRangeParams(f),
  };

  const { data, loading, error, reload } = useApiQuery(JSON.stringify(params), () =>
    couponService.list(params)
  );

  const rows = data?.data ?? [];
  const total = data?.pagination.total ?? 0;

  const update = (value: Partial<Filters>) => {
    table.onResetPage();
    setFilters(value);
  };

  const activeFilters: ActiveFilter[] = [
    ...(f.status !== ALL
      ? [{ label: 'Status:', value: f.status, onRemove: () => update({ status: ALL }) }]
      : []),
    ...(f.type !== ALL
      ? [{ label: 'Type:', value: f.type, onRemove: () => update({ type: ALL }) }]
      : []),
    ...dateRangeChip(f, () => update({ startDate: null, endDate: null })),
    ...(f.search
      ? [{ label: 'Keyword:', value: f.search, onRemove: () => update({ search: '' }) }]
      : []),
  ];

  const handleDelete = async (row: ApiCoupon) => {
    try {
      const res = await couponService.remove(row._id);
      toast.success(res.message);
      reload();
    } catch (err) {
      toastError(err);
    }
  };

  const handleDeleteSelected = async (ids: string[]) => {
    await runBulk(ids, couponService.remove);
    reload();
  };

  return (
    <DashboardContent>
      <ListHeader heading="Coupons" createLabel="New coupon" onCreate={dialog.onCreate} />

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Card>
        <ListToolbar
          search={f.search}
          onSearch={(value) => update({ search: value })}
          placeholder="Search coupon code..."
        >
          <FiltersDrawer
            open={drawer.value}
            onOpen={drawer.onTrue}
            onClose={drawer.onFalse}
            canReset={f.status !== ALL || f.type !== ALL || !!(f.startDate || f.endDate)}
            onReset={() => update({ status: ALL, type: ALL, startDate: null, endDate: null })}
          >
            <OptionFilter
              label="Status"
              value={f.status}
              options={STATUS_FILTER_OPTIONS}
              onChange={(status) => update({ status })}
            />
            <OptionFilter
              label="Discount type"
              value={f.type}
              options={TYPE_OPTIONS}
              onChange={(type) => update({ type })}
            />
            <DateRangeFilter startDate={f.startDate} endDate={f.endDate} onChange={update} />
          </FiltersDrawer>
        </ListToolbar>

        <ActiveFilters
          filters={activeFilters}
          totalResults={total}
          onReset={() => {
            table.onResetPage();
            resetFilters();
          }}
        />

        <CrudTable
          table={table}
          columns={COLUMNS}
          rows={rows}
          total={total}
          loading={loading}
          getRowId={(row) => row._id}
          getRowLabel={(row) => row.code}
          onEdit={dialog.onEdit}
          onDelete={handleDelete}
          onDeleteSelected={handleDeleteSelected}
          deleteHint="Coupons that have already been used are deactivated instead of deleted."
          minWidth={1000}
        />
      </Card>

      <CouponFormDialog
        open={dialog.open}
        onClose={dialog.onClose}
        current={dialog.current}
        onSaved={reload}
      />
    </DashboardContent>
  );
}
