import { CONFIG } from 'src/admin/config-global';

import { CartListView } from 'src/admin/sections/customer/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Carts - ${CONFIG.appName}`}</title>

      <CartListView />
    </>
  );
}
