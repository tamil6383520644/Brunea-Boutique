import { CONFIG } from 'src/admin/config-global';

// ----------------------------------------------------------------------

/**
 * Uploaded images are stored as "/uploads/…" (served by the backend). In development Vite proxies
 * that path; when VITE_API_URL is a full URL on another domain, prefix that domain instead.
 */
export function mediaUrl(url?: string | null) {
  if (!url) return '';
  if (!url.startsWith('/uploads/')) return url;
  try {
    return new URL(url, new URL(CONFIG.apiUrl, window.location.origin)).href;
  } catch {
    return url;
  }
}
