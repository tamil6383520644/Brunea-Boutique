import { CONFIG } from 'src/admin/config-global';

import { ContactListView } from 'src/admin/sections/contact/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Contact messages - ${CONFIG.appName}`}</title>

      <ContactListView />
    </>
  );
}
