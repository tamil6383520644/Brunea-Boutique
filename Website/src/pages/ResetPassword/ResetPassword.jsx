import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import SEO from '../../components/common/SEO';
import Reveal from '../../components/common/Reveal';
import { useAuth } from '../../context/AuthContext';
import { customerApi } from '../../services/api';

function Card({ title, subtitle, children }) {
  return (
    <div className="container section-padding" style={{ paddingTop: '3rem' }}>
      <div className="row justify-content-center">
        <div className="col-md-6 col-lg-5">
          <Reveal variant="scale">
            <div className="card-surface card-shadow p-4 p-md-5">
              <div className="text-center mb-4">
                <i
                  className="bi bi-key"
                  style={{ fontSize: '2rem', color: 'var(--gold-deep)' }}
                ></i>
                <h2 className="mt-2 mb-1" style={{ fontSize: '1.7rem' }}>
                  {title}
                </h2>
                <p className="text-secondary small">{subtitle}</p>
              </div>
              {children}
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}

/** /forgot-password — emails a reset link (the backend prints it to its console in development). */
export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { message } = await customerApi.forgotPassword(email.trim());
      setSent(message);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SEO
        title="Forgot Password"
        description="Reset your BRUNEA account password."
        robots="noindex, follow"
      />
      <Card title="Forgot Password" subtitle="We'll email you a link to choose a new password">
        {sent ? (
          <>
            <p className="small text-center">{sent}</p>
            <Link to="/login" className="btn-boutique-primary w-100 text-center d-block">
              Back to Sign In
            </Link>
          </>
        ) : (
          <form onSubmit={submit}>
            <label className="form-label small" htmlFor="fp-email">
              Email Address
            </label>
            <input
              id="fp-email"
              type="email"
              className="form-control mb-4"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <button type="submit" className="btn-boutique-primary w-100 mb-3" disabled={submitting}>
              {submitting ? 'Sending...' : 'Send Reset Link'}
            </button>
            <p className="text-center small mb-0">
              <Link to="/login">Back to Sign In</Link>
            </p>
          </form>
        )}
      </Card>
    </>
  );
}

/** /reset-password?token=… — the link from the reset email. Signs the customer in on success. */
export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const { startSession } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [submitting, setSubmitting] = useState(false);

  if (!token) return <Navigate to="/forgot-password" replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return toast.error('Passwords do not match');
    setSubmitting(true);
    try {
      const res = await customerApi.resetPassword({
        token,
        password: form.password,
        confirmPassword: form.confirm,
      });
      startSession(res.customer, res.token);
      toast.success(res.message);
      navigate('/profile', { replace: true });
    } catch (error) {
      toast.error(error.message);
      setSubmitting(false);
    }
  };

  return (
    <>
      <SEO
        title="Reset Password"
        description="Choose a new password for your BRUNEA account."
        robots="noindex, nofollow"
      />
      <Card title="Choose a New Password" subtitle="At least 6 characters">
        <form onSubmit={submit}>
          <label className="form-label small" htmlFor="rp-new">
            New Password
          </label>
          <input
            id="rp-new"
            type="password"
            className="form-control mb-3"
            required
            minLength={6}
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <label className="form-label small" htmlFor="rp-confirm">
            Confirm Password
          </label>
          <input
            id="rp-confirm"
            type="password"
            className="form-control mb-4"
            required
            autoComplete="new-password"
            value={form.confirm}
            onChange={(e) => setForm({ ...form, confirm: e.target.value })}
          />
          <button type="submit" className="btn-boutique-primary w-100 mb-3" disabled={submitting}>
            {submitting ? 'Saving...' : 'Reset Password'}
          </button>
          <p className="text-center small mb-0">
            Link expired? <Link to="/forgot-password">Request a new one</Link>
          </p>
        </form>
      </Card>
    </>
  );
}
