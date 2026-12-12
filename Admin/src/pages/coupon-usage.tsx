import { CONFIG } from 'src/config-global';

import { CouponUsageView } from 'src/sections/coupon/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Coupon usage - ${CONFIG.appName}`}</title>

      <CouponUsageView />
    </>
  );
}
