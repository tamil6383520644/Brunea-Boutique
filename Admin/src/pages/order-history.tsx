import { CONFIG } from 'src/config-global';

import { OrderHistoryView } from 'src/sections/order/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Order history - ${CONFIG.appName}`}</title>

      <OrderHistoryView />
    </>
  );
}
