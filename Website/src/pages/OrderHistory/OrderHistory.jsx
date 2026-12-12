import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import SEO from '../../components/common/SEO';
import Reveal from '../../components/common/Reveal';
import {
  EmptyState,
  ErrorState,
  LoadingSpinner,
  ConfirmDialog,
} from '../../components/common/StateComponents';
import OrderStatusBadge, { statusLabel } from '../../components/account/OrderStatusBadge';
import { formatAddress } from '../../components/account/AddressForm';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import { orderApi, reviewApi, PAYMENT_MODES, paymentModeLabel } from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';

const STATUSES = [
  'placed',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'returned',
];
const CANCELLABLE = ['placed', 'confirmed'];

const formatDate = (d, withTime = false) =>
  new Date(d).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime && { hour: 'numeric', minute: '2-digit' }),
  });

function ReviewForm({ line, onSubmit, onCancel }) {
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return toast.error('Please write a few words about the item');
    setSaving(true);
    await onSubmit({ rating, title: title.trim() || undefined, comment: comment.trim() });
    setSaving(false);
  };

  return (
    <form
      onSubmit={submit}
      className="mt-2 p-3 rounded-3"
      style={{ border: '1px solid var(--border-color)' }}
    >
      <p className="small fw-semibold mb-2">Review: {line.title_name}</p>
      <div className="mb-2" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className="btn btn-sm p-0 me-1"
            onClick={() => setRating(n)}
            aria-label={`${n} star${n > 1 ? 's' : ''}`}
            aria-pressed={rating === n}
          >
            <i
              className={`bi ${n <= rating ? 'bi-star-fill' : 'bi-star'}`}
              style={{ color: 'var(--gold)', fontSize: '1.2rem' }}
            ></i>
          </button>
        ))}
      </div>
      <input
        className="form-control form-control-sm mb-2"
        placeholder="Title (optional)"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <textarea
        className="form-control form-control-sm mb-2"
        rows={3}
        placeholder="What did you like or dislike?"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />
      <div className="d-flex gap-2">
        <button type="submit" className="btn btn-sm btn-boutique-primary" disabled={saving}>
          {saving ? 'Submitting...' : 'Submit Review'}
        </button>
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function PaymentForm({ order, payment, token, onDone }) {
  const [mode, setMode] = useState(payment?.mode_of_payment ?? 1);
  const [ref, setRef] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await orderApi.pay(token, order._id, { mode, transactionRef: ref.trim() });
      toast.success("Payment details sent. We'll confirm once it's verified.");
      onDone();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="d-flex flex-wrap gap-2 align-items-end mt-2">
      <div>
        <label className="form-label small mb-1">Payment method</label>
        <select
          className="form-select form-select-sm"
          value={mode}
          onChange={(e) => setMode(Number(e.target.value))}
        >
          {PAYMENT_MODES.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </div>
      {mode !== 0 && (
        <div className="flex-grow-1">
          <label className="form-label small mb-1">Transaction reference</label>
          <input
            className="form-control form-control-sm"
            value={ref}
            onChange={(e) => setRef(e.target.value)}
            placeholder="UPI ID / UTR number"
          />
        </div>
      )}
      <button type="submit" className="btn btn-sm btn-boutique-dark" disabled={saving}>
        {saving ? 'Sending...' : 'Update Payment'}
      </button>
    </form>
  );
}

