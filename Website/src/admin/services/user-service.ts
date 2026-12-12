import type { Paginated } from 'src/admin/lib/api-client';

import { api } from 'src/admin/lib/api-client';

import type { ListQuery } from './query-utils';

// ----------------------------------------------------------------------

export type UserRole = 'admin' | 'staff';

export type ApiUser = {
  _id: string;
  name: string;
  email: string;
  mobile: string;
  role: UserRole;
  status: boolean;
  createdAt: string;
  updatedAt: string;
};

export type LoginPayload = { email?: string; mobile?: string; password: string };

export type UserListParams = ListQuery & {
  role?: UserRole;
  status?: boolean;
};

export type UserPayload = Partial<
  Pick<ApiUser, 'name' | 'email' | 'mobile' | 'role' | 'status'>
> & {
  password?: string;
};

// ----------------------------------------------------------------------

export const userService = {
  login: (payload: LoginPayload) =>
    api.post<{ user: ApiUser; token: string }>('/users/login', payload, { skipAuth: true }),

  me: () => api.get<ApiUser>('/users/me'),

  list: (params: UserListParams = {}) => api.get<Paginated<ApiUser>>('/users', { params }),

  get: (id: string) => api.get<ApiUser>(`/users/${id}`),

  create: (payload: UserPayload) => api.post<ApiUser>('/users', payload),

  update: (id: string, payload: UserPayload) => api.put<ApiUser>(`/users/${id}`, payload),

  /** The backend deactivates rather than deletes. */
  deactivate: (id: string) => api.delete<{ message: string; user: ApiUser }>(`/users/${id}`),
};
