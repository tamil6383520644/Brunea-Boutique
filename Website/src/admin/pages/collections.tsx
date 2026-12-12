import { CONFIG } from 'src/admin/config-global';

import { CollectionListView } from 'src/admin/sections/collection/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Collections - ${CONFIG.appName}`}</title>

      <CollectionListView />
    </>
  );
}
