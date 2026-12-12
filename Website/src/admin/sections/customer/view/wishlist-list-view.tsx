import { DashboardContent } from 'src/admin/layouts/dashboard';

import { ListHeader } from 'src/admin/sections/common';

import { WishlistList } from '../shopper-lists';

// ----------------------------------------------------------------------

export function WishlistListView() {
  return (
    <DashboardContent>
      <ListHeader heading="Wishlists" />
      <WishlistList />
    </DashboardContent>
  );
}
