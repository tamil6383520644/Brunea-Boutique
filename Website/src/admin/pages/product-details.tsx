import { CONFIG } from 'src/admin/config-global';

import { ProductDetailsView } from 'src/admin/sections/product/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Product - ${CONFIG.appName}`}</title>

      <ProductDetailsView />
    </>
  );
}
