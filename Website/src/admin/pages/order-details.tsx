import { CONFIG } from 'src/admin/config-global';

import { OrderDetailsView } from 'src/admin/sections/order/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Order - ${CONFIG.appName}`}</title>

      <OrderDetailsView />
    </>
  );
}
