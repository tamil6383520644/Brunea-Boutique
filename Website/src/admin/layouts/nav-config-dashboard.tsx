import { SvgColor } from 'src/admin/components/svg-color';

// ----------------------------------------------------------------------

const icon = (name: string) => <SvgColor src={`/assets/icons/navbar/${name}.svg`} />;

export type NavItem = {
  title: string;
  path: string;
  icon: React.ReactNode;
  info?: React.ReactNode;
  /** Section heading shown above the first item of each group. */
  group?: string;
  /** Only shown to these roles (all roles when omitted). */
  roles?: ('admin' | 'staff')[];
};

export const navData: NavItem[] = [
  { title: 'Dashboard', path: '/', icon: icon('ic-analytics') },

  { group: 'Sales', title: 'Orders', path: '/orders', icon: icon('ic-order') },
  { group: 'Sales', title: 'Order history', path: '/order-history', icon: icon('ic-file') },
  { group: 'Sales', title: 'Coupons', path: '/coupons', icon: icon('ic-invoice') },
  { group: 'Sales', title: 'Coupon usage', path: '/coupon-usage', icon: icon('ic-banking') },
  { group: 'Sales', title: 'Reviews', path: '/reviews', icon: icon('ic-chat') },
  { group: 'Sales', title: 'Testimonials', path: '/testimonials', icon: icon('ic-blog') },

  {
    group: 'Pre-register',
    title: 'Pre-register items',
    path: '/pre-register-items',
    icon: icon('ic-label'),
  },
  {
    group: 'Pre-register',
    title: 'Pre-registrations',
    path: '/pre-registrations',
    icon: icon('ic-file'),
  },

  { group: 'Catalog', title: 'Products', path: '/products', icon: icon('ic-product') },
  { group: 'Catalog', title: 'Categories', path: '/categories', icon: icon('ic-folder') },
  { group: 'Catalog', title: 'Collections', path: '/collections', icon: icon('ic-label') },
  { group: 'Catalog', title: 'Materials', path: '/materials', icon: icon('ic-params') },

  { group: 'Customers', title: 'Customers', path: '/customers', icon: icon('ic-user') },
  { group: 'Customers', title: 'Addresses', path: '/addresses', icon: icon('ic-tour') },
  { group: 'Customers', title: 'Wishlists', path: '/wishlists', icon: icon('ic-ecommerce') },
  { group: 'Customers', title: 'Carts', path: '/carts', icon: icon('ic-cart') },
  {
    group: 'Customers',
    title: 'Contact messages',
    path: '/contact-messages',
    icon: icon('ic-mail'),
  },

  { group: 'Admin', title: 'Staff users', path: '/user', icon: icon('ic-lock'), roles: ['admin'] },
];
