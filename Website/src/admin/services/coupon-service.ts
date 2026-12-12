import type { Paginated } from 'src/admin/lib/api-client';

import { api } from 'src/admin/lib/api-client';

import type { ListQuery, DeleteResult } from './query-utils';

// ----------------------------------------------------------------------

export type DiscountType = 'percentage' | 'flat';

export type CouponApplicableTo = 'all_items' | 'specific_categories' | 'specific_items';

export type ApiCoupon = {
  _id: string;
  code: string;
  description?: string;
  discount_type: DiscountType;
  discount_value: number;
  max_discount_amount?: number | null;
  min_order_value: number;
  applicable_to: CouponApplicableTo;
  applicable_category_ids: string[];
  applicable_item_ids: string[];
  excluded_item_ids: string[];
  usage_limit_per_user: number;
  total_usage_limit?: number | null;
  used_count: number;
  stackable_with_item_discount: boolean;
  valid_from?: string | null;
  valid_until?: string | null;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CouponPayload = Omit<ApiCoupon, '_id' | 'used_count' | 'createdAt' | 'updatedAt'>;

export type CouponListParams = ListQuery & {
  is_active?: boolean;
  discount_type?: DiscountType;
};

// ----------------------------------------------------------------------

export const couponService = {
  list: (params: CouponListParams = {}) => api.get<Paginated<ApiCoupon>>('/coupons', { params }),

  get: (id: string) => api.get<ApiCoupon>(`/coupons/${id}`),

  create: (payload: CouponPayload) => api.post<ApiCoupon>('/coupons', payload),

  update: (id: string, payload: Partial<CouponPayload>) =>
    api.put<ApiCoupon>(`/coupons/${id}`, payload),

  /** Coupons that have been used are deactivated instead of deleted. */
  remove: (id: string) => api.delete<DeleteResult>(`/coupons/${id}`),
};

export const DISCOUNT_TYPE_OPTIONS: { value: DiscountType; label: string }[] = [
  { value: 'percentage', label: 'Percentage' },
  { value: 'flat', label: 'Flat amount' },
];

export const APPLICABLE_TO_OPTIONS: { value: CouponApplicableTo; label: string }[] = [
  { value: 'all_items', label: 'All items' },
  { value: 'specific_categories', label: 'Specific categories' },
  { value: 'specific_items', label: 'Specific items' },
];
