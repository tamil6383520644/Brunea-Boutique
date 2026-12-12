import { CONFIG } from 'src/admin/config-global';

import { CouponUsageView } from 'src/admin/sections/coupon/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Coupon usage - ${CONFIG.appName}`}</title>

      <CouponUsageView />
    </>
  );
}
