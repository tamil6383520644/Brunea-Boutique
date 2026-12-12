import { CONFIG } from 'src/config-global';

import { PreRegisterItemListView } from 'src/sections/pre-register/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Pre-register items - ${CONFIG.appName}`}</title>

      <PreRegisterItemListView />
    </>
  );
}
