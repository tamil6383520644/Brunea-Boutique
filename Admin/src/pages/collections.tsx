import { CONFIG } from 'src/config-global';

import { CollectionListView } from 'src/sections/collection/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Collections - ${CONFIG.appName}`}</title>

      <CollectionListView />
    </>
  );
}
