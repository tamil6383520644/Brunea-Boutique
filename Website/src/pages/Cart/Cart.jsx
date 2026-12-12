import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import SmartImage from '../../components/common/SmartImage';
import { EmptyState, ConfirmDialog, LoadingSpinner } from '../../components/common/StateComponents';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';

const inputStyle = {
  background: 'var(--input-bg)',
  color: 'var(--text-primary)',
  border: '1px solid var(--border-color)',
};

/** Problems that stop checkout: removed items or not enough stock. */
export const cartProblems = (cart) => cart.filter((l) => l.unavailable || l.inStock === false);

export function OrderSummary({ summary, children }) {
  return (
    <>
      <div className="d-flex justify-content-between mb-2 small">
        <span className="text-secondary">
          Subtotal ({summary.count} item{summary.count === 1 ? '' : 's'})
        </span>
        <span>{formatCurrency(summary.subtotal)}</span>
      </div>
      {summary.couponCode && (
        <div
          className={`d-flex justify-content-between mb-2 small ${summary.couponDiscount ? 'text-success' : 'text-muted'}`}
        >
          <span>Coupon {summary.couponCode}</span>
          <span>-{formatCurrency(summary.couponDiscount)}</span>
        </div>
      )}
      <div className="d-flex justify-content-between mb-2 small">
        <span className="text-secondary">Shipping</span>
        <span>
          {!summary.shippingKnown
            ? 'Calculated at checkout'
            : summary.shipping === 0
              ? 'Free'
              : formatCurrency(summary.shipping)}
        </span>
      </div>
      <hr />
      <div className="d-flex justify-content-between mb-1 fw-bold">
        <span>Total</span>
        <span>{formatCurrency(summary.total)}</span>
      </div>
      <p className="text-muted small mb-3">Prices include GST</p>
      {children}
    </>
  );
}

