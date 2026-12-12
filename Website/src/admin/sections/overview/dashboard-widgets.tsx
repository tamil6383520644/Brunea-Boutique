import type { CardProps } from '@mui/material/Card';
import type { DashboardData } from 'src/admin/services/dashboard-service';
import type { IconifyName } from 'src/admin/components/iconify/register-icons';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import LinearProgress from '@mui/material/LinearProgress';
import { useTheme, alpha as hexAlpha } from '@mui/material/styles';

import { RouterLink } from 'src/admin/routes/components';

import { fToNow } from 'src/admin/utils/format-time';
import { fNumber, fCurrency, fShortCurrency } from 'src/admin/utils/format-number';

import { mediaUrl } from 'src/admin/lib/media-url';
import { ORDER_STATUS_COLOR } from 'src/admin/services/order-service';

import { Label } from 'src/admin/components/label';
import { Iconify } from 'src/admin/components/iconify';
import { Chart, useChart } from 'src/admin/components/chart';

// ----------------------------------------------------------------------

type SalesChartProps = CardProps & {
  title: string;
  subheader?: string;
  categories: string[];
  revenue: number[];
  orders: number[];
};

/** Sales (bars, ₹, left axis) and orders (line, right axis) over time. */
export function SalesChart({
  title,
  subheader,
  categories,
  revenue,
  orders,
  sx,
  ...other
}: SalesChartProps) {
  const theme = useTheme();

  const chartOptions = useChart({
    colors: [theme.palette.primary.main, theme.palette.warning.main],
    stroke: { width: [0, 2.5], curve: 'straight' },
    fill: { opacity: [0.85, 1] },
    plotOptions: { bar: { columnWidth: categories.length > 14 ? '70%' : '40%', borderRadius: 2 } },
    markers: { size: categories.length > 14 ? 0 : 4 },
    xaxis: {
      categories,
      labels: {
        rotate: 0,
        hideOverlappingLabels: true,
        formatter: (value: string) => {
          const step = Math.ceil(categories.length / 10);
          const i = categories.indexOf(value);
          return i % step === 0 || i === categories.length - 1 ? value : '';
        },
      },
      tooltip: { enabled: false },
    },
    yaxis: [
      { title: { text: 'Sales' }, labels: { formatter: (v: number) => fShortCurrency(v) } },
      {
        opposite: true,
        min: 0,
        forceNiceScale: true,
        title: { text: 'Orders' },
        labels: { formatter: (v: number) => fNumber(Math.round(v)) },
      },
    ],
    legend: { show: true },
    tooltip: {
      shared: true,
      // The axis formatter blanks most labels; the tooltip always shows the full date.
      x: {
        formatter: (_: number, opts?: { dataPointIndex: number }) =>
          categories[opts?.dataPointIndex ?? 0] ?? '',
      },
      y: [
        { formatter: (v: number) => fCurrency(v) || '₹0' },
        { formatter: (v: number) => `${v} orders` },
      ],
    },
  });

  return (
    <Card sx={sx} {...other}>
      <CardHeader title={title} subheader={subheader} />
      <Chart
        type="line"
        series={[
          { name: 'Sales', type: 'column', data: revenue },
          { name: 'Orders', type: 'line', data: orders },
        ]}
        options={chartOptions}
        slotProps={{ loading: { p: 2.5 } }}
        sx={{ pl: 1, py: 2.5, pr: 2.5, height: 364 }}
      />
    </Card>
  );
}

// ----------------------------------------------------------------------

type AttentionItem = {
  label: string;
  count: number;
  href: string;
  icon: IconifyName;
  color: 'warning' | 'info' | 'error' | 'secondary';
};

/** Things staff should act on, each linking to the filtered list. */
export function AttentionCards({ attention }: { attention: DashboardData['attention'] }) {
  const items: AttentionItem[] = [
    {
      label: 'Payments to verify',
      count: attention.pending_payments,
      href: '/orders?status=placed',
      icon: 'solar:bill-list-bold',
      color: 'warning',
    },
    {
      label: 'Orders to ship',
      count: attention.orders_to_ship,
      href: '/orders?status=confirmed',
      icon: 'carbon:delivery',
      color: 'info',
    },
    {
      label: 'Reviews to moderate',
      count: attention.pending_reviews,
      href: '/reviews?status=pending',
      icon: 'solar:chat-round-dots-bold',
      color: 'secondary',
    },
    {
      label: 'Sizes low on stock',
      count: attention.low_stock,
      href: '/products',
      icon: 'solar:danger-triangle-bold',
      color: 'error',
    },
  ];

  return (
    <Box
      sx={{
        gap: 3,
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
      }}
    >
      {items.map((item) => (
        <Card
          key={item.label}
          component={RouterLink}
          href={item.href}
          sx={(theme) => ({
            p: 2.5,
            gap: 2,
            display: 'flex',
            alignItems: 'center',
            textDecoration: 'none',
            color: 'inherit',
            transition: theme.transitions.create('box-shadow'),
            '&:hover': { boxShadow: theme.vars.customShadows.z8 },
          })}
        >
          <Avatar
            variant="rounded"
            sx={(theme) => ({
              width: 48,
              height: 48,
              color: theme.vars.palette[item.color].main,
              bgcolor: hexAlpha(theme.palette[item.color].main, 0.12),
            })}
          >
            <Iconify icon={item.icon} width={26} />
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h5" sx={{ ...(!item.count && { color: 'text.disabled' }) }}>
              {item.count}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }} noWrap>
              {item.label}
            </Typography>
          </Box>
        </Card>
      ))}
    </Box>
  );
}

