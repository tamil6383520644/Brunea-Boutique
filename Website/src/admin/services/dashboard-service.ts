import { api } from 'src/admin/lib/api-client';

import type { OrderStatus } from './order-service';

// ----------------------------------------------------------------------

export type DashboardRange = '7d' | '30d' | '90d' | '12m';

export const DASHBOARD_RANGES: { value: DashboardRange; label: string; previous: string }[] = [
  { value: '7d', label: '7 days', previous: 'previous 7 days' },
  { value: '30d', label: '30 days', previous: 'previous 30 days' },
  { value: '90d', label: '90 days', previous: 'previous 90 days' },
  { value: '12m', label: '12 months', previous: 'previous 12 months' },
];

type Kpi = { value: number; change: number; series: number[] };

export type DashboardData = {
  range: {
    key: DashboardRange;
    bucket: 'day' | 'month';
    from: string;
    to: string;
    /** YYYY-MM-DD (day buckets) or YYYY-MM (month buckets) */
    labels: string[];
    time_zone: string;
  };
  kpis: { revenue: Kpi; orders: Kpi; customers: Kpi; avg_order_value: Kpi };
  orders_by_status: Record<OrderStatus, number>;
  payment_modes: { mode: number; count: number; amount: number }[];
  top_products: { item_id: string; title_name: string; qty: number; revenue: number }[];
  category_sales: { category: string; qty: number; revenue: number }[];
  recent_orders: {
    _id: string;
    order_number: string;
    customer_name: string | null;
    items: number;
    grand_total: number;
    order_status: OrderStatus;
    createdAt: string;
  }[];
  low_stock: {
    threshold: number;
    total: number;
    items: {
      item_id: string;
      title_name: string;
      color: string;
      size: string;
      stock: number;
      image?: string;
    }[];
  };
  attention: {
    pending_payments: number;
    orders_to_ship: number;
    pending_reviews: number;
    low_stock: number;
  };
};

export const dashboardService = {
  get: (range: DashboardRange) => api.get<DashboardData>('/dashboard', { params: { range } }),
};
