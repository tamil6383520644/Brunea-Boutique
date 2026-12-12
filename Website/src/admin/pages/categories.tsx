import { CONFIG } from 'src/admin/config-global';

import { CategoryListView } from 'src/admin/sections/category/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Categories - ${CONFIG.appName}`}</title>

      <CategoryListView />
    </>
  );
}
