import type { DashboardRange } from 'src/admin/services/dashboard-service';

import dayjs from 'dayjs';
import { useState } from 'react';

import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import ToggleButton from '@mui/material/ToggleButton';
import LinearProgress from '@mui/material/LinearProgress';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

import { useApiQuery } from 'src/admin/hooks/use-api-query';

import { fNumber, fCurrency, fShortCurrency } from 'src/admin/utils/format-number';

import { useAuth } from 'src/admin/auth';
import { DashboardContent } from 'src/admin/layouts/dashboard';
import { PAYMENT_MODE_LABEL, ORDER_STATUS_COLOR } from 'src/admin/services/order-service';
import { dashboardService, DASHBOARD_RANGES } from 'src/admin/services/dashboard-service';

import { Iconify } from 'src/admin/components/iconify';

import { AnalyticsCurrentVisits } from '../analytics-current-visits';
import { AnalyticsWidgetSummary } from '../analytics-widget-summary';
import { AnalyticsConversionRates } from '../analytics-conversion-rates';
import {
  LowStock,
  SalesChart,
  TopProducts,
  RecentOrders,
  AttentionCards,
} from '../dashboard-widgets';

// ----------------------------------------------------------------------

export function OverviewAnalyticsView() {
  const theme = useTheme();
  const { user } = useAuth();

  // Donut colours match the order status labels used across the app.
  const statusColor = (status: keyof typeof ORDER_STATUS_COLOR) => {
    const color = ORDER_STATUS_COLOR[status];
    return color === 'default' ? theme.palette.grey[500] : theme.palette[color].main;
  };
  const [range, setRange] = useState<DashboardRange>('30d');

  const { data, loading, error, reload } = useApiQuery(`dashboard:${range}`, () =>
    dashboardService.get(range)
  );

  const rangeInfo = DASHBOARD_RANGES.find((r) => r.value === range)!;
  const vsCaption = `vs ${rangeInfo.previous}`;

  const labels =
    data?.range.labels.map((key) =>
      data.range.bucket === 'day'
        ? dayjs(key).format('DD MMM')
        : dayjs(`${key}-01`).format('MMM YY')
    ) ?? [];

  const hello =
    new Date().getHours() < 12
      ? 'Good morning'
      : new Date().getHours() < 17
        ? 'Good afternoon'
        : 'Good evening';

  return (
    <DashboardContent>
      <Box
        sx={{
          mb: { xs: 3, md: 5 },
          gap: 2,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Box>
          <Typography variant="h4">
            {hello}, {user?.name?.split(' ')[0] ?? 'there'} 👋
          </Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5 }}>
            Here&apos;s how the shop is doing over the last {rangeInfo.label}.
          </Typography>
        </Box>

        <Box sx={{ gap: 1, display: 'flex', alignItems: 'center' }}>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={range}
            onChange={(_, value: DashboardRange | null) => value && setRange(value)}
          >
            {DASHBOARD_RANGES.map((r) => (
              <ToggleButton key={r.value} value={r.value} sx={{ px: 1.5 }}>
                {r.label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <Button
            color="inherit"
            onClick={reload}
            sx={{ minWidth: 40, px: 1 }}
            aria-label="Refresh"
          >
            <Iconify icon="solar:restart-bold" />
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {loading && <LinearProgress sx={{ mb: 3 }} />}

      {data && (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <AnalyticsWidgetSummary
              title="Sales"
              percent={data.kpis.revenue.change}
              percentCaption={vsCaption}
              total={data.kpis.revenue.value}
              formatValue={fShortCurrency}
              icon={<img alt="Sales" src="/assets/icons/glass/ic-glass-bag.svg" />}
              chart={{
                categories: labels,
                series: data.kpis.revenue.series,
                options: { tooltip: { y: { formatter: (v: number) => fCurrency(v) || '₹0' } } },
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <AnalyticsWidgetSummary
              title="Orders"
              percent={data.kpis.orders.change}
              percentCaption={vsCaption}
              total={data.kpis.orders.value}
              formatValue={fNumber}
              color="warning"
              icon={<img alt="Orders" src="/assets/icons/glass/ic-glass-buy.svg" />}
              chart={{ categories: labels, series: data.kpis.orders.series }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <AnalyticsWidgetSummary
              title="New customers"
              percent={data.kpis.customers.change}
              percentCaption={vsCaption}
              total={data.kpis.customers.value}
              formatValue={fNumber}
              color="secondary"
              icon={<img alt="New customers" src="/assets/icons/glass/ic-glass-users.svg" />}
              chart={{ categories: labels, series: data.kpis.customers.series }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <AnalyticsWidgetSummary
              title="Avg. order value"
              percent={data.kpis.avg_order_value.change}
              percentCaption={vsCaption}
              total={data.kpis.avg_order_value.value}
              formatValue={fShortCurrency}
              color="info"
              icon={<Iconify icon="solar:bill-list-bold-duotone" width={48} />}
              chart={{
                categories: labels,
                series: data.kpis.avg_order_value.series,
                options: { tooltip: { y: { formatter: (v: number) => fCurrency(v) || '₹0' } } },
              }}
            />
          </Grid>

          <Grid size={12}>
            <AttentionCards attention={data.attention} />
          </Grid>

          <Grid size={{ xs: 12, lg: 8 }}>
            <SalesChart
              title="Sales & orders"
              subheader={`${fCurrency(data.kpis.revenue.value) || '₹0'} from ${data.kpis.orders.value} orders · cancelled and returned orders excluded`}
              categories={labels}
              revenue={data.kpis.revenue.series}
              orders={data.kpis.orders.series}
            />
          </Grid>

          <Grid size={{ xs: 12, md: 6, lg: 4 }}>
            <AnalyticsCurrentVisits
              title="Orders by status"
              subheader={`Placed in the last ${rangeInfo.label}`}
              chart={{
                colors: Object.entries(data.orders_by_status)
                  .filter(([, n]) => n > 0)
                  .map(([s]) => statusColor(s as keyof typeof ORDER_STATUS_COLOR)),
                series: Object.entries(data.orders_by_status)
                  .filter(([, n]) => n > 0)
                  .map(([s, n]) => ({ label: s.charAt(0).toUpperCase() + s.slice(1), value: n })),
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, md: 6, lg: 4 }}>
            <TopProducts
              title="Top products"
              subheader={`By sales, last ${rangeInfo.label}`}
              list={data.top_products}
            />
          </Grid>

          <Grid size={{ xs: 12, md: 6, lg: 4 }}>
            <AnalyticsConversionRates
              title="Sales by category"
              subheader={`Last ${rangeInfo.label}`}
              chart={{
                categories: data.category_sales.map((c) => c.category),
                series: [{ name: 'Sales', data: data.category_sales.map((c) => c.revenue) }],
                options: {
                  tooltip: { y: { formatter: (v: number) => fCurrency(v) || '₹0' } },
                  // Options replace the component's xaxis, so the categories must be repeated here.
                  xaxis: {
                    categories: data.category_sales.map((c) => c.category),
                    labels: { formatter: (v: string) => fShortCurrency(Number(v)) },
                  },
                  // Exact amounts are in the tooltip; in-bar labels get clipped on short bars.
                  dataLabels: { enabled: false },
                  legend: { show: false },
                },
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, md: 6, lg: 4 }}>
            <AnalyticsCurrentVisits
              title="Payment methods"
              subheader="Share of order value (paid + pending)"
              chart={{
                series: data.payment_modes.map((p) => ({
                  label: PAYMENT_MODE_LABEL[p.mode] ?? `Mode ${p.mode}`,
                  value: p.amount,
                })),
                options: { tooltip: { y: { formatter: (v: number) => fCurrency(v) || '₹0' } } },
              }}
            />
          </Grid>

          <Grid size={{ xs: 12, lg: 8 }}>
            <RecentOrders title="Recent orders" list={data.recent_orders} />
          </Grid>

          <Grid size={{ xs: 12, md: 6, lg: 4 }}>
            <LowStock title="Low stock" data={data.low_stock} />
          </Grid>
        </Grid>
      )}
    </DashboardContent>
  );
}
