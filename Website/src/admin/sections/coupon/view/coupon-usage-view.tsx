import { DashboardContent } from 'src/admin/layouts/dashboard';

import { ListHeader } from 'src/admin/sections/common';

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
