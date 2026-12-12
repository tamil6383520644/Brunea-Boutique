import { CONFIG } from 'src/config-global';

import { PreRegisterItemDetailsView } from 'src/sections/pre-register/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Pre-register item - ${CONFIG.appName}`}</title>

      <PreRegisterItemDetailsView />
    </>
  );
}
