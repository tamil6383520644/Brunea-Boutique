import { CONFIG } from 'src/admin/config-global';

import { MaterialListView } from 'src/admin/sections/material/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Materials - ${CONFIG.appName}`}</title>

      <MaterialListView />
    </>
  );
}
