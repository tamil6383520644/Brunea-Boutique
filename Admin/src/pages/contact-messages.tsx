import { CONFIG } from 'src/config-global';

import { ContactListView } from 'src/sections/contact/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Contact messages - ${CONFIG.appName}`}</title>

      <ContactListView />
    </>
  );
}