// ----------------------------------------------------------------------

function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <Typography variant="body2" sx={{ p: 3, color: 'text.secondary', textAlign: 'center' }}>
      {children}
    </Typography>
  );
}

/** Best sellers by sales, with a bar relative to the top product. */
export function TopProducts({
  title,
  subheader,
  list,
  sx,
  ...other
}: CardProps & { title: string; subheader?: string; list: DashboardData['top_products'] }) {
  const max = Math.max(...list.map((p) => p.revenue), 1);

  return (
    <Card sx={sx} {...other}>
      <CardHeader title={title} subheader={subheader} />
      {list.length ? (
        <Stack spacing={2.5} sx={{ p: 3 }}>
          {list.map((p, i) => (
            <Box key={p.item_id}>
              <Box sx={{ mb: 1, gap: 2, display: 'flex', alignItems: 'baseline' }}>
                <Typography variant="subtitle2" sx={{ color: 'text.disabled', width: 16 }}>
                  {i + 1}
                </Typography>
                <Typography variant="subtitle2" noWrap sx={{ flexGrow: 1 }}>
                  {p.title_name}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', flexShrink: 0 }}>
                  {p.qty} sold
                </Typography>
                <Typography
                  variant="subtitle2"
                  sx={{ flexShrink: 0, minWidth: 80, textAlign: 'right' }}
                >
                  {fCurrency(p.revenue)}
                </Typography>
              </Box>
              <LinearProgress
                variant="determinate"
                value={(p.revenue / max) * 100}
                sx={{ ml: 4, height: 6, borderRadius: 1 }}
              />
            </Box>
          ))}
        </Stack>
      ) : (
        <EmptyNote>No sales in this period.</EmptyNote>
      )}
    </Card>
  );
}

// ----------------------------------------------------------------------

export function RecentOrders({
  title,
  list,
  sx,
  ...other
}: CardProps & { title: string; list: DashboardData['recent_orders'] }) {
  return (
    <Card sx={sx} {...other}>
      <CardHeader
        title={title}
        action={
          <Button
            size="small"
            color="inherit"
            component={RouterLink}
            href="/orders"
            endIcon={<Iconify icon="eva:arrow-ios-forward-fill" width={18} />}
          >
            View all
          </Button>
        }
      />
      {list.length ? (
        <Box sx={{ p: 1.5, pt: 2 }}>
          {list.map((o, i) => (
            <Box key={o._id}>
              {i > 0 && <Divider sx={{ borderStyle: 'dashed' }} />}
              <Box sx={{ px: 1.5, py: 1.5, gap: 2, display: 'flex', alignItems: 'center' }}>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Link component={RouterLink} href={`/orders/${o._id}`} variant="subtitle2" noWrap>
                    {o.order_number}
                  </Link>
                  <Typography
                    variant="caption"
                    component="div"
                    sx={{ color: 'text.secondary' }}
                    noWrap
                  >
                    {o.customer_name ?? 'Deleted customer'} · {o.items} item
                    {o.items === 1 ? '' : 's'} · {fToNow(o.createdAt)}
                  </Typography>
                </Box>
                <Typography variant="subtitle2" sx={{ flexShrink: 0 }}>
                  {fCurrency(o.grand_total)}
                </Typography>
                <Label
                  color={ORDER_STATUS_COLOR[o.order_status]}
                  sx={{ textTransform: 'capitalize', flexShrink: 0, width: 88 }}
                >
                  {o.order_status}
                </Label>
              </Box>
            </Box>
          ))}
        </Box>
      ) : (
        <EmptyNote>No orders yet.</EmptyNote>
      )}
    </Card>
  );
}

// ----------------------------------------------------------------------

export function LowStock({
  title,
  data,
  sx,
  ...other
}: CardProps & { title: string; data: DashboardData['low_stock'] }) {
  return (
    <Card sx={sx} {...other}>
      <CardHeader title={title} subheader={`Sizes with ${data.threshold} or fewer pieces left`} />
      {data.items.length ? (
        <Stack spacing={2} sx={{ p: 3 }}>
          {data.items.map((s) => (
            <Box
              key={`${s.item_id}-${s.color}-${s.size}`}
              sx={{ gap: 1.5, display: 'flex', alignItems: 'center' }}
            >
              <Avatar variant="rounded" src={mediaUrl(s.image)} sx={{ width: 40, height: 40 }}>
                <Iconify icon="solar:gallery-wide-bold" width={18} />
              </Avatar>
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Typography variant="subtitle2" noWrap>
                  {s.title_name}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                  {s.color} · {s.size}
                </Typography>
              </Box>
              <Label color={s.stock === 0 ? 'error' : 'warning'}>
                {s.stock === 0 ? 'Sold out' : `${s.stock} left`}
              </Label>
            </Box>
          ))}
          {data.total > data.items.length && (
            <Typography variant="caption" sx={{ color: 'text.secondary' }}>
              +{data.total - data.items.length} more
            </Typography>
          )}
        </Stack>
      ) : (
        <EmptyNote>All sizes are well stocked.</EmptyNote>
      )}
    </Card>
  );
}
