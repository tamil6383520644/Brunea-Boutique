import type { Paginated } from 'src/admin/lib/api-client';

import { api } from 'src/admin/lib/api-client';

import type { ListQuery, DeleteResult } from './query-utils';

// ----------------------------------------------------------------------

export type ApiContactMessage = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  is_read: boolean;
  read_at?: string;
  createdAt: string;
};

export const contactService = {
  list: (params: ListQuery & { is_read?: boolean } = {}) =>
    api.get<Paginated<ApiContactMessage>>('/contact', { params }),

  unreadCount: () => api.get<{ unread: number }>('/contact/unread-count'),

  setRead: (id: string, isRead: boolean) =>
    api.put<ApiContactMessage>(`/contact/${id}`, { is_read: isRead }),

  remove: (id: string) => api.delete<DeleteResult>(`/contact/${id}`),
};

/** Tells the sidebar badge to refresh after messages are read or deleted. */
export const CONTACT_CHANGED_EVENT = 'contact-messages-changed';

export function notifyContactChanged() {
  window.dispatchEvent(new Event(CONTACT_CHANGED_EVENT));
}
