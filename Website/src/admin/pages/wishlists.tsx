import { CONFIG } from 'src/admin/config-global';

import { WishlistListView } from 'src/admin/sections/customer/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Wishlists - ${CONFIG.appName}`}</title>

      <WishlistListView />
    </>
  );
}
