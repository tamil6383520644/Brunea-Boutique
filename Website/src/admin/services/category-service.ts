import type { Paginated } from 'src/admin/lib/api-client';

import { api } from 'src/admin/lib/api-client';

import type { ListQuery, DeleteResult } from './query-utils';

// ----------------------------------------------------------------------

export type ApiCategory = {
  _id: string;
  category_name: string;
  slug: string;
  image?: string;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CategoryPayload = {
  category_name: string;
  slug?: string;
  image?: string;
  is_active: boolean;
};

// ----------------------------------------------------------------------

/** Staff get every category (active and inactive) as a plain array. */
export const categoryService = {
  /** Every category (for dropdowns). */
  list: () => api.get<ApiCategory[]>('/categories'),

  /** One page with search/filter/sort done by the backend. */
  page: (params: ListQuery & { status?: 'active' | 'inactive' } = {}) =>
    api.get<Paginated<ApiCategory>>('/categories', { params }),

  create: (payload: CategoryPayload) => api.post<ApiCategory>('/categories', payload),

  update: (id: string, payload: CategoryPayload) =>
    api.put<ApiCategory>(`/categories/${id}`, payload),

  remove: (id: string) => api.delete<DeleteResult>(`/categories/${id}`),
};
