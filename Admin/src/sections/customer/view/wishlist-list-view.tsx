import { DashboardContent } from 'src/layouts/dashboard';

import { ListHeader } from 'src/sections/common';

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
