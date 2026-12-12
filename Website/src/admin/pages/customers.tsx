import { CONFIG } from 'src/admin/config-global';

import { CustomerListView } from 'src/admin/sections/customer/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Customers - ${CONFIG.appName}`}</title>

      <CustomerListView />
    </>
  );
}
