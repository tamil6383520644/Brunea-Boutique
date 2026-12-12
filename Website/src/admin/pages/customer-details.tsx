import { CONFIG } from 'src/admin/config-global';

import { CustomerDetailsView } from 'src/admin/sections/customer/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Customer - ${CONFIG.appName}`}</title>

      <CustomerDetailsView />
    </>
  );
}
