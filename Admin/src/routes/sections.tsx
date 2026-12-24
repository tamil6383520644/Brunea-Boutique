import type { RouteObject } from 'react-router';

import { lazy, Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { varAlpha } from 'minimal-shared/utils';

import Box from '@mui/material/Box';
import LinearProgress, { linearProgressClasses } from '@mui/material/LinearProgress';

import { AuthLayout } from 'src/layouts/auth';
import { DashboardLayout } from 'src/layouts/dashboard';
import { RoleGuard, AuthGuard, GuestGuard } from 'src/auth';

// ----------------------------------------------------------------------

export const DashboardPage = lazy(() => import('src/pages/dashboard'));
export const UserPage = lazy(() => import('src/pages/user'));
export const SignInPage = lazy(() => import('src/pages/sign-in'));
export const ProductsPage = lazy(() => import('src/pages/products'));
export const ProductDetailsPage = lazy(() => import('src/pages/product-details'));
export const CategoriesPage = lazy(() => import('src/pages/categories'));
export const CollectionsPage = lazy(() => import('src/pages/collections'));
export const MaterialsPage = lazy(() => import('src/pages/materials'));
export const CouponsPage = lazy(() => import('src/pages/coupons'));
export const CouponUsagePage = lazy(() => import('src/pages/coupon-usage'));
export const OrdersPage = lazy(() => import('src/pages/orders'));
export const OrderDetailsPage = lazy(() => import('src/pages/order-details'));
export const OrderHistoryPage = lazy(() => import('src/pages/order-history'));
export const ReviewsPage = lazy(() => import('src/pages/reviews'));
export const CustomersPage = lazy(() => import('src/pages/customers'));
export const CustomerDetailsPage = lazy(() => import('src/pages/customer-details'));
export const AddressesPage = lazy(() => import('src/pages/addresses'));
export const WishlistsPage = lazy(() => import('src/pages/wishlists'));
export const CartsPage = lazy(() => import('src/pages/carts'));
export const ContactMessagesPage = lazy(() => import('src/pages/contact-messages'));
export const TestimonialsPage = lazy(() => import('src/pages/testimonials'));
export const PreRegisterItemsPage = lazy(() => import('src/pages/pre-register-items'));
export const PreRegisterItemDetailsPage = lazy(() => import('src/pages/pre-register-item-details'));
export const PreRegistrationsPage = lazy(() => import('src/pages/pre-registrations'));

export const OrderInvoicePage = lazy(() => import('src/sections/order/Invoicebill'));
export const Page404 = lazy(() => import('src/pages/page-not-found'));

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
      { path: 'pre-register-items/:id', element: <PreRegisterItemDetailsPage /> },
      { path: 'pre-registrations', element: <PreRegistrationsPage /> },
    ],
  },
  // Invoice without Sidebar and Navbar
  {
    path: 'orders/:id/invoice',
    element: (
      <AuthGuard>
        <Suspense fallback={renderFallback()}>
          <OrderInvoicePage />
        </Suspense>
      </AuthGuard>
    ),
  },
  {
    path: 'sign-in',
    element: (
      <GuestGuard>
        <AuthLayout>
          <SignInPage />
        </AuthLayout>
      </GuestGuard>
    ),
  },
  {
    path: '404',
    element: <Page404 />,
  },
  { path: '*', element: <Page404 /> },
];
