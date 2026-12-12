import type { Paginated } from 'src/admin/lib/api-client';

import { api } from 'src/admin/lib/api-client';

import type { ListQuery, DeleteResult } from './query-utils';

// ----------------------------------------------------------------------

export type ApiCollection = {
  _id: string;
  collection_name: string;
  slug: string;
  banner_image?: string;
  start_date?: string | null;
  end_date?: string | null;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CollectionPayload = {
  collection_name: string;
  slug?: string;
  banner_image?: string;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
};

// ----------------------------------------------------------------------

/** Staff get every collection as a plain array. */
export const collectionService = {
  /** Every collection (for dropdowns). */
  list: () => api.get<ApiCollection[]>('/collections'),

  /** One page with search/filter/sort done by the backend. */
  page: (params: ListQuery & { state?: 'live' | 'scheduled' | 'ended' | 'inactive' } = {}) =>
    api.get<Paginated<ApiCollection>>('/collections', { params }),

  create: (payload: CollectionPayload) => api.post<ApiCollection>('/collections', payload),

  update: (id: string, payload: CollectionPayload) =>
    api.put<ApiCollection>(`/collections/${id}`, payload),

  /** Items in the collection are kept, just unlinked. */
  remove: (id: string) => api.delete<DeleteResult>(`/collections/${id}`),
};

/** Scheduled | live | ended, from the collection's dates. */
export function getCollectionState(collection: ApiCollection, now = new Date()) {
  if (!collection.is_active) return 'inactive';
  if (collection.start_date && new Date(collection.start_date) > now) return 'scheduled';
  if (collection.end_date && new Date(collection.end_date) < now) return 'ended';
  return 'live';
}
