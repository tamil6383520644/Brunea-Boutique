import { DashboardContent } from 'src/layouts/dashboard';

import { ListHeader } from 'src/sections/common';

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
