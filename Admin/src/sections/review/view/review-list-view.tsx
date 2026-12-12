import { useSearchParams } from 'react-router';

import { DashboardContent } from 'src/layouts/dashboard';

import { ListHeader } from 'src/sections/common';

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
