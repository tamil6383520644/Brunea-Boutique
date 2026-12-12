import { DashboardContent } from 'src/layouts/dashboard';

import { ListHeader } from 'src/sections/common';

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
