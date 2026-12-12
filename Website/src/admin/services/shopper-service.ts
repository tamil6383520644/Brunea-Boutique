import type { Paginated } from 'src/admin/lib/api-client';

import { api } from 'src/admin/lib/api-client';

import type { ListQuery } from './query-utils';
import type { ItemVariant } from './item-service';
import type { CustomerRef } from './order-service';

// ----------------------------------------------------------------------
// Read-only staff views of customers' wishlists, carts and coupon usage.

type ItemRef = {
  _id: string;
  title_name: string;
  selling_price: number;
  mrp?: number;
  is_active: boolean;
  availability?: string;
  variants: ItemVariant[];
} | null;

export type ApiWishlistEntry = {
  _id: string;
  customer_id: CustomerRef | null;
  item_id: ItemRef;
  color?: string;
  added_at: string;
};

export type ApiCart = {
  _id: string;
  customer_id: CustomerRef | null;
  items: {
    _id: string;
    item_id: ItemRef;
    color?: string;
    size?: string;
    qty: number;
    price_at_add: number;
  }[];
  applied_coupon_code?: string;
  coupon_discount_preview: number;
  items_count: number;
  value: number;
  updatedAt: string;
};

export type ApiCouponUsage = {
  _id: string;
  coupon_id: { _id: string; code: string; discount_type: string; discount_value: number } | null;
  customer_id: CustomerRef | null;
  order_id: { _id: string; order_number: string; grand_total: number; order_status: string } | null;
  discount_applied: number;
  used_at: string;
};

type ByCustomer = ListQuery & { customer_id?: string };

export const shopperService = {
  wishlists: (params: ByCustomer & { item_id?: string } = {}) =>
    api.get<Paginated<ApiWishlistEntry>>('/wishlist/admin', { params }),

  carts: (params: ByCustomer = {}) => api.get<Paginated<ApiCart>>('/cart/admin', { params }),

  couponUsage: (params: ByCustomer & { coupon_id?: string } = {}) =>
    api.get<Paginated<ApiCouponUsage>>('/coupon-usage', { params }),
};

/** Image of the variant matching `color`, else the item's main image. */
export function itemImage(item: ItemRef, color?: string) {
  if (!item) return '';
  const variant =
    item.variants.find((v) => color && v.color.toLowerCase() === color.toLowerCase()) ??
    item.variants[0];
  const images = variant?.images ?? [];
  return (images.find((img) => img.is_primary) ?? images[0])?.url ?? '';
}
