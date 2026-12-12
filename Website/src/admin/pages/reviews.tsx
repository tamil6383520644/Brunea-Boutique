import { CONFIG } from 'src/admin/config-global';

import { ReviewListView } from 'src/admin/sections/review/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Reviews - ${CONFIG.appName}`}</title>

      <ReviewListView />
    </>
  );
}
