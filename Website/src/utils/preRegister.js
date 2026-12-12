import { mediaUrl } from "../services/api";

export const formatDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

// "Hot" once three quarters of the slots are gone.
export const isHot = (item) => item.remaining <= Math.max(1, Math.ceil(item.total_slots * 0.25));

export const bookedPercent = (item) =>
  item.total_slots ? Math.min(100, Math.round((item.booked_count / item.total_slots) * 100)) : 0;

/** Photos for a color (main photo first), falling back to the item's plain images. */
export function galleryFor(item, color) {
  const variant = item.variants?.find((v) => v.color === color);
  const own = [...(variant?.images ?? [])].sort((a, b) => Number(!!b.is_primary) - Number(!!a.is_primary));
  const urls = own.length ? own.map((img) => img.url) : item.images ?? [];
  return urls.map(mediaUrl);
}

/** Main photo of an item (or of a reservation's item, for the chosen color). */
export const coverOf = (item, color) =>
  (item && ((color && galleryFor(item, color)[0]) || mediaUrl(item.cover) || galleryFor(item)[0])) || null;
