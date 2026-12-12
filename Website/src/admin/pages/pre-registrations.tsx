import { CONFIG } from 'src/admin/config-global';

import { PreRegistrationListView } from 'src/admin/sections/pre-register/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Pre-registrations - ${CONFIG.appName}`}</title>

      <PreRegistrationListView />
    </>
  );
}