export default function Cart() {
  const { cart, summary, loading, removeFromCart, updateQty, applyCoupon, removeCoupon } =
    useCart();
  const { isAuthenticated } = useAuth();
  const [promoCode, setPromoCode] = useState('');
  const [applying, setApplying] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const navigate = useNavigate();

  const problems = cartProblems(cart);

  const applyPromo = async (e) => {
    e.preventDefault();
    setApplying(true);
    if (await applyCoupon(promoCode)) setPromoCode('');
    setApplying(false);
  };

  const checkout = () => {
    if (!isAuthenticated) navigate('/login?redirect=/checkout');
    else navigate('/checkout');
  };

  if (loading && cart.length === 0) return <LoadingSpinner label="Loading your cart..." />;

  if (cart.length === 0) {
    return (
      <div className="container section-padding-sm" style={{ paddingTop: '2rem' }}>
        <SEO title="Shopping Cart" description="Your BRUNEA shopping cart." />
        <EmptyState
          icon="bi-bag-x"
          title="Your cart is empty"
          message="Looks like you haven't added anything yet. Explore our collections to find your next favorite piece."
          actionLabel="Start Shopping"
          onAction={() => navigate('/collections')}
        />
      </div>
    );
  }

  return (
    <>
      <SEO
        title="Shopping Cart"
        description="Review items in your BRUNEA shopping cart before checkout."
      />
      <div className="container section-padding-sm" style={{ paddingTop: '2rem' }}>
        <h1 className="section-title mb-4">
          Shopping <em>Cart</em>
        </h1>
        <div className="row g-4">
          <div className="col-lg-8">
            {problems.length > 0 && (
              <div className="alert alert-warning small" role="alert">
                <i className="bi bi-exclamation-triangle me-1"></i>
                Some items need your attention before checkout: remove unavailable items or lower
                their quantity.
              </div>
            )}
            {cart.map((item) => (
              <div
                key={item.lineId}
                className="card-surface p-3 mb-3 d-flex flex-row gap-3 align-items-center flex-wrap"
                style={{ opacity: item.unavailable ? 0.6 : 1 }}
              >
                <SmartImage
                  src={item.image}
                  alt={item.name}
                  icon="bi-flower2"
                  style={{
                    width: 90,
                    height: 100,
                    objectFit: 'cover',
                    borderRadius: 'var(--radius-sm)',
                  }}
                />
                <div className="flex-grow-1" style={{ minWidth: 160 }}>
                  {item.itemId && !item.unavailable ? (
                    <Link
                      to={`/product/${item.itemId}`}
                      className="text-decoration-none"
                      style={{ color: 'inherit' }}
                    >
                      <h6 className="mb-1">{item.name}</h6>
                    </Link>
                  ) : (
                    <h6 className="mb-1">{item.name}</h6>
                  )}
                  <p className="text-muted small mb-1">
                    {[item.color && `Color: ${item.color}`, item.size && `Size: ${item.size}`]
                      .filter(Boolean)
                      .join(' | ')}
                  </p>
                  <p className="fw-bold mb-0">
                    {formatCurrency(item.price)}
                    {item.mrp > item.price && (
                      <span className="text-muted text-decoration-line-through small fw-normal ms-2">
                        {formatCurrency(item.mrp)}
                      </span>
                    )}
                  </p>
                  {item.unavailable && (
                    <p className="small text-danger mb-0">This item is no longer available.</p>
                  )}
                  {!item.unavailable && item.inStock === false && (
                    <p className="small text-danger mb-0">
                      {item.availableStock
                        ? `Only ${item.availableStock} left — lower the quantity.`
                        : 'Out of stock in this size.'}
                    </p>
                  )}
                  {item.priceChanged && !item.unavailable && (
                    <p className="small mb-0" style={{ color: 'var(--gold-deep)' }}>
                      Price changed from {formatCurrency(item.priceAtAdd)} since you added it.
                    </p>
                  )}
                </div>
                {!item.unavailable && (
                  <div
                    className="d-flex align-items-center border rounded-pill"
                    style={{ borderColor: 'var(--border-color)' }}
                  >
                    <button
                      className="btn btn-sm"
                      onClick={() => updateQty(item.lineId, item.qty - 1)}
                      disabled={item.qty <= 1}
                      aria-label="Decrease quantity"
                    >
                      <i className="bi bi-dash"></i>
                    </button>
                    <span className="px-3">{item.qty}</span>
                    <button
                      className="btn btn-sm"
                      onClick={() => updateQty(item.lineId, item.qty + 1)}
                      aria-label="Increase quantity"
                    >
                      <i className="bi bi-plus"></i>
                    </button>
                  </div>
                )}
                <p className="fw-semibold mb-0" style={{ width: 90, textAlign: 'right' }}>
                  {formatCurrency(item.lineTotal)}
                </p>
                <button
                  className="btn btn-sm text-danger"
                  onClick={() => setRemoveTarget(item.lineId)}
                  aria-label={`Remove ${item.name} from cart`}
                >
                  <i className="bi bi-trash"></i>
                </button>
              </div>
            ))}
          </div>

          <div className="col-lg-4">
            <div className="card-surface p-4" style={{ position: 'sticky', top: 100 }}>
              <h5 className="mb-3">Order Summary</h5>
              <OrderSummary summary={summary}>
                {summary.couponCode ? (
                  <div
                    className="d-flex justify-content-between align-items-center mb-3 p-2 rounded-3"
                    style={{ border: '1px dashed var(--gold)' }}
                  >
                    <span className="small">
                      <i className="bi bi-ticket-perforated me-1"></i>
                      <strong>{summary.couponCode}</strong>
                      {summary.couponError && (
                        <span className="d-block text-danger">{summary.couponError}</span>
                      )}
                    </span>
                    <button className="btn btn-sm btn-link text-danger p-0" onClick={removeCoupon}>
                      Remove
                    </button>
                  </div>
                ) : (
                  <form className="d-flex gap-2 mb-1" onSubmit={applyPromo}>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Coupon code"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      style={inputStyle}
                      aria-label="Coupon code"
                    />
                    <button
                      type="submit"
                      className="btn btn-sm btn-boutique-dark"
                      disabled={applying || !promoCode.trim()}
                    >
                      {applying ? '...' : 'Apply'}
                    </button>
                  </form>
                )}
                {!summary.couponCode && (
                  <p className="small mb-3">
                    <Link to="/offers" style={{ color: 'var(--gold-deep)' }}>
                      See available offers
                    </Link>
                  </p>
                )}

                <button
                  className="btn-boutique-primary w-100 mb-2"
                  onClick={checkout}
                  disabled={problems.length > 0}
                >
                  <span>{isAuthenticated ? 'Proceed to Checkout' : 'Sign in to Checkout'}</span>
                </button>
                <Link to="/collections" className="btn btn-link w-100 text-decoration-none">
                  Continue Shopping
                </Link>
              </OrderSummary>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        show={!!removeTarget}
        title="Remove item?"
        message="Are you sure you want to remove this item from your cart?"
        confirmLabel="Remove"
        danger
        onCancel={() => setRemoveTarget(null)}
        onConfirm={() => {
          removeFromCart(removeTarget);
          setRemoveTarget(null);
        }}
      />
    </>
  );
}
