import React, { useEffect, useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import SEO from '../../components/common/SEO';
import Reveal from '../../components/common/Reveal';
import { ConfirmDialog, LoadingSpinner } from '../../components/common/StateComponents';
import AddressForm, { formatAddress } from '../../components/account/AddressForm';
import OrderStatusBadge from '../../components/account/OrderStatusBadge';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import { addressApi, orderApi } from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';

function AccountDetails() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({ name: user.name, email: user.email, mobile: user.mobile });
  const [saving, setSaving] = useState(false);

  useEffect(() => setForm({ name: user.name, email: user.email, mobile: user.mobile }), [user]);

  const changed =
    form.name !== user.name || form.email !== user.email || form.mobile !== user.mobile;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.mobile.trim())
      return toast.error('Name, email and mobile are required');
    setSaving(true);
    try {
      await updateProfile({
        name: form.name.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
      });
      toast.success('Profile updated');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <form className="card-surface p-4 mb-4" onSubmit={submit}>
      <h5 className="mb-3">Account Details</h5>
      <div className="row g-3">
        <div className="col-md-6">
          <label className="form-label small" htmlFor="p-name">
            Full Name
          </label>
          <input id="p-name" className="form-control" value={form.name} onChange={set('name')} />
        </div>
        <div className="col-md-6">
          <label className="form-label small" htmlFor="p-mobile">
            Mobile Number
          </label>
          <input
            id="p-mobile"
            className="form-control"
            value={form.mobile}
            onChange={set('mobile')}
            inputMode="tel"
          />
        </div>
        <div className="col-12">
          <label className="form-label small" htmlFor="p-email">
            Email{' '}
            {user.verified && (
              <span className="badge bg-success-subtle text-success ms-1">Verified</span>
            )}
          </label>
          <input
            id="p-email"
            type="email"
            className="form-control"
            value={form.email}
            onChange={set('email')}
          />
        </div>
      </div>
      <button type="submit" className="btn-boutique-primary mt-4" disabled={!changed || saving}>
        {saving ? 'Saving...' : 'Save Changes'}
      </button>
    </form>
  );
}

function ChangePassword() {
  const { updateProfile, user } = useAuth();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (form.next.length < 6) return toast.error('New password must be at least 6 characters');
    if (form.next !== form.confirm) return toast.error('New passwords do not match');
    setSaving(true);
    try {
      await updateProfile({
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        password: form.next,
        currentPassword: form.current,
      });
      toast.success('Password changed. Other devices have been signed out.');
      setForm({ current: '', next: '', confirm: '' });
    } catch (error) {
      toast.error(
        error.message === 'current_password is incorrect'
          ? 'Current password is incorrect'
          : error.message
      );
    } finally {
      setSaving(false);
    }
  };

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <form className="card-surface p-4 mb-4" onSubmit={submit}>
      <h5 className="mb-3">Change Password</h5>
      <div className="row g-3">
        <div className="col-md-4">
          <label className="form-label small" htmlFor="pw-current">
            Current Password
          </label>
          <input
            id="pw-current"
            type="password"
            className="form-control"
            value={form.current}
            onChange={set('current')}
            autoComplete="current-password"
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small" htmlFor="pw-new">
            New Password
          </label>
          <input
            id="pw-new"
            type="password"
            className="form-control"
            value={form.next}
            onChange={set('next')}
            autoComplete="new-password"
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label small" htmlFor="pw-confirm">
            Confirm New Password
          </label>
          <input
            id="pw-confirm"
            type="password"
            className="form-control"
            value={form.confirm}
            onChange={set('confirm')}
            autoComplete="new-password"
            required
          />
        </div>
      </div>
      <button
        type="submit"
        className="btn-boutique-dark mt-4"
        disabled={saving || !form.current || !form.next}
      >
        {saving ? 'Updating...' : 'Update Password'}
      </button>
    </form>
  );
}

