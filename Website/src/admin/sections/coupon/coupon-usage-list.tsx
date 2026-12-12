import type { ApiCouponUsage } from 'src/admin/services/shopper-service';
import type { CrudColumn, ListFilters, ActiveFilter } from 'src/admin/sections/common';

import { useBoolean } from 'minimal-shared/hooks';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Alert from '@mui/material/Alert';
import Typography from '@mui/material/Typography';

import { useApiQuery } from 'src/admin/hooks/use-api-query';

import { fCurrency } from 'src/admin/utils/format-number';
import { fDate, fTime } from 'src/admin/utils/format-time';

import { couponService } from 'src/admin/services/coupon-service';
import { shopperService } from 'src/admin/services/shopper-service';

import { FiltersDrawer } from 'src/admin/components/filters-drawer';

import {
  ALL,
  OrderLink,
  CrudTable,
  CustomerCell,
  SelectFilter,
  dateRangeChip,
  ActiveFilters,
  useServerList,
  DateRangeFilter,
} from 'src/admin/sections/common';

// ----------------------------------------------------------------------

type Filters = ListFilters & { coupon: string };

const DEFAULTS: Filters = { search: '', coupon: ALL, startDate: null, endDate: null };

type Props = { customerId?: string };

/** Which customer used which coupon on which order (created automatically at checkout). */
export function CouponUsageList({ customerId }: Props) {
  const drawer = useBoolean();

  const coupons = useApiQuery('coupon-usage:coupons', () =>
    couponService.list({ limit: 100, sort_by: 'code', order: 'asc' })
  );
  const couponOptions = [
    { value: ALL, label: 'All coupons' },
    ...(coupons.data?.data ?? []).map((c) => ({ value: c._id, label: c.code })),
  ];

  const list = useServerList<ApiCouponUsage, Filters>({
    defaults: DEFAULTS,
    fetch: shopperService.couponUsage,
    toParams: (f) => ({
      coupon_id: f.coupon === ALL ? undefined : f.coupon,
      customer_id: customerId,
    }),
    defaultOrderBy: 'used_at',
  });
  const { table, filters: f, update, reset } = list;

  const columns: CrudColumn<ApiCouponUsage>[] = [
    {
      id: 'coupon',
      label: 'Coupon',
      width: 160,
      sortable: false,
      render: (row) => (
        <Box>
          <Typography variant="subtitle2">{row.coupon_id?.code ?? 'Deleted coupon'}</Typography>
          {row.coupon_id && (
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              {row.coupon_id.discount_type === 'percentage'
                ? `${row.coupon_id.discount_value}% off`
                : `${fCurrency(row.coupon_id.discount_value)} off`}
            </Typography>
          )}
        </Box>
      ),
    },
    ...(customerId
      ? []
      : [
          {
            id: 'customer',
            label: 'Customer',
            sortable: false,
            render: (row: ApiCouponUsage) => <CustomerCell customer={row.customer_id} />,
          },
        ]),
    {
      id: 'order',
      label: 'Order',
      width: 190,
      sortable: false,
      render: (row) => <OrderLink order={row.order_id} />,
    },
    {
      id: 'discount_applied',
      label: 'Discount given',
      width: 140,
      render: (row) => (
        <Typography variant="subtitle2">{fCurrency(row.discount_applied)}</Typography>
      ),
    },
    {
      id: 'order_total',
      label: 'Order total',
      width: 130,
      sortable: false,
      render: (row) => (row.order_id ? fCurrency(row.order_id.grand_total) : '—'),
    },
    {
      id: 'used_at',
      label: 'Used',
      width: 140,
      render: (row) => (
        <Box>
          <Typography variant="body2">{fDate(row.used_at)}</Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {fTime(row.used_at)}
          </Typography>
        </Box>
      ),
    },
  ];

  const activeFilters: ActiveFilter[] = [
    ...(f.coupon !== ALL
      ? [
          {
            label: 'Coupon:',
            value: couponOptions.find((o) => o.value === f.coupon)?.label ?? f.coupon,
            onRemove: () => update({ coupon: ALL }),
          },
        ]
      : []),
    ...dateRangeChip(f, () => update({ startDate: null, endDate: null }), 'Used:'),
  ];

  return (
    <>
      {list.error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {list.error}
        </Alert>
      )}

      <Card>
        <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
          <FiltersDrawer
            open={drawer.value}
            onOpen={drawer.onTrue}
            onClose={drawer.onFalse}
            canReset={f.coupon !== ALL || !!(f.startDate || f.endDate)}
            onReset={() => update({ coupon: ALL, startDate: null, endDate: null })}
          >
            <SelectFilter
              label="Coupon"
              value={f.coupon}
              options={couponOptions}
              onChange={(coupon) => update({ coupon })}
            />
            <DateRangeFilter
              label="Used between"
              startDate={f.startDate}
              endDate={f.endDate}
              onChange={update}
            />
          </FiltersDrawer>
        </Box>

        <ActiveFilters filters={activeFilters} totalResults={list.total} onReset={reset} />

        <CrudTable
          table={table}
          columns={columns}
          rows={list.rows}
          total={list.total}
          loading={list.loading}
          getRowId={(row) => row._id}
          getRowLabel={(row) => row.coupon_id?.code ?? ''}
          minWidth={customerId ? 700 : 950}
        />
      </Card>
    </>
  );
}
