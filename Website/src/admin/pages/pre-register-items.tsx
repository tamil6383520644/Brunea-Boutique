import { CONFIG } from 'src/admin/config-global';

import { PreRegisterItemListView } from 'src/admin/sections/pre-register/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Pre-register items - ${CONFIG.appName}`}</title>

      <PreRegisterItemListView />
    </>
  );
}
