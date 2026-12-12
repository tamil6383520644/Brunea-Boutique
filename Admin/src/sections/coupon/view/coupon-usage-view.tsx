import { DashboardContent } from 'src/layouts/dashboard';

import { ListHeader } from 'src/sections/common';

import { CouponUsageList } from '../coupon-usage-list';

// ----------------------------------------------------------------------

export function CouponUsageView() {
  return (
    <DashboardContent>
      <ListHeader heading="Coupon usage" />
      <CouponUsageList />
    </DashboardContent>
  );
}
