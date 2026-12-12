import { DashboardContent } from 'src/admin/layouts/dashboard';

import { ListHeader } from 'src/admin/sections/common';

import { AddressList } from '../shopper-lists';

// ----------------------------------------------------------------------

export function AddressListView() {
  return (
    <DashboardContent>
      <ListHeader heading="Addresses" />
      <AddressList />
    </DashboardContent>
  );
}
