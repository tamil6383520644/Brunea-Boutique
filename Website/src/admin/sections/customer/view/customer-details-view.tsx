import type { ApiCustomerDetail } from 'src/admin/services/customer-service';

import { useState } from 'react';
import { useParams } from 'react-router';

import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Tabs from '@mui/material/Tabs';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';

import { RouterLink } from 'src/admin/routes/components';

import { useApiQuery } from 'src/admin/hooks/use-api-query';

import { fDate } from 'src/admin/utils/format-time';
import { fCurrency } from 'src/admin/utils/format-number';

import { DashboardContent } from 'src/admin/layouts/dashboard';
import { customerService } from 'src/admin/services/customer-service';

import { Label } from 'src/admin/components/label';
import { Iconify } from 'src/admin/components/iconify';
import { CustomBreadcrumbs } from 'src/admin/components/custom-breadcrumbs';

import { OrderList } from 'src/admin/sections/order/order-list';
import { ReviewList } from 'src/admin/sections/review/review-list';
import { CouponUsageList } from 'src/admin/sections/coupon/coupon-usage-list';

import { BlockDialog } from '../customer-list';
import { CartList, AddressList, WishlistList } from '../shopper-lists';

// ----------------------------------------------------------------------

const TABS = [
  { value: 'orders', label: 'Orders', icon: 'solar:bill-list-bold' },
  { value: 'addresses', label: 'Addresses', icon: 'solar:home-2-outline' },
  { value: 'wishlist', label: 'Wishlist', icon: 'solar:heart-bold' },
  { value: 'cart', label: 'Cart', icon: 'solar:cart-3-bold' },
  { value: 'coupons', label: 'Coupons used', icon: 'solar:tag-horizontal-bold-duotone' },
  { value: 'reviews', label: 'Reviews', icon: 'solar:chat-round-dots-bold' },
] as const;

type TabValue = (typeof TABS)[number]['value'];

export function CustomerDetailsView() {
  const { id = '' } = useParams();
  const customer = useApiQuery(`customer:${id}`, () => customerService.get(id));

  if (customer.error) {
    return (
      <DashboardContent>
        <Alert severity="error" sx={{ mb: 3 }}>
          {customer.error}
        </Alert>
        <Button
          component={RouterLink}
          href="/customers"
          startIcon={<Iconify icon="eva:arrow-ios-back-fill" />}
        >
          Back to customers
        </Button>
      </DashboardContent>
    );
  }

  if (!customer.data) {
    return (
      <DashboardContent sx={{ alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </DashboardContent>
    );
  }

  return <CustomerDetails customer={customer.data} onChanged={customer.reload} />;
}

// ----------------------------------------------------------------------

function CustomerDetails({
  customer,
  onChanged,
}: {
  customer: ApiCustomerDetail;
  onChanged: () => void;
}) {
  const [tab, setTab] = useState<TabValue>('orders');
  const [blockOpen, setBlockOpen] = useState(false);

  const stats = [
    { label: 'Orders', value: String(customer.orders_count) },
    { label: 'Total spent', value: fCurrency(customer.total_spent) || '₹0' },
    { label: 'Last order', value: customer.last_order_at ? fDate(customer.last_order_at) : '—' },
    { label: 'Customer since', value: fDate(customer.createdAt) },
  ];

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={customer.customer_name}
        links={[
          { name: 'Dashboard', href: '/' },
          { name: 'Customers', href: '/customers' },
          { name: customer.customer_name },
        ]}
        action={
          <Button
            variant="outlined"
            color={customer.status ? 'error' : 'success'}
            startIcon={
              <Iconify
                icon={customer.status ? 'solar:forbidden-circle-bold' : 'solar:shield-check-bold'}
              />
            }
            onClick={() => setBlockOpen(true)}
          >
            {customer.status ? 'Block customer' : 'Unblock customer'}
          </Button>
        }
        sx={{ mb: { xs: 3, md: 5 } }}
      />

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ p: 3, height: 1 }}>
            <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
              <Avatar sx={{ width: 56, height: 56, fontSize: 24 }}>
                {customer.customer_name.charAt(0).toUpperCase()}
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle1" noWrap>
                  {customer.customer_name}
                </Typography>
                <Stack direction="row" spacing={0.75} sx={{ mt: 0.5 }}>
                  <Label color={customer.status ? 'success' : 'error'}>
                    {customer.status ? 'Active' : 'Blocked'}
                  </Label>
                  <Label color={customer.is_verified ? 'info' : 'default'}>
                    {customer.is_verified ? 'Verified' : 'Not verified'}
                  </Label>
                </Stack>
              </Box>
            </Stack>
            <Stack spacing={1} sx={{ color: 'text.secondary' }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Iconify icon="solar:letter-bold" width={18} />
                <Typography variant="body2">{customer.customer_email}</Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <Iconify icon="solar:phone-bold" width={18} />
                <Typography variant="body2">{customer.customer_number}</Typography>
              </Stack>
            </Stack>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 8 }}>
          <Box
            sx={{
              gap: 3,
              height: 1,
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' },
            }}
          >
            {stats.map((s) => (
              <Card
                key={s.label}
                sx={{ p: 3, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}
              >
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  {s.label}
                </Typography>
                <Typography variant="h6" sx={{ mt: 0.5, whiteSpace: 'nowrap' }}>
                  {s.value}
                </Typography>
              </Card>
            ))}
          </Box>
        </Grid>
      </Grid>

      <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" sx={{ mb: 3 }}>
        {TABS.map((t) => (
          <Tab
            key={t.value}
            value={t.value}
            label={t.label}
            iconPosition="start"
            icon={<Iconify icon={t.icon} width={20} />}
          />
        ))}
      </Tabs>

      {tab === 'orders' && <OrderList customerId={customer._id} />}
      {tab === 'addresses' && <AddressList customerId={customer._id} />}
      {tab === 'wishlist' && <WishlistList customerId={customer._id} />}
      {tab === 'cart' && <CartList customerId={customer._id} />}
      {tab === 'coupons' && <CouponUsageList customerId={customer._id} />}
      {tab === 'reviews' && <ReviewList customerId={customer._id} />}

      <BlockDialog
        customer={blockOpen ? customer : null}
        onClose={() => setBlockOpen(false)}
        onDone={onChanged}
      />
    </DashboardContent>
  );
}
