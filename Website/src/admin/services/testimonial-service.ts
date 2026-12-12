import type { Paginated } from 'src/admin/lib/api-client';

import { api } from 'src/admin/lib/api-client';

import type { ListQuery, DeleteResult } from './query-utils';

// ----------------------------------------------------------------------

export type ApiTestimonial = {
  _id: string;
  customer_name: string;
  designation?: string;
  message: string;
  rating: number;
  image?: string;
  is_active: boolean;
  sort_order: number;
  createdAt: string;
  updatedAt: string;
};

export type TestimonialPayload = Omit<ApiTestimonial, '_id' | 'createdAt' | 'updatedAt'>;

export type TestimonialListParams = ListQuery & { is_active?: boolean; rating?: number };

// ----------------------------------------------------------------------

export const testimonialService = {
  list: (params: TestimonialListParams = {}) =>
    api.get<Paginated<ApiTestimonial>>('/testimonials', { params }),

  create: (payload: TestimonialPayload) => api.post<ApiTestimonial>('/testimonials', payload),

  update: (id: string, payload: Partial<TestimonialPayload>) =>
    api.put<ApiTestimonial>(`/testimonials/${id}`, payload),

  remove: (id: string) => api.delete<DeleteResult>(`/testimonials/${id}`),
};
