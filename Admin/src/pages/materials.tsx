import { CONFIG } from 'src/config-global';

import { MaterialListView } from 'src/sections/material/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Materials - ${CONFIG.appName}`}</title>

      <MaterialListView />
    </>
  );
}
