import { CONFIG } from 'src/config-global';

import { ReviewListView } from 'src/sections/review/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Reviews - ${CONFIG.appName}`}</title>

      <ReviewListView />
    </>
  );
}
