import { CONFIG } from 'src/admin/config-global';

import { OrderHistoryView } from 'src/admin/sections/order/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Order history - ${CONFIG.appName}`}</title>

      <OrderHistoryView />
    </>
  );
}
