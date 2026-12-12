import { useState, useEffect, useCallback } from 'react';

import { usePathname } from 'src/admin/routes/hooks';

import { contactService, CONTACT_CHANGED_EVENT } from 'src/admin/services/contact-service';

// ----------------------------------------------------------------------

const POLL_MS = 60_000;

/** Unread contact messages for the sidebar badge (refreshes on navigation, changes and every minute). */
export function useUnreadContacts(enabled: boolean) {
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(() => {
    if (!enabled) return;
    contactService
      .unreadCount()
      .then((res) => setUnread(res.unread))
      .catch(() => {
        // The badge is a nicety; ignore errors (e.g. while signing out).
      });
  }, [enabled]);

  useEffect(() => {
    refresh();
  }, [refresh, pathname]);

  useEffect(() => {
    if (!enabled) return undefined;
    const timer = window.setInterval(refresh, POLL_MS);
    window.addEventListener(CONTACT_CHANGED_EVENT, refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(CONTACT_CHANGED_EVENT, refresh);
    };
  }, [enabled, refresh]);

  return unread;
}
