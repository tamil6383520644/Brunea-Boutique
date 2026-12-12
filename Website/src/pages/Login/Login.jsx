import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import Reveal from '../../components/common/Reveal';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
  const { login, isAuthenticated, checking } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // Only same-site paths, so the link can't send people elsewhere.
  const redirect = /^\/(?!\/)/.test(searchParams.get('redirect') || '')
    ? searchParams.get('redirect')
    : '/profile';
  const [form, setForm] = useState({ email: '', password: '', remember: true });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    const ok = await login(form);
    setSubmitting(false);
    if (ok) navigate(redirect, { replace: true });
  };

  // Signed-in customers don't need this page.
  if (checking) return null;
  if (isAuthenticated) return <Navigate to={redirect} replace />;

  return (
    <>
      <SEO
        title="Login"
        description="Login to your BRUNEA account to track orders and manage your wishlist."
        robots="noindex, follow"
      />
      <div className="container section-padding" style={{ paddingTop: '3rem' }}>
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5">
            <Reveal variant="scale">
              <div className="card-surface card-shadow p-4 p-md-5">
                <div className="text-center mb-4">
                  <i
                    className="bi bi-flower2"
                    style={{ fontSize: '2rem', color: 'var(--gold-deep)' }}
                  ></i>
                  <h2 className="mt-2 mb-1" style={{ fontSize: '1.7rem' }}>
                    Welcome Back
                  </h2>
                  <p className="text-secondary small">Sign in to continue to BRUNEA</p>
                </div>
                <form onSubmit={handleSubmit}>
                  <div className="mb-3">
                    <label className="form-label small">Email Address</label>
                    <input
                      type="email"
                      className="form-control"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="you@example.com"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small">Password</label>
                    <div className="input-group">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        className="form-control"
                        required
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        placeholder="••••••••"
                        autoComplete="current-password"
                      />
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={() => setShowPassword((s) => !s)}
                      >
                        <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                      </button>
                    </div>
                  </div>
                  <div className="d-flex justify-content-between align-items-center mb-4">
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="remember"
                        checked={form.remember}
                        onChange={(e) => setForm({ ...form, remember: e.target.checked })}
                      />
                      <label className="form-check-label small" htmlFor="remember">
                        Remember me
                      </label>
                    </div>
                    <Link to="/forgot-password" className="small">
                      Forgot password?
                    </Link>
                  </div>
                  <button
                    type="submit"
                    className="btn-boutique-primary w-100 mb-3"
                    disabled={submitting}
                  >
                    {submitting ? 'Signing in...' : 'Sign In'}
                  </button>
                  <p className="text-center small text-secondary mb-0">
                    Don't have an account?{' '}
                    <Link
                      to={
                        redirect !== '/profile'
                          ? `/register?redirect=${encodeURIComponent(redirect)}`
                          : '/register'
                      }
                      style={{ color: 'var(--gold-deep)', fontWeight: 600 }}
                    >
                      Register
                    </Link>
                  </p>
                </form>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </>
  );
}
