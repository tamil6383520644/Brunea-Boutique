import { CONFIG } from 'src/admin/config-global';

import { CouponListView } from 'src/admin/sections/coupon/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Coupons - ${CONFIG.appName}`}</title>

      <CouponListView />
    </>
  );
}
