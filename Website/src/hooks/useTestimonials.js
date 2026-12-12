import useApi from "./useApi";
import { catalogApi, mediaUrl } from "../services/api";

// Backend testimonial -> the shape the testimonial cards use.
const toCard = (t) => ({
  id: t._id,
  name: t.customer_name,
  role: t.designation || "Verified Buyer",
  avatar: mediaUrl(t.image),
  quote: t.message,
  rating: t.rating,
});

/** Active testimonials managed in the admin panel, in their display order. */
export default function useTestimonials(limit) {
  const { data, loading, error } = useApi(() => catalogApi.testimonials(limit), [limit]);
  return { testimonials: (data || []).map(toCard), loading, error };
}
