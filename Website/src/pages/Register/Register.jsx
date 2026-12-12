import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import Reveal from '../../components/common/Reveal';
import { useAuth } from '../../context/AuthContext';

export default function Register() {
  const { register, isAuthenticated, checking } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = /^\/(?!\/)/.test(searchParams.get('redirect') || '')
    ? searchParams.get('redirect')
    : '/profile';
  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const passwordsMismatch = !!form.confirmPassword && form.password !== form.confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || form.password !== form.confirmPassword) return;
    setSubmitting(true);
    const ok = await register(form);
    setSubmitting(false);
    if (ok) navigate(redirect, { replace: true });
  };

  // Signed-in customers don't need this page.
  if (checking) return null;
  if (isAuthenticated) return <Navigate to={redirect} replace />;

  return (
    <>
      <SEO
        title="Create Account"
        description="Create your BRUNEA account for a personalized shopping experience."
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
                    Create Account
                  </h2>
                  <p className="text-secondary small">Join the BRUNEA family</p>
                </div>
                <form onSubmit={handleSubmit}>
                  <div className="mb-3">
                    <label className="form-label small">Full Name</label>
                    <input
                      className="form-control"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small">Email Address</label>
                    <input
                      type="email"
                      className="form-control"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small">Mobile Number</label>
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      className="form-control"
                      required
                      pattern="[0-9+ ]{10,15}"
                      title="10-digit mobile number"
                      placeholder="98765 43210"
                      value={form.mobile}
                      onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label small">Password</label>
                    <input
                      type="password"
                      className="form-control"
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                  </div>
                  <div className="mb-4">
                    <label className="form-label small">Confirm Password</label>
                    <input
                      type="password"
                      className="form-control"
                      required
                      autoComplete="new-password"
                      value={form.confirmPassword}
                      onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    />
                    {passwordsMismatch && (
                      <div className="text-danger small mt-1">Passwords do not match</div>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="btn-boutique-primary w-100 mb-3"
                    disabled={submitting || passwordsMismatch}
                  >
                    <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
                  </button>
                  <p className="text-center small text-secondary mb-0">
                    Already have an account?{' '}
                    <Link to="/login" style={{ color: 'var(--gold-deep)', fontWeight: 600 }}>
                      Sign In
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
