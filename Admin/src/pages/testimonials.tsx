import { CONFIG } from 'src/config-global';

import { TestimonialListView } from 'src/sections/testimonial/view';

// ----------------------------------------------------------------------

export default function Page() {
  return (
    <>
      <title>{`Testimonials - ${CONFIG.appName}`}</title>

      <TestimonialListView />
    </>
  );
}
