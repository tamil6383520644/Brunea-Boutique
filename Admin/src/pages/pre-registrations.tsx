import { CONFIG } from 'src/config-global';

import { PreRegistrationListView } from 'src/sections/pre-register/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Pre-registrations - ${CONFIG.appName}`}</title>

      <PreRegistrationListView />
    </>
  );
}
