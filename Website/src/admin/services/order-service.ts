import type { Paginated } from 'src/admin/lib/api-client';

import { api } from 'src/admin/lib/api-client';

import type { ListQuery } from './query-utils';

// ----------------------------------------------------------------------

export const ORDER_STATUSES = [
  'placed',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'returned',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_COLOR: Record<
  OrderStatus,
  'default' | 'primary' | 'secondary' | 'info' | 'success' | 'warning' | 'error'
> = {
  placed: 'info',
  confirmed: 'primary',
  processing: 'warning',
  shipped: 'secondary',
  delivered: 'success',
  cancelled: 'error',
  returned: 'default',
};

const FLOW: OrderStatus[] = ['placed', 'confirmed', 'processing', 'shipped', 'delivered'];

/** Mirrors the backend rule: forward only (steps may be skipped), cancel until shipped, return after. */
export function canTransition(from: OrderStatus, to: OrderStatus) {
  if (from === to || from === 'cancelled' || from === 'returned') return false;
  if (to === 'cancelled') return FLOW.indexOf(from) <= FLOW.indexOf('processing');
  if (to === 'returned') return from === 'shipped' || from === 'delivered';
  return FLOW.indexOf(to) > FLOW.indexOf(from);
}

export const PAYMENT_MODE_LABEL: Record<number, string> = {
  0: 'Cash',
  1: 'UPI',
  2: 'NEFT',
  3: 'Bank transfer',
};

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export const PAYMENT_STATUS_COLOR: Record<
  PaymentStatus,
  'warning' | 'success' | 'error' | 'default'
> = { pending: 'warning', paid: 'success', failed: 'error', refunded: 'default' };

export const DELIVERY_STATUSES = [
  'pending',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
  'failed',
] as const;

export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

// ----------------------------------------------------------------------

export type CustomerRef = {
  _id: string;
  customer_name: string;
  customer_email: string;
  customer_number: string;
};

export type ApiPayment = {
  _id: string;
  order_id: string;
  mode_of_payment: number;
  amount: number;
  status: PaymentStatus;
  transaction_ref?: string;
  paid_at?: string;
  createdAt: string;
};

export type ApiDelivery = {
  _id: string;
  order_id: string;
  courier_name?: string;
  tracking_id?: string;
  status: DeliveryStatus;
  estimated_delivery_date?: string;
  delivered_at?: string;
  status_updates: { status: string; location?: string; updated_at: string }[];
};

export type ApiOrderItem = {
  _id: string;
  item_id: string;
  title_name: string;
  /** Product photo for the ordered color ("/uploads/…" or a URL); null when there is none. */
  image?: string | null;
  color?: string;
  size?: string;
  qty: number;
  mrp_at_order?: number;
  selling_price_at_order: number;
  item_discount_amount: number;
  tax_rate?: number;
  cgst_amt: number;
  sgst_amt: number;
  igst_amt: number;
  line_subtotal: number;
  delivered: boolean;
};

export type ShippingAddress = {
  label?: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  country?: string;
  phone: string;
  name?: string;
};

export type ApiOrder = {
  _id: string;
  order_number: string;
  /** Previous random number (BTQ-…) of orders renumbered to the Boutique-0001 format. */
  legacy_order_number?: string;
  customer_id: CustomerRef | string;
  shipping_address: ShippingAddress;
  items: ApiOrderItem[];
  items_subtotal: number;
  coupon_code?: string;
  coupon_discount_amount: number;
  total_tax_amount: number;
  shipping_fee: number;
  grand_total: number;
  payment_id?: ApiPayment | string | null;
  delivery_id?: ApiDelivery | string | null;
  order_status: OrderStatus;
  createdAt: string;
  updatedAt: string;
};

export type ApiHistoryEntry = {
  _id: string;
  order_id:
    | string
    | {
        _id: string;
        order_number: string;
        order_status: OrderStatus;
        customer_id?: { customer_name: string };
      };
  status: string;
  note?: string;
  updated_by?: { _id: string; name: string } | null;
  updated_at: string;
};

export type OrderListParams = ListQuery & { status?: OrderStatus; customer_id?: string };

export type OrderStats = Record<'all' | OrderStatus, number>;

export type DeliveryUpdate = {
  status?: DeliveryStatus;
  courier_name?: string;
  tracking_id?: string;
  estimated_delivery_date?: string | null;
  location?: string;
  note?: string;
};

// ----------------------------------------------------------------------

export const orderService = {
  list: (params: OrderListParams = {}) => api.get<Paginated<ApiOrder>>('/orders', { params }),

  stats: (params: Omit<OrderListParams, 'status' | 'page' | 'limit'> = {}) =>
    api.get<OrderStats>('/orders/stats', { params }),

  get: (id: string) => api.get<ApiOrder>(`/orders/${id}`),

  updateStatus: (id: string, status: OrderStatus, note?: string) =>
    api.put<ApiOrder>(`/orders/${id}/status`, { status, note }),

  history: (orderId: string) => api.get<ApiHistoryEntry[]>(`/order-history/${orderId}`),

  addNote: (orderId: string, status: string, note: string) =>
    api.post<ApiHistoryEntry>('/order-history', { order_id: orderId, status, note }),

  /** All orders' history, newest first (staff activity log). */
  historyLog: (params: ListQuery & { status?: string } = {}) =>
    api.get<Paginated<ApiHistoryEntry>>('/order-history', { params }),

  verifyPayment: (paymentId: string, status: 'paid' | 'failed', transactionRef?: string) =>
    api.post<ApiPayment>('/payments/verify', {
      payment_id: paymentId,
      status,
      transaction_ref: transactionRef || undefined,
    }),

  refundPayment: (paymentId: string, note?: string) =>
    api.put<ApiPayment>(`/payments/${paymentId}/refund`, { note }),

  updateDelivery: (orderId: string, payload: DeliveryUpdate) =>
    api.put<ApiDelivery>(`/delivery/${orderId}`, payload),
};

export function orderCustomer(order: { customer_id: CustomerRef | string }) {
  return typeof order.customer_id === 'object' ? order.customer_id : null;
}

export function humanize(value: string) {
  return value.replace(/_/g, ' ');
}
