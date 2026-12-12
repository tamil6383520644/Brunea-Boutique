import { CONFIG } from 'src/admin/config-global';

import { OrderListView } from 'src/admin/sections/order/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Orders - ${CONFIG.appName}`}</title>

      <OrderListView />
    </>
  );
}
