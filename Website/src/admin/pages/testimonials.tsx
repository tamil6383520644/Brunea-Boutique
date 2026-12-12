import { CONFIG } from 'src/admin/config-global';

import { TestimonialListView } from 'src/admin/sections/testimonial/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Testimonials - ${CONFIG.appName}`}</title>

      <TestimonialListView />
    </>
  );
}
