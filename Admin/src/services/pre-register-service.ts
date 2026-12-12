import type { Paginated } from 'src/lib/api-client';

import { api } from 'src/lib/api-client';

import type { ListQuery, DeleteResult } from './query-utils';

// ----------------------------------------------------------------------

type CollectionRef = { _id: string; collection_name: string; slug: string } | string | null;

/** A color the customer can choose, with its photos (same shape as a product's variant, without stock). */
export type PreRegisterVariant = {
  color: string;
  color_hex?: string;
  images: { url: string; alt?: string; is_primary?: boolean }[];
};

export type ApiPreRegisterItem = {
  _id: string;
  title_name: string;
  description?: string;
  collection_id?: CollectionRef;
  /** Used when no color has photos. */
  images: string[];
  variants: PreRegisterVariant[];
  /** Main photo (first color's main photo, else the first image), set by the backend. */
  cover: string | null;
  sizes: string[];
  mrp?: number | null;
  price: number;
  total_slots: number;
  booked_count: number;
  /** total_slots − booked_count (calculated by the backend). */
  remaining: number;
  max_per_customer: number;
  expected_date?: string | null;
  closes_at?: string | null;
  show_in_banner: boolean;
  is_active: boolean;
  sort_order: number;
  createdAt: string;
  updatedAt: string;
};

export type PreRegisterItemPayload = {
  title_name: string;
  description: string;
  collection_id: string | null;
  images: string[];
  variants: PreRegisterVariant[];
  sizes: string[];
  mrp: number | null;
  price: number;
  total_slots: number;
  max_per_customer: number;
  expected_date: string | null;
  closes_at: string | null;
  show_in_banner: boolean;
  is_active: boolean;
  sort_order: number;
};

export type PreRegisterItemState = 'open' | 'sold_out' | 'closed';

export type PreRegistrationStatus = 'pending' | 'confirmed' | 'arrived' | 'delivered' | 'cancelled';

export type ApiPreRegistration = {
  _id: string;
  item_id: {
    _id: string;
    images: string[];
    variants: PreRegisterVariant[];
    cover: string | null;
    expected_date?: string | null;
  } | null;
  customer_id: {
    _id: string;
    customer_name: string;
    customer_email: string;
    customer_number: string;
  } | null;
  qty: number;
  color?: string;
  size?: string;
  notes?: string;
  title_name: string;
  price: number;
  contact_name: string;
  contact_mobile: string;
  status: PreRegistrationStatus;
  staff_note?: string;
  cancelled_at?: string;
  createdAt: string;
  updatedAt: string;
};

export const PRE_REGISTRATION_STATUSES: {
  value: PreRegistrationStatus;
  label: string;
  color: 'warning' | 'info' | 'secondary' | 'success' | 'error';
}[] = [
  { value: 'pending', label: 'Pending', color: 'warning' },
  { value: 'confirmed', label: 'Confirmed', color: 'info' },
  { value: 'arrived', label: 'Stock arrived', color: 'secondary' },
  { value: 'delivered', label: 'Delivered', color: 'success' },
  { value: 'cancelled', label: 'Cancelled', color: 'error' },
];

/** Statuses a reservation can move to (same rules as the backend). */
export const NEXT_STATUSES: Record<PreRegistrationStatus, PreRegistrationStatus[]> = {
  pending: ['confirmed', 'arrived', 'delivered', 'cancelled'],
  confirmed: ['arrived', 'delivered', 'cancelled'],
  arrived: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

// ----------------------------------------------------------------------

export const preRegisterService = {
  /** Every item (id + title) for dropdowns. */
  options: () => api.get<{ _id: string; title_name: string }[]>('/pre-register/items'),

  listItems: (
    params: ListQuery & {
      is_active?: boolean;
      state?: PreRegisterItemState;
      collection?: string;
    } = {}
  ) => api.get<Paginated<ApiPreRegisterItem>>('/pre-register/items', { params }),

  getItem: (id: string) => api.get<ApiPreRegisterItem>(`/pre-register/items/${id}`),

  createItem: (payload: PreRegisterItemPayload) =>
    api.post<ApiPreRegisterItem>('/pre-register/items', payload),

  updateItem: (id: string, payload: Partial<PreRegisterItemPayload>) =>
    api.put<ApiPreRegisterItem>(`/pre-register/items/${id}`, payload),

  /** Items with reservations are hidden instead of deleted. */
  removeItem: (id: string) => api.delete<DeleteResult>(`/pre-register/items/${id}`),

  listRegistrations: (
    params: ListQuery & {
      item_id?: string;
      status?: PreRegistrationStatus;
      customer_id?: string;
    } = {}
  ) => api.get<Paginated<ApiPreRegistration>>('/pre-register/registrations', { params }),

  /** Cancelling frees the reserved slots. */
  updateRegistration: (
    id: string,
    payload: { status?: PreRegistrationStatus; staff_note?: string }
  ) => api.put<ApiPreRegistration>(`/pre-register/registrations/${id}`, payload),
};

/** Open | sold out | closed | hidden, for the item's status label. */
export function getPreRegisterItemState(item: ApiPreRegisterItem, now = new Date()) {
  if (!item.is_active) return 'hidden';
  if (item.remaining <= 0) return 'sold_out';
  if (item.closes_at && new Date(item.closes_at) <= now) return 'closed';
  return 'open';
}

/** Main photo for a color (its own photos first), else the item's cover. */
export function preRegisterCover(
  item: Pick<ApiPreRegisterItem, 'variants' | 'images' | 'cover'> | null | undefined,
  color?: string
) {
  if (!item) return undefined;
  const photos = item.variants?.find((v) => v.color === color)?.images ?? [];
  return (photos.find((img) => img.is_primary) ?? photos[0])?.url ?? item.cover ?? item.images[0];
}