function Addresses() {
  const { token } = useAuth();
  const addresses = useApi(() => addressApi.list(token), [token]);
  const [editing, setEditing] = useState(null); // address, or "new"
  const [deleting, setDeleting] = useState(null);

  const run = async (fn, message) => {
    try {
      await fn();
      if (message) toast.success(message);
      addresses.reload();
      return true;
    } catch (error) {
      toast.error(error.message);
      return false;
    }
  };

  const save = async (values) => {
    const ok = await run(
      () =>
        editing === 'new'
          ? addressApi.create(token, values)
          : addressApi.update(token, editing._id, values),
      editing === 'new' ? 'Address added' : 'Address updated'
    );
    if (ok) setEditing(null);
  };

  return (
    <div className="card-surface p-4 mb-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="mb-0">Saved Addresses</h5>
        {!editing && (
          <button className="btn btn-sm btn-outline-secondary" onClick={() => setEditing('new')}>
            <i className="bi bi-plus-lg me-1"></i>Add
          </button>
        )}
      </div>

      {editing && (
        <div className="p-3 mb-3 rounded-3" style={{ border: '1px solid var(--border-color)' }}>
          <AddressForm
            initial={editing === 'new' ? { is_default: !addresses.data?.length } : editing}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      {addresses.loading ? (
        <LoadingSpinner label="Loading addresses..." />
      ) : !addresses.data?.length ? (
        !editing && (
          <p className="text-secondary small mb-0">
            No saved addresses yet. You can also add one during checkout.
          </p>
        )
      ) : (
        addresses.data.map((a) => (
          <div
            key={a._id}
            className="d-flex justify-content-between gap-3 border-bottom py-3"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <div className="small">
              <strong>{a.label}</strong>
              {a.is_default && (
                <span className="badge bg-secondary-subtle text-secondary ms-2">Default</span>
              )}
              <div className="text-secondary">{formatAddress(a)}</div>
              <div className="text-muted">Phone: {a.phone}</div>
            </div>
            <div className="d-flex flex-column align-items-end gap-1 small">
              <button className="btn btn-link btn-sm p-0" onClick={() => setEditing(a)}>
                Edit
              </button>
              {!a.is_default && (
                <button
                  className="btn btn-link btn-sm p-0"
                  onClick={() =>
                    run(() => addressApi.setDefault(token, a._id), 'Default address updated')
                  }
                >
                  Make default
                </button>
              )}
              <button
                className="btn btn-link btn-sm p-0 text-danger"
                onClick={() => setDeleting(a)}
              >
                Delete
              </button>
            </div>
          </div>
        ))
      )}

      <ConfirmDialog
        show={!!deleting}
        title="Delete address?"
        message={deleting && formatAddress(deleting)}
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          const target = deleting;
          setDeleting(null);
          run(() => addressApi.remove(token, target._id), 'Address removed');
        }}
      />
    </div>
  );
}

function RecentOrders() {
  const { token } = useAuth();
  const orders = useApi(() => orderApi.mine(token, { limit: 3 }), [token]);

  return (
    <div className="card-surface p-4">
      <h5 className="mb-3">Recent Orders</h5>
      {orders.loading ? (
        <LoadingSpinner label="Loading orders..." />
      ) : !orders.data?.data.length ? (
        <p className="text-secondary small mb-0">You haven't placed any orders yet.</p>
      ) : (
        orders.data.data.map((order) => (
          <div
            key={order._id}
            className="d-flex justify-content-between align-items-center border-bottom py-2"
            style={{ borderColor: 'var(--border-color)' }}
          >
            <div>
              <p className="mb-0 fw-semibold small">{order.order_number}</p>
              <p className="mb-0 text-muted small">
                {new Date(order.createdAt).toLocaleDateString('en-IN')} ·{' '}
                {formatCurrency(order.grand_total)}
              </p>
            </div>
            <OrderStatusBadge status={order.order_status} />
          </div>
        ))
      )}
      <Link to="/orders" className="btn btn-link small p-0 mt-3">
        View all orders →
      </Link>
    </div>
  );
}

export default function Profile() {
  const { user, isAuthenticated, checking, logout } = useAuth();

  // Wait for a saved session to be confirmed before sending the visitor to Login.
  if (checking) return null;
  if (!isAuthenticated) return <Navigate to="/login?redirect=/profile" replace />;

  return (
    <>
      <SEO
        title="My Profile"
        description="Manage your BRUNEA account details."
        robots="noindex, follow"
      />
      <div className="container section-padding-sm" style={{ paddingTop: '2rem' }}>
        <div className="row g-4">
          <div className="col-lg-4">
            <Reveal variant="left">
              <div className="card-surface p-4 text-center">
                <div
                  className="rounded-circle mx-auto mb-3 d-flex align-items-center justify-content-center"
                  style={{
                    width: 90,
                    height: 90,
                    background: 'var(--gold)',
                    fontSize: '2rem',
                    fontWeight: 700,
                    color: 'var(--ink)',
                  }}
                >
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <h5 className="mb-1">{user.name}</h5>
                <p className="text-secondary small mb-3">{user.email}</p>
                <p className="text-muted small mb-3">
                  Member since{' '}
                  {new Date(user.joined).toLocaleDateString('en-IN', {
                    month: 'long',
                    year: 'numeric',
                  })}
                </p>
                <button className="btn btn-outline-danger btn-sm w-100" onClick={logout}>
                  <i className="bi bi-box-arrow-right me-1"></i> Logout
                </button>
              </div>
            </Reveal>

            <Reveal variant="left" className="mt-3">
              <div className="card-surface p-4">
                <h6 className="mb-3">Quick Links</h6>
                <div className="d-flex flex-column gap-2">
                  <Link to="/orders" className="small">
                    <i className="bi bi-box-seam me-2"></i>Order History
                  </Link>
                  <Link to="/wishlist" className="small">
                    <i className="bi bi-heart me-2"></i>My Wishlist
                  </Link>
                  <Link to="/cart" className="small">
                    <i className="bi bi-bag me-2"></i>My Cart
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>

          <div className="col-lg-8">
            <AccountDetails />
            <Addresses />
            <ChangePassword />
            <RecentOrders />
          </div>
        </div>
      </div>
    </>
  );
}
