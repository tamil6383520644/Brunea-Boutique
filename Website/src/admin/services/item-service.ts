import type { Paginated } from 'src/admin/lib/api-client';

import { api } from 'src/admin/lib/api-client';

import type { ListQuery } from './query-utils';

// ----------------------------------------------------------------------

export type ItemAvailability = 'in_stock' | 'made_to_order' | 'out_of_stock';

export type ItemSort = 'newest' | 'price_asc' | 'price_desc' | 'rating' | 'discount';

export type ItemImage = { url: string; is_primary?: boolean; alt?: string };

export type ItemVariant = {
  color: string;
  color_hex?: string;
  images: ItemImage[];
  sizes: { size: string; stock: number; sku?: string }[];
};

type Ref<T> = (T & { _id: string }) | string | null;

export type ApiItem = {
  _id: string;
  category_id: Ref<{ category_name: string; slug: string }>;
  collection_id?: Ref<{ collection_name: string; slug: string }>;
  material_id: Ref<{ material_name: string }>;
  title_name: string;
  description: string;
  fit?: string;
  availability: ItemAvailability;
  mrp: number;
  selling_price: number;
  discount_amount: number;
  discount_percentage: number;
  is_on_discount: boolean;
  tax_rate: number;
  available_sizes: string[];
  variants: ItemVariant[];
  ratings_average: number;
  ratings_count: number;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ItemListParams = ListQuery & {
  category?: string;
  collection?: string;
  material?: string;
  min_price?: number;
  max_price?: number;
  size?: string;
  color?: string;
  on_discount?: boolean;
  availability?: ItemAvailability;
  sort?: ItemSort;
  include_inactive?: boolean;
  /** Staff only: filter by active flag. */
  status?: 'active' | 'inactive';
};

export type ItemPayload = {
  category_id: string;
  collection_id: string | null;
  material_id: string;
  title_name: string;
  description: string;
  fit?: string;
  availability: ItemAvailability;
  mrp: number;
  selling_price: number;
  tax_rate: number;
  is_active: boolean;
  variants: ItemVariant[];
};

// ----------------------------------------------------------------------

export const itemService = {
  list: (params: ItemListParams = {}) => api.get<Paginated<ApiItem>>('/items', { params }),

  get: (id: string) => api.get<ApiItem>(`/items/${id}`),

  create: (payload: ItemPayload) => api.post<ApiItem>('/items', payload),

  update: (id: string, payload: Partial<ItemPayload>) => api.put<ApiItem>(`/items/${id}`, payload),

  /** Show or hide the product in the shop. */
  setActive: (id: string, isActive: boolean) =>
    api.put<ApiItem>(`/items/${id}`, { is_active: isActive }),

  remove: (id: string) => api.delete<{ message: string; item?: ApiItem }>(`/items/${id}`),
};

/** Primary image of the first variant that has one. */
export function getItemCover(item: ApiItem) {
  const images = item.variants.flatMap((v) => v.images);
  return (images.find((img) => img.is_primary) ?? images[0])?.url ?? '';
}

/** Name of a populated reference (category/collection/material), or '' when not populated. */
export function refName<K extends string>(ref: unknown, key: K): string {
  if (ref && typeof ref === 'object' && key in ref) return String((ref as Record<K, unknown>)[key]);
  return '';
}

/** Id of a reference, whether populated or not. */
export function refId(ref: unknown): string {
  if (!ref) return '';
  if (typeof ref === 'string') return ref;
  return String((ref as { _id: string })._id);
}

export const AVAILABILITY_OPTIONS: { value: ItemAvailability; label: string }[] = [
  { value: 'in_stock', label: 'In stock' },
  { value: 'made_to_order', label: 'Made to order' },
  { value: 'out_of_stock', label: 'Out of stock' },
];

export const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'FREE SIZE'] as const;
