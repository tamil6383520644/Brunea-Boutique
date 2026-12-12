import type { CrudColumn, ListFilters, ActiveFilter } from 'src/admin/sections/common';
import type { ApiOrder, OrderStatus, PaymentStatus } from 'src/admin/services/order-service';

import { useBoolean } from 'minimal-shared/hooks';

import Tab from '@mui/material/Tab';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Tabs from '@mui/material/Tabs';
import Alert from '@mui/material/Alert';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import AvatarGroup from '@mui/material/AvatarGroup';
import Avatar, { avatarClasses } from '@mui/material/Avatar';

import { useRouter } from 'src/admin/routes/hooks';

import { useApiQuery } from 'src/admin/hooks/use-api-query';

import { fCurrency } from 'src/admin/utils/format-number';
import { fDate, fTime } from 'src/admin/utils/format-time';

import { mediaUrl } from 'src/admin/lib/media-url';
import {
  orderService,
  orderCustomer,
  ORDER_STATUSES,
  PAYMENT_MODE_LABEL,
  ORDER_STATUS_COLOR,
  PAYMENT_STATUS_COLOR,
} from 'src/admin/services/order-service';

import { Label } from 'src/admin/components/label';
import { FiltersDrawer } from 'src/admin/components/filters-drawer';

import {
  ALL,
  OrderLink,
  CrudTable,
  ActionIcon,
  ListToolbar,
  CustomerCell,
  dateRangeChip,
  ActiveFilters,
  useServerList,
  DateRangeFilter,
} from 'src/admin/sections/common';

// ----------------------------------------------------------------------

type Filters = ListFilters & { status: string };

const DEFAULTS: Filters = { search: '', status: ALL, startDate: null, endDate: null };

type Props = {
  /** Only this customer's orders (customer page); hides the customer column. */
  customerId?: string;
  /** Status tab to open on (e.g. from a dashboard link). */
  initialStatus?: string;
};

