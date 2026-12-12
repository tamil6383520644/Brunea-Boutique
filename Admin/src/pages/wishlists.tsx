import { CONFIG } from 'src/config-global';

import { WishlistListView } from 'src/sections/customer/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Wishlists - ${CONFIG.appName}`}</title>

      <WishlistListView />
    </>
  );
}
