import { useSearchParams } from 'react-router';

import { DashboardContent } from 'src/admin/layouts/dashboard';

import { ListHeader } from 'src/admin/sections/common';

import { ReviewList } from '../review-list';

// ----------------------------------------------------------------------

export function ReviewListView() {
  const [searchParams] = useSearchParams();

  return (
    <DashboardContent>
      <ListHeader heading="Reviews" />
      <ReviewList initialStatus={searchParams.get('status') ?? undefined} />
    </DashboardContent>
  );
}
