import { DashboardContent } from 'src/admin/layouts/dashboard';

import { ListHeader } from 'src/admin/sections/common';

import { CartList } from '../shopper-lists';

// ----------------------------------------------------------------------

export function CartListView() {
  return (
    <DashboardContent>
      <ListHeader heading="Carts" />
      <CartList />
    </DashboardContent>
  );
}
