import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'bootstrap/dist/css/bootstrap.min.css';

import { ThemeProvider } from './context/ThemeContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { AuthProvider } from './context/AuthContext';

import MainLayout from './components/layout/MainLayout';
import ScrollToTop from './components/common/ScrollToTop';
import { LoadingSpinner } from './components/common/StateComponents';

import './styles/variables.css';
import './styles/global.css';
import './styles/animations.css';
import './styles/responsive.css';

// Lazy-loaded pages for performance (code-splitting non-critical routes)
const Home = lazy(() => import('./pages/Home/Home'));
const About = lazy(() => import('./pages/About/About'));
const Collections = lazy(() => import('./pages/Collections/Collections'));
const NewArrivals = lazy(() => import('./pages/NewArrivals/NewArrivals'));
const ProductDetails = lazy(() => import('./pages/ProductDetails/ProductDetails'));
const Cart = lazy(() => import('./pages/Cart/Cart'));
const Checkout = lazy(() => import('./pages/Checkout/Checkout'));
const Login = lazy(() => import('./pages/Login/Login'));
const Register = lazy(() => import('./pages/Register/Register'));
const Profile = lazy(() => import('./pages/Profile/Profile'));
const Wishlist = lazy(() => import('./pages/Wishlist/Wishlist'));
const OrderHistory = lazy(() => import('./pages/OrderHistory/OrderHistory'));
const Contact = lazy(() => import('./pages/Contact/Contact'));
const FAQ = lazy(() => import('./pages/FAQ/FAQ'));
const Offers = lazy(() => import('./pages/Offers/Offers'));
const Lookbook = lazy(() => import('./pages/Lookbook/Lookbook'));
const Testimonials = lazy(() => import('./pages/Testimonials/Testimonials'));
const PreRegister = lazy(() => import('./pages/PreRegister/PreRegister'));
const PreRegisterDetails = lazy(() => import('./pages/PreRegister/PreRegisterDetails'));
const ResetPassword = lazy(() => import('./pages/ResetPassword/ResetPassword'));
const ForgotPassword = lazy(() =>
  import('./pages/ResetPassword/ResetPassword').then((m) => ({ default: m.ForgotPassword }))
);

function NotFound() {
  return (
    <div className="container text-center" style={{ padding: '6rem 1rem' }}>
      <h1 className="section-title">404</h1>
      <p className="text-secondary mb-4">The page you're looking for doesn't exist.</p>
      <a href="/" className="btn-boutique-primary">
        <span>Back to Home</span>
      </a>
    </div>
  );
}

function withMainLayout(Component) {
  return (
    <MainLayout>
      <Component />
    </MainLayout>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <BrowserRouter>
              <ScrollToTop />
              <Suspense fallback={<LoadingSpinner label="Loading page..." />}>
                <Routes>
                  {/* Storefront routes */}
                  <Route path="/" element={withMainLayout(Home)} />
                  <Route path="/about" element={withMainLayout(About)} />
                  <Route path="/collections" element={withMainLayout(Collections)} />
                  <Route path="/new-arrivals" element={withMainLayout(NewArrivals)} />
                  <Route path="/product/:id" element={withMainLayout(ProductDetails)} />
                  <Route path="/cart" element={withMainLayout(Cart)} />
                  <Route path="/checkout" element={withMainLayout(Checkout)} />
                  <Route path="/login" element={withMainLayout(Login)} />
                  <Route path="/register" element={withMainLayout(Register)} />
                  <Route path="/profile" element={withMainLayout(Profile)} />
                  <Route path="/wishlist" element={withMainLayout(Wishlist)} />
                  <Route path="/orders" element={withMainLayout(OrderHistory)} />
                  <Route path="/contact" element={withMainLayout(Contact)} />
                  <Route path="/faq" element={withMainLayout(FAQ)} />
                  <Route path="/offers" element={withMainLayout(Offers)} />
                  <Route path="/lookbook" element={withMainLayout(Lookbook)} />
                  <Route path="/testimonials" element={withMainLayout(Testimonials)} />
                  <Route path="/pre-register" element={withMainLayout(PreRegister)} />
                  <Route path="/pre-register/:id" element={withMainLayout(PreRegisterDetails)} />

                  <Route path="/forgot-password" element={withMainLayout(ForgotPassword)} />
                  <Route path="/reset-password" element={withMainLayout(ResetPassword)} />

                  {/* /admin/* is the admin panel: its own page of this project (admin/index.html), not a route here. */}

                  <Route path="*" element={withMainLayout(NotFound)} />
                </Routes>
              </Suspense>
              <ToastContainer position="bottom-right" autoClose={3000} theme="colored" />
            </BrowserRouter>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
