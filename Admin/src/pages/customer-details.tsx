import { CONFIG } from 'src/config-global';

import { CustomerDetailsView } from 'src/sections/customer/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Customer - ${CONFIG.appName}`}</title>

      <CustomerDetailsView />
    </>
  );
}
