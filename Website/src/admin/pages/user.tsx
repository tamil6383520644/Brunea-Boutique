import { CONFIG } from 'src/admin/config-global';

import { UserListView } from 'src/admin/sections/user/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Users - ${CONFIG.appName}`}</title>

      <UserListView />
    </>
  );
}