function OrderDetails({ order, token }) {
  const details = useApi(
    () =>
      Promise.all([
        orderApi.get(token, order._id),
        orderApi.history(token, order._id),
        reviewApi.mine(token, order._id),
      ]),
    [order._id, order.order_status]
  );
  const [reviewing, setReviewing] = useState(null);

  if (details.loading) return <LoadingSpinner label="Loading order details..." />;
  if (details.error) return <ErrorState message={details.error.message} />;

  const [full, history, reviews] = details.data;
  const payment = full.payment_id;
  const delivery = full.delivery_id;
  const reviewed = new Map(reviews.map((r) => [r.order_item_id, r]));
  const canPay =
    payment &&
    ['pending', 'failed'].includes(payment.status) &&
    !['cancelled', 'returned'].includes(full.order_status);

  const submitReview = async (line, values) => {
    try {
      await reviewApi.create(token, { order_id: full._id, order_item_id: line._id, ...values });
      toast.success('Thank you for your review!');
      setReviewing(null);
      details.reload();
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <div className="mt-3 pt-3 border-top" style={{ borderColor: 'var(--border-color)' }}>
      <div className="row g-4">
        <div className="col-md-6">
          <h6 className="small text-uppercase text-muted">Items</h6>
          {full.items.map((line) => {
            const review = reviewed.get(line._id);
            return (
              <div key={line._id} className="mb-3 small">
                <div className="d-flex justify-content-between">
                  <Link to={`/product/${line.item_id}`}>{line.title_name}</Link>
                  <span>{formatCurrency(line.line_subtotal)}</span>
                </div>
                <div className="text-muted">
                  {[
                    line.color,
                    line.size,
                    `Qty ${line.qty}`,
                    formatCurrency(line.selling_price_at_order) + ' each',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
                {line.delivered &&
                  (review ? (
                    <div className="text-muted">
                      <i className="bi bi-star-fill me-1" style={{ color: 'var(--gold)' }}></i>
                      You rated this {review.rating}/5
                      {review.status !== 'approved' &&
                        ` (${review.status === 'pending' ? 'awaiting approval' : 'not published'})`}
                    </div>
                  ) : reviewing === line._id ? (
                    <ReviewForm
                      line={line}
                      onSubmit={(v) => submitReview(line, v)}
                      onCancel={() => setReviewing(null)}
                    />
                  ) : (
                    <button
                      className="btn btn-link btn-sm p-0"
                      onClick={() => setReviewing(line._id)}
                    >
                      <i className="bi bi-pencil-square me-1"></i>Write a review
                    </button>
                  ))}
              </div>
            );
          })}

          <h6 className="small text-uppercase text-muted mt-4">Price Details</h6>
          <div className="small">
            <div className="d-flex justify-content-between">
              <span>Items</span>
              <span>{formatCurrency(full.items_subtotal)}</span>
            </div>
            {full.coupon_discount_amount > 0 && (
              <div className="d-flex justify-content-between text-success">
                <span>Coupon {full.coupon_code}</span>
                <span>-{formatCurrency(full.coupon_discount_amount)}</span>
              </div>
            )}
            <div className="d-flex justify-content-between">
              <span>Shipping</span>
              <span>{full.shipping_fee ? formatCurrency(full.shipping_fee) : 'Free'}</span>
            </div>
            <div className="d-flex justify-content-between fw-bold border-top pt-1 mt-1">
              <span>Total</span>
              <span>{formatCurrency(full.grand_total)}</span>
            </div>
            <div className="text-muted">
              Includes GST of {formatCurrency(full.total_tax_amount)}
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <h6 className="small text-uppercase text-muted">Delivery Address</h6>
          <p className="small mb-3">
            {full.shipping_address.name}
            <br />
            {formatAddress(full.shipping_address)}
            <br />
            Phone: {full.shipping_address.phone}
          </p>

          <h6 className="small text-uppercase text-muted">Payment</h6>
          <p className="small mb-1">
            {paymentModeLabel(payment?.mode_of_payment)}{' '}
            <OrderStatusBadge status={payment?.status} />
            {payment?.transaction_ref && (
              <span className="d-block text-muted">Ref: {payment.transaction_ref}</span>
            )}
          </p>
          {canPay && payment.mode_of_payment !== 0 && (
            <>
              <p className="small text-secondary mb-0">
                {payment.status === 'failed'
                  ? 'Your last payment attempt failed. Please pay again and share the new reference.'
                  : 'Already paid? Share the transaction reference so we can confirm faster.'}
              </p>
              <PaymentForm order={full} payment={payment} token={token} onDone={details.reload} />
            </>
          )}

          {delivery && (delivery.courier_name || delivery.tracking_id) && (
            <>
              <h6 className="small text-uppercase text-muted mt-3">Shipment</h6>
              <p className="small mb-3">
                {delivery.courier_name}{' '}
                {delivery.tracking_id && (
                  <>
                    · Tracking <strong>{delivery.tracking_id}</strong>
                  </>
                )}
                {delivery.estimated_delivery_date && !delivery.delivered_at && (
                  <span className="d-block text-muted">
                    Expected by {formatDate(delivery.estimated_delivery_date)}
                  </span>
                )}
                {delivery.delivered_at && (
                  <span className="d-block text-muted">
                    Delivered on {formatDate(delivery.delivered_at)}
                  </span>
                )}
              </p>
            </>
          )}

          <h6 className="small text-uppercase text-muted mt-3">Timeline</h6>
          <ul className="list-unstyled small mb-0">
            {history.map((h) => (
              <li key={h._id} className="mb-2 d-flex gap-2">
                <i
                  className="bi bi-circle-fill"
                  style={{ fontSize: '0.5rem', color: 'var(--gold)', marginTop: 6 }}
                ></i>
                <span>
                  <strong>{statusLabel(h.status)}</strong>
                  {h.note && <span className="text-secondary"> — {h.note}</span>}
                  <span className="d-block text-muted">{formatDate(h.updated_at, true)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function OrderHistory() {
  const { token, isAuthenticated, checking } = useAuth();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  const orders = useApi(
    () => (token ? orderApi.mine(token, { status, page, limit: 10 }) : Promise.resolve(null)),
    [token, status, page]
  );

  if (checking) return null;
  if (!isAuthenticated) return <Navigate to="/login?redirect=/orders" replace />;

  const cancelOrder = async () => {
    const order = cancelTarget;
    setCancelTarget(null);
    try {
      const updated = await orderApi.cancel(token, order._id, cancelReason.trim() || undefined);
      orders.setData((d) => ({
        ...d,
        data: d.data.map((o) => (o._id === updated._id ? updated : o)),
      }));
      toast.success(`Order ${order.order_number} cancelled`);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setCancelReason('');
    }
  };

  const list = orders.data?.data ?? [];
  const pages = orders.data?.pagination.pages ?? 1;

  return (
    <>
      <SEO
        title="Order History"
        description="View your past orders at BRUNEA."
        robots="noindex, follow"
      />
      <div className="container section-padding-sm" style={{ paddingTop: '2rem' }}>
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
          <h1 className="section-title mb-0">
            Order <em>History</em>
          </h1>
          <select
            className="form-select form-select-sm w-auto"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
          >
            <option value="">All orders</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
        </div>

        {orders.loading ? (
          <LoadingSpinner label="Loading your orders..." />
        ) : orders.error ? (
          <ErrorState message={orders.error.message} />
        ) : list.length === 0 ? (
          <EmptyState
            icon="bi-box-seam"
            title={status ? `No ${statusLabel(status).toLowerCase()} orders` : 'No orders yet'}
            message="Your placed orders will appear here."
          />
        ) : (
          <div className="d-flex flex-column gap-3">
            {list.map((order, idx) => (
              <Reveal
                key={order._id}
                className="card-surface p-4"
                style={{ transitionDelay: `${idx * 0.05}s` }}
              >
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                  <div>
                    <h6 className="mb-1">{order.order_number}</h6>
                    <p className="text-muted small mb-0">Placed on {formatDate(order.createdAt)}</p>
                  </div>
                  <OrderStatusBadge status={order.order_status} />
                </div>
                <div className="border-top pt-3" style={{ borderColor: 'var(--border-color)' }}>
                  {order.items.map((item) => (
                    <div key={item._id} className="d-flex justify-content-between small mb-1">
                      <span>
                        {item.title_name} × {item.qty}
                        {(item.color || item.size) && (
                          <span className="text-muted">
                            {' '}
                            ({[item.color, item.size].filter(Boolean).join(' / ')})
                          </span>
                        )}
                      </span>
                      <span>{formatCurrency(item.line_subtotal)}</span>
                    </div>
                  ))}
                </div>
                <div
                  className="d-flex justify-content-between fw-bold mt-2 pt-2 border-top"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <span>Total</span>
                  <span>{formatCurrency(order.grand_total)}</span>
                </div>

                <div className="d-flex gap-2 mt-3 flex-wrap">
                  <button
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => setOpenId(openId === order._id ? null : order._id)}
                    aria-expanded={openId === order._id}
                  >
                    {openId === order._id ? 'Hide details' : 'View details'}
                  </button>
                  {CANCELLABLE.includes(order.order_status) && (
                    <button
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => setCancelTarget(order)}
                    >
                      Cancel order
                    </button>
                  )}
                </div>

                {openId === order._id && <OrderDetails order={order} token={token} />}
              </Reveal>
            ))}

            {pages > 1 && (
              <div className="d-flex justify-content-center align-items-center gap-3 mt-2">
                <button
                  className="btn btn-sm btn-outline-secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </button>
                <span className="small text-muted">
                  Page {page} of {pages}
                </span>
                <button
                  className="btn btn-sm btn-outline-secondary"
                  disabled={page >= pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        show={!!cancelTarget}
        title={`Cancel order ${cancelTarget?.order_number ?? ''}?`}
        message={
          <>
            Items go back to stock and any coupon you used can be used again.
            <input
              className="form-control form-control-sm mt-3"
              placeholder="Reason (optional)"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
          </>
        }
        confirmLabel="Cancel Order"
        danger
        onCancel={() => setCancelTarget(null)}
        onConfirm={cancelOrder}
      />
    </>
  );
}