export function OrderList({ customerId, initialStatus }: Props) {
  const router = useRouter();
  const drawer = useBoolean();

  const list = useServerList<ApiOrder, Filters>({
    defaults: {
      ...DEFAULTS,
      status: (ORDER_STATUSES as readonly string[]).includes(initialStatus ?? '')
        ? initialStatus!
        : ALL,
    },
    fetch: orderService.list,
    toParams: (f) => ({
      status: f.status === ALL ? undefined : f.status,
      customer_id: customerId,
    }),
  });
  const { table, filters: f, update, reset } = list;

  // Tab counts use the same search/date/customer filters, but not the status tab itself.
  const statsParams = {
    search: list.params.search,
    customer_id: customerId,
    created_from: list.params.created_from,
    created_to: list.params.created_to,
  };
  const stats = useApiQuery(`order-stats:${JSON.stringify(statsParams)}`, () =>
    orderService.stats(statsParams)
  );

  const columns: CrudColumn<ApiOrder>[] = [
    {
      id: 'order_number',
      label: 'Order',
      width: 190,
      render: (row) => <OrderLink order={row} />,
    },
    ...(customerId
      ? []
      : [
          {
            id: 'customer',
            label: 'Customer',
            sortable: false,
            render: (row: ApiOrder) => <CustomerCell customer={orderCustomer(row)} />,
          },
        ]),
    {
      id: 'createdAt',
      label: 'Date',
      width: 140,
      render: (row) => (
        <Box>
          <Typography variant="body2">{fDate(row.createdAt)}</Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {fTime(row.createdAt)}
          </Typography>
        </Box>
      ),
    },
    {
      id: 'items',
      label: 'Items',
      width: 150,
      sortable: false,
      render: (row) => (
        <Box sx={{ gap: 1, display: 'flex', alignItems: 'center' }}>
          <AvatarGroup
            max={3}
            sx={{ [`& .${avatarClasses.root}`]: { width: 32, height: 32, fontSize: 12 } }}
          >
            {row.items.map((line) => (
              <Tooltip key={line._id} title={line.title_name}>
                <Avatar variant="rounded" src={mediaUrl(line.image)} alt={line.title_name}>
                  {line.title_name.charAt(0)}
                </Avatar>
              </Tooltip>
            ))}
          </AvatarGroup>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            × {row.items.reduce((n, line) => n + line.qty, 0)}
          </Typography>
        </Box>
      ),
    },
    {
      id: 'grand_total',
      label: 'Total',
      width: 120,
      render: (row) => <Typography variant="subtitle2">{fCurrency(row.grand_total)}</Typography>,
    },
    {
      id: 'payment',
      label: 'Payment',
      width: 130,
      sortable: false,
      render: (row) => {
        const payment = typeof row.payment_id === 'object' ? row.payment_id : null;
        if (!payment) return '—';
        return (
          <Box>
            <Label
              color={PAYMENT_STATUS_COLOR[payment.status as PaymentStatus]}
              sx={{ textTransform: 'capitalize' }}
            >
              {payment.status}
            </Label>
            <Typography variant="caption" component="div" sx={{ color: 'text.secondary', mt: 0.5 }}>
              {PAYMENT_MODE_LABEL[payment.mode_of_payment]}
            </Typography>
          </Box>
        );
      },
    },
    {
      id: 'order_status',
      label: 'Status',
      width: 120,
      render: (row) => (
        <Label color={ORDER_STATUS_COLOR[row.order_status]} sx={{ textTransform: 'capitalize' }}>
          {row.order_status}
        </Label>
      ),
    },
  ];

  const activeFilters: ActiveFilter[] = [
    ...dateRangeChip(f, () => update({ startDate: null, endDate: null }), 'Date:'),
    ...(f.search
      ? [{ label: 'Keyword:', value: f.search, onRemove: () => update({ search: '' }) }]
      : []),
  ];

  const tabs: { value: string; label: string }[] = [
    { value: ALL, label: 'All' },
    ...ORDER_STATUSES.map((s) => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) })),
  ];

  return (
    <>
      {list.error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {list.error}
        </Alert>
      )}

      <Card>
        <Tabs
          value={f.status}
          onChange={(_, value) => update({ status: value })}
          variant="scrollable"
          sx={(theme) => ({
            px: 2.5,
            boxShadow: `inset 0 -2px 0 0 ${theme.vars.palette.divider}`,
          })}
        >
          {tabs.map((tab) => (
            <Tab
              key={tab.value}
              value={tab.value}
              label={tab.label}
              iconPosition="end"
              icon={
                <Label
                  variant={tab.value === f.status ? 'filled' : 'soft'}
                  color={
                    tab.value === ALL ? 'default' : ORDER_STATUS_COLOR[tab.value as OrderStatus]
                  }
                >
                  {stats.data?.[tab.value as keyof typeof stats.data] ?? 0}
                </Label>
              }
            />
          ))}
        </Tabs>

        <ListToolbar
          search={f.search}
          onSearch={(search) => update({ search })}
          placeholder={customerId ? 'Search order number...' : 'Search order number or customer...'}
        >
          <FiltersDrawer
            open={drawer.value}
            onOpen={drawer.onTrue}
            onClose={drawer.onFalse}
            canReset={!!(f.startDate || f.endDate)}
            onReset={() => update({ startDate: null, endDate: null })}
          >
            <DateRangeFilter
              label="Order date"
              startDate={f.startDate}
              endDate={f.endDate}
              onChange={update}
            />
          </FiltersDrawer>
        </ListToolbar>

        <ActiveFilters filters={activeFilters} totalResults={list.total} onReset={reset} />

        <CrudTable
          table={table}
          columns={columns}
          rows={list.rows}
          total={list.total}
          loading={list.loading}
          getRowId={(row) => row._id}
          getRowLabel={(row) => row.order_number}
          rowActions={(row) => (
            <ActionIcon
              title="View order"
              icon="solar:eye-bold"
              onClick={() => router.push(`/orders/${row._id}`)}
            />
          )}
          minWidth={customerId ? 800 : 1000}
        />
      </Card>
    </>
  );
}
