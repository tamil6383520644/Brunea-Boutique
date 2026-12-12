import { useSearchParams } from 'react-router';

import { DashboardContent } from 'src/layouts/dashboard';

import { ListHeader } from 'src/sections/common';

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
