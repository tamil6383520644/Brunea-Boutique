import { CONFIG } from 'src/config-global';

import { CouponListView } from 'src/sections/coupon/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Coupons - ${CONFIG.appName}`}</title>

      <CouponListView />
    </>
  );
}
