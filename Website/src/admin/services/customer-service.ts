import type { Paginated } from 'src/admin/lib/api-client';

import { api } from 'src/admin/lib/api-client';

import type { ListQuery } from './query-utils';
import type { CustomerRef } from './order-service';

// ----------------------------------------------------------------------

export type ApiAddress = {
  _id: string;
  customer_id: string | CustomerRef;
  label: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  phone: string;
  is_default: boolean;
  createdAt: string;
};

export type ApiCustomer = CustomerRef & {
  is_verified: boolean;
  status: boolean;
  orders_count: number;
  total_spent: number;
  last_order_at: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiCustomerDetail = ApiCustomer & { addresses: ApiAddress[] };

export type CustomerListParams = ListQuery & { status?: boolean };

// ----------------------------------------------------------------------

export const customerService = {
  list: (params: CustomerListParams = {}) =>
    api.get<Paginated<ApiCustomer>>('/customers', { params }),

  get: (id: string) => api.get<ApiCustomerDetail>(`/customers/${id}`),

  /** Block (false) or unblock (true); blocked customers cannot sign in or order. */
  setStatus: (id: string, status: boolean) =>
    api.put<ApiCustomer>(`/customers/${id}/status`, { status }),

  addresses: (params: ListQuery & { customer_id?: string } = {}) =>
    api.get<Paginated<ApiAddress>>('/addresses/admin', { params }),
};

export function formatAddress(
  a: Pick<ApiAddress, 'line1' | 'line2' | 'city' | 'state' | 'pincode'> & { country?: string }
) {
  return [a.line1, a.line2, `${a.city}, ${a.state} ${a.pincode}`, a.country]
    .filter(Boolean)
    .join(', ');
}
