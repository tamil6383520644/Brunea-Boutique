import { CONFIG } from 'src/admin/config-global';

import { AddressListView } from 'src/admin/sections/customer/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Addresses - ${CONFIG.appName}`}</title>

      <AddressListView />
    </>
  );
}
