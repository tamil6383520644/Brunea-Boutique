import type { Paginated } from 'src/admin/lib/api-client';

import { api } from 'src/admin/lib/api-client';

import type { ListQuery, DeleteResult } from './query-utils';

// ----------------------------------------------------------------------

export type ApiMaterial = {
  _id: string;
  material_name: string;
  createdAt: string;
  updatedAt: string;
};

export type MaterialPayload = { material_name: string };

// ----------------------------------------------------------------------

export const materialService = {
  /** Every material (for dropdowns). */
  list: () => api.get<ApiMaterial[]>('/materials'),

  /** One page with search/filter/sort done by the backend. */
  page: (params: ListQuery = {}) => api.get<Paginated<ApiMaterial>>('/materials', { params }),

  create: (payload: MaterialPayload) => api.post<ApiMaterial>('/materials', payload),

  update: (id: string, payload: MaterialPayload) =>
    api.put<ApiMaterial>(`/materials/${id}`, payload),

  remove: (id: string) => api.delete<DeleteResult>(`/materials/${id}`),
};
