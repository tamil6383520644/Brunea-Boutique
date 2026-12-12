import { DashboardContent } from 'src/layouts/dashboard';

import { ListHeader } from 'src/sections/common';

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
