import { DashboardContent } from 'src/admin/layouts/dashboard';

import { ListHeader } from 'src/admin/sections/common';

import { CustomerList } from '../customer-list';

// ----------------------------------------------------------------------

export function CustomerListView() {
  return (
    <DashboardContent>
      <ListHeader heading="Customers" />
      <CustomerList />
    </DashboardContent>
  );
}
