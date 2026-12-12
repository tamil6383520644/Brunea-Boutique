import type { RouteObject } from 'react-router';

import { lazy, Suspense } from 'react';
import { varAlpha } from 'minimal-shared/utils';
import { Outlet, Navigate } from 'react-router-dom';

import Box from '@mui/material/Box';
import LinearProgress, { linearProgressClasses } from '@mui/material/LinearProgress';

import { AuthLayout } from 'src/admin/layouts/auth';
import { DashboardLayout } from 'src/admin/layouts/dashboard';
import { RoleGuard, AuthGuard, GuestGuard } from 'src/admin/auth';

// ----------------------------------------------------------------------

export const DashboardPage = lazy(() => import('src/admin/pages/dashboard'));
export const UserPage = lazy(() => import('src/admin/pages/user'));
export const SignInPage = lazy(() => import('src/admin/pages/sign-in'));
export const ProductsPage = lazy(() => import('src/admin/pages/products'));
export const ProductDetailsPage = lazy(() => import('src/admin/pages/product-details'));
export const CategoriesPage = lazy(() => import('src/admin/pages/categories'));
export const CollectionsPage = lazy(() => import('src/admin/pages/collections'));
export const MaterialsPage = lazy(() => import('src/admin/pages/materials'));
export const CouponsPage = lazy(() => import('src/admin/pages/coupons'));
export const CouponUsagePage = lazy(() => import('src/admin/pages/coupon-usage'));
export const OrdersPage = lazy(() => import('src/admin/pages/orders'));
export const OrderDetailsPage = lazy(() => import('src/admin/pages/order-details'));
export const OrderHistoryPage = lazy(() => import('src/admin/pages/order-history'));
export const ReviewsPage = lazy(() => import('src/admin/pages/reviews'));
export const CustomersPage = lazy(() => import('src/admin/pages/customers'));
export const CustomerDetailsPage = lazy(() => import('src/admin/pages/customer-details'));
export const AddressesPage = lazy(() => import('src/admin/pages/addresses'));
export const WishlistsPage = lazy(() => import('src/admin/pages/wishlists'));
export const CartsPage = lazy(() => import('src/admin/pages/carts'));
export const ContactMessagesPage = lazy(() => import('src/admin/pages/contact-messages'));
export const TestimonialsPage = lazy(() => import('src/admin/pages/testimonials'));
export const PreRegisterItemsPage = lazy(() => import('src/admin/pages/pre-register-items'));
export const PreRegistrationsPage = lazy(() => import('src/admin/pages/pre-registrations'));
export const Page404 = lazy(() => import('src/admin/pages/page-not-found'));

const renderFallback = () => (
  <Box
    sx={{
      display: 'flex',
      flex: '1 1 auto',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <LinearProgress
      sx={{
        width: 1,
        maxWidth: 320,
        bgcolor: (theme) => varAlpha(theme.vars.palette.text.primaryChannel, 0.16),
        [`& .${linearProgressClasses.bar}`]: { bgcolor: 'text.primary' },
      }}
    />
  </Box>
);

export const routesSection: RouteObject[] = [
  {
    element: (
      <AuthGuard>
        <DashboardLayout>
          <Suspense fallback={renderFallback()}>
            <Outlet />
          </Suspense>
        </DashboardLayout>
      </AuthGuard>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'dashboard', element: <Navigate to="/" replace /> },
      {
        path: 'user',
        element: (
          <RoleGuard roles={['admin']}>
            <UserPage />
          </RoleGuard>
        ),
      },
      { path: 'products', element: <ProductsPage /> },
      { path: 'products/:id', element: <ProductDetailsPage /> },
      { path: 'categories', element: <CategoriesPage /> },
      { path: 'collections', element: <CollectionsPage /> },
      { path: 'materials', element: <MaterialsPage /> },
      { path: 'coupons', element: <CouponsPage /> },
      { path: 'coupon-usage', element: <CouponUsagePage /> },
      { path: 'orders', element: <OrdersPage /> },
      { path: 'orders/:id', element: <OrderDetailsPage /> },
      { path: 'order-history', element: <OrderHistoryPage /> },
      { path: 'reviews', element: <ReviewsPage /> },
      { path: 'customers', element: <CustomersPage /> },
      { path: 'customers/:id', element: <CustomerDetailsPage /> },
      { path: 'addresses', element: <AddressesPage /> },
      { path: 'wishlists', element: <WishlistsPage /> },
      { path: 'carts', element: <CartsPage /> },
      { path: 'contact-messages', element: <ContactMessagesPage /> },
      { path: 'testimonials', element: <TestimonialsPage /> },
      { path: 'pre-register-items', element: <PreRegisterItemsPage /> },
      { path: 'pre-registrations', element: <PreRegistrationsPage /> },
    ],
  },
  // The admin panel is served under /admin (see main.tsx), so this is /admin/login.
  {
    path: 'login',
    element: (
      <GuestGuard>
        <AuthLayout>
          <SignInPage />
        </AuthLayout>
      </GuestGuard>
    ),
  },
  // Old address of the login page.
  { path: 'sign-in', element: <Navigate to="/login" replace /> },
  {
    path: '404',
    element: <Page404 />,
  },
  { path: '*', element: <Page404 /> },
];
