import { useSearchParams } from 'react-router';

import { DashboardContent } from 'src/admin/layouts/dashboard';

import { ListHeader } from 'src/admin/sections/common';

import { OrderList } from '../order-list';

// ----------------------------------------------------------------------

export function OrderListView() {
  const [searchParams] = useSearchParams();

  return (
    <DashboardContent>
      <ListHeader heading="Orders" />
      <OrderList initialStatus={searchParams.get('status') ?? undefined} />
    </DashboardContent>
  );
}
