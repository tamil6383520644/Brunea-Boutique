import { CONFIG } from 'src/config-global';

import { AddressListView } from 'src/sections/customer/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Addresses - ${CONFIG.appName}`}</title>

      <AddressListView />
    </>
  );
}
