import { CONFIG } from 'src/config-global';

import { CartListView } from 'src/sections/customer/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Carts - ${CONFIG.appName}`}</title>

      <CartListView />
    </>
  );
}
