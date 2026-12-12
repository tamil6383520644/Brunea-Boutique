import type { Paginated } from 'src/admin/lib/api-client';

import { api } from 'src/admin/lib/api-client';

import type { ListQuery, DeleteResult } from './query-utils';

// ----------------------------------------------------------------------

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export const REVIEW_STATUS_COLOR: Record<ReviewStatus, 'warning' | 'success' | 'error'> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'error',
};

export type ApiReview = {
  _id: string;
  order_id: string;
  item_id: { _id: string; title_name: string } | null;
  customer_id: { _id: string; customer_name: string; customer_email: string } | null;
  color?: string;
  size?: string;
  rating: number;
  title?: string;
  comment: string;
  images: string[];
  is_verified_purchase: boolean;
  status: ReviewStatus;
  admin_reply?: string;
  createdAt: string;
};

export type ReviewListParams = ListQuery & {
  status?: ReviewStatus;
  rating?: number;
  item_id?: string;
  customer_id?: string;
};

export const reviewService = {
  list: (params: ReviewListParams = {}) => api.get<Paginated<ApiReview>>('/reviews', { params }),

  setStatus: (id: string, status: ReviewStatus) =>
    api.put<ApiReview>(`/reviews/${id}/status`, { status }),

  /** Empty text removes the reply. */
  reply: (id: string, adminReply: string) =>
    api.put<ApiReview>(`/reviews/${id}/reply`, { admin_reply: adminReply }),

  remove: (id: string) => api.delete<DeleteResult>(`/reviews/${id}`),

  /** Star breakdown of a product's approved reviews (what the shop shows). */
  itemSummary: (itemId: string) =>
    api.get<
      Paginated<ApiReview> & { rating_breakdown: Record<'1' | '2' | '3' | '4' | '5', number> }
    >(`/reviews/item/${itemId}`, { params: { limit: 1 } }),
};
