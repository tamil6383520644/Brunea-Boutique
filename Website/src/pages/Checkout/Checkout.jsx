import React, { useEffect, useState } from 'react';
import { useNavigate, Link, Navigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import SEO from '../../components/common/SEO';
import SmartImage from '../../components/common/SmartImage';
import { EmptyState, ErrorState, LoadingSpinner } from '../../components/common/StateComponents';
import AddressForm, { formatAddress } from '../../components/account/AddressForm';
import { OrderSummary, cartProblems } from '../Cart/Cart';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import { addressApi, orderApi, PAYMENT_MODES, paymentModeLabel } from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';
import QR from '../../assets/images/qr.png';
import './Checkout.css';

const STEPS = ['Shipping', 'Payment', 'Review'];

// Shop payment details come from .env (VITE_UPI_ID, VITE_BANK_DETAILS).
const UPI_ID = import.meta.env.VITE_UPI_ID;
const BANK_DETAILS = import.meta.env.VITE_BANK_DETAILS;
const LATER = 'Our team will share the payment details after you place the order.';

const PAYMENT_HELP = {
  0: 'Pay in cash when your order is delivered.',
  1: `${UPI_ID ? `Pay to UPI ID ${UPI_ID} and enter the transaction ID below.` : LATER} We confirm your order once the payment is verified.`,
  2: `${BANK_DETAILS ? `Transfer by NEFT to ${BANK_DETAILS} and enter the UTR number below.` : LATER} We confirm your order once the payment is verified.`,
  3: `${BANK_DETAILS ? `Transfer (IMPS / RTGS) to ${BANK_DETAILS} and enter the reference number below.` : LATER} We confirm your order once the payment is verified.`,
};

export default function Checkout() {
  const { token, isAuthenticated, checking } = useAuth();
  const { cart, summary, clearCart, refresh, removeCoupon, loading: cartLoading } = useCart();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [placing, setPlacing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [upiCopied, setUpiCopied] = useState(false);

  const addresses = useApi(() => (token ? addressApi.list(token) : Promise.resolve([])), [token]);
  const [addressId, setAddressId] = useState(null);
  const [addingAddress, setAddingAddress] = useState(false);

  const [mode, setMode] = useState(0);
  const [transactionRef, setTransactionRef] = useState('');

  const UPI_ID = 'spprakash988@ybl';

  const handleCopyUPI = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setUpiCopied(true);
      toast.success('UPI ID copied successfully!');

      setTimeout(() => {
        setUpiCopied(false);
      }, 1000);
    } catch {
      toast.error('Unable to copy UPI ID. Please copy it manually.');
    }
  };

  // Pick the default address once they load; show the form straight away when there are none.
  useEffect(() => {
    const list = addresses.data;
    if (!list) return;
    if (!list.length) setAddingAddress(true);
    else if (!list.some((a) => a._id === addressId))
      setAddressId((list.find((a) => a.is_default) || list[0])._id);
  }, [addresses.data, addressId]);

  // Always check out against the latest prices and stock.
  useEffect(() => {
    if (token) refresh().catch(() => {});
  }, [token, refresh]);

  if (checking) return null;
  if (!isAuthenticated) return <Navigate to="/login?redirect=/checkout" replace />;

  if (placedOrder) {
    return (
      <div className="container section-padding-sm text-center" style={{ paddingTop: '3rem' }}>
        <SEO title="Order Confirmed" description="Your order has been placed successfully." />
        <i
          className="bi bi-check-circle-fill"
          style={{ fontSize: '4rem', color: 'var(--gold-deep)' }}
        ></i>
        <h2 className="mt-3">Order Placed Successfully!</h2>
        <p className="mb-1">
          Order number <strong>{placedOrder.order_number}</strong>
        </p>
        <p className="text-secondary mb-4">
          Total {formatCurrency(placedOrder.grand_total)} · {paymentModeLabel(mode)}
          {mode !== 0 && " — we'll confirm your order as soon as the payment is verified."}
        </p>
        <div className="d-flex justify-content-center gap-3">
          <Link to="/orders" className="btn-boutique-primary">
            <span>View Orders</span>
          </Link>
          <Link
            to="/collections"
            className="btn-boutique-outline"
            style={{
              color: 'var(--text-primary)',
              borderColor: 'var(--text-primary)',
            }}
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  if (cartLoading && !cart.length) return <LoadingSpinner label="Loading your cart..." />;

  if (cart.length === 0) {
    return (
      <div className="container section-padding-sm" style={{ paddingTop: '2rem' }}>
        <EmptyState
          icon="bi-cart-x"
          title="Nothing to checkout"
          message="Add products to your cart before proceeding to checkout."
          actionLabel="Browse Collections"
          onAction={() => navigate('/collections')}
        />
      </div>
    );
  }

  const problems = cartProblems(cart);
  const selectedAddress = addresses.data?.find((a) => a._id === addressId);

  const saveAddress = async (values) => {
    try {
      const created = await addressApi.create(token, values);
      toast.success('Address saved');
      setAddingAddress(false);
      addresses.setData((list) => [
        created,
        ...(list || []).map((a) => (created.is_default ? { ...a, is_default: false } : a)),
      ]);
      setAddressId(created._id);
      return true;
    } catch (error) {
      toast.error(error.message);
      return false;
    }
  };

  const handleNext = () => {
    if (step === 0 && !selectedAddress) return toast.error('Please choose a delivery address');
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const handlePlaceOrder = async () => {
    setPlacing(true);
    try {
      const order = await orderApi.place(token, {
        addressId,
        mode,
        transactionRef: transactionRef.trim(),
      });
      setPlacedOrder(order);
      clearCart();
      toast.success('Order placed successfully!');
    } catch (error) {
      toast.error(error.message);
      refresh().catch(() => {}); // stock or prices may have changed
    } finally {
      setPlacing(false);
    }
  };

  return (
    <>
      <SEO
        title="Checkout"
        description="Complete your purchase securely at BRUNEA."
        robots="noindex, nofollow"
      />
      <div className="container section-padding-sm" style={{ paddingTop: '2rem' }}>
        <h1 className="section-title mb-4 text-center">
          <em>Checkout</em>
        </h1>

        <div className="d-flex justify-content-center gap-4 mb-5 flex-wrap">
          {STEPS.map((s, i) => (
            <div key={s} className="d-flex align-items-center gap-2">
              <span
                className="d-flex align-items-center justify-content-center rounded-circle fw-bold"
                style={{
                  width: 34,
                  height: 34,
                  background: i <= step ? 'var(--gold)' : 'var(--bg-surface-alt)',
                  color: i <= step ? 'var(--ink)' : 'var(--text-muted)',
                  border: '1px solid var(--border-color)',
                }}
              >
                {i + 1}
              </span>
              <span className={i === step ? 'fw-semibold' : 'text-muted'}>{s}</span>
            </div>
          ))}
        </div>

        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card-surface p-4">
              {problems.length > 0 && (
                <div className="alert alert-warning small">
                  Some items in your cart are unavailable or low on stock.{' '}
                  <Link to="/cart">Review your cart</Link> before placing the order.
                </div>
              )}

              {step === 0 && (
                <div>
                  <h5 className="mb-3">Delivery Address</h5>
                  {addresses.loading ? (
                    <LoadingSpinner label="Loading addresses..." />
                  ) : addresses.error ? (
                    <ErrorState message={addresses.error.message} />
                  ) : (
                    <>
                      {addresses.data.map((a) => (
                        <label
                          key={a._id}
                          className="d-flex gap-3 p-3 mb-2 rounded-3"
                          style={{
                            border: `1px solid ${addressId === a._id ? 'var(--gold)' : 'var(--border-color)'}`,
                            cursor: 'pointer',
                          }}
                        >
                          <input
                            type="radio"
                            name="address"
                            checked={addressId === a._id}
                            onChange={() => setAddressId(a._id)}
                          />
                          <span className="small">
                            <strong>{a.label}</strong>
                            {a.is_default && (
                              <span className="badge bg-secondary-subtle text-secondary ms-2">
                                Default
                              </span>
                            )}
                            <span className="d-block text-secondary">{formatAddress(a)}</span>
                            <span className="d-block text-muted">Phone: {a.phone}</span>
                          </span>
                        </label>
                      ))}
                      {addingAddress ? (
                        <div
                          className="mt-3 p-3 rounded-3"
                          style={{ border: '1px solid var(--border-color)' }}
                        >
                          <h6 className="mb-3">New Address</h6>
                          <AddressForm
                            initialValues={{ is_default: !addresses.data.length }}
                            onSubmit={saveAddress}
                            onCancel={
                              addresses.data.length ? () => setAddingAddress(false) : undefined
                            }
                            submitLabel="Save and Use This Address"
                          />
                        </div>
                      ) : (
                        <button
                          className="btn btn-outline-secondary btn-sm mt-2"
                          onClick={() => setAddingAddress(true)}
                        >
                          <i className="bi bi-plus-lg me-1"></i>Add a new address
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* {step === 1 && (
                <div>
                  <h5 className="mb-3">Payment Method</h5>
                  {PAYMENT_MODES.map((m) => (
                    <label
                      key={m.value}
                      className="d-flex align-items-center gap-3 p-3 mb-2 rounded-3"
                      style={{
                        border: `1px solid ${mode === m.value ? 'var(--gold)' : 'var(--border-color)'}`,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="radio"
                        name="payment"
                        checked={mode === m.value}
                        onChange={() => setMode(m.value)}
                      />
                      <i className={`bi ${m.icon}`}></i>
                      <span>{m.label}</span>
                    </label>
                  ))}
                  <p className="small text-secondary mt-3 mb-2">{PAYMENT_HELP[mode]}</p>
                  {mode !== 0 && (
                    <div>
                      <label className="form-label small" htmlFor="txn-ref">
                        Transaction reference (optional — you can share it later)
                      </label>
                      <input
                        id="txn-ref"
                        className="form-control"
                        value={transactionRef}
                        onChange={(e) => setTransactionRef(e.target.value)}
                        placeholder={mode === 1 ? 'UPI transaction ID' : 'UTR / reference number'}
                      />
                    </div>
                  )}
                </div>
              )} */}

              {step === 1 && (
                <div>
                  <h5 className="mb-3">Payment Method</h5>
                  {PAYMENT_MODES.map((m) => (
                    <label
                      key={m.value}
                      className={`d-flex align-items-center gap-3 p-3 mb-2 rounded-3 ${
                        m.disabled ? 'payment-disabled' : ''
                      }`}
                      style={{
                        border: `1px solid ${
                          mode === m.value ? 'var(--gold)' : 'var(--border-color)'
                        }`,
                        cursor: m.disabled ? 'not-allowed' : 'pointer',
                        opacity: m.disabled ? 0.5 : 1,
                      }}
                    >
                      <input
                        type="radio"
                        name="payment"
                        checked={mode === m.value}
                        disabled={m.disabled}
                        onChange={() => setMode(m.value)}
                      />

                      <i className={`bi ${m.icon}`}></i>

                      <span>{m.label}</span>

                      {m.disabled && (
                        <span className="badge bg-secondary ms-auto">Unavailable</span>
                      )}
                    </label>
                  ))}

                  {/* UPI Payment Details */}
                  {mode === 0 && (
                    <div className="upi-payment-card mt-4 p-3 p-md-4 rounded-3 border">
                      <div className="text-center">
                        <h6 className="mb-2 fw-bold">Pay Using UPI & QR Code</h6>

                        <p className="text-secondary small mb-4">
                          Scan the QR code using any UPI payment application to complete your
                          payment.
                        </p>

                        <div className="align-items-center justify-content-center">
                          {/* UPI ID with Copy Button */}
                          <div className="upi-id-section mx-auto">
                            <span className="upi-id-label">UPI ID</span>

                            <div className="upi-id-box">
                              <span className="upi-id-value">{UPI_ID}</span>

                              <button
                                type="button"
                                className="upi-copy-btn"
                                onClick={handleCopyUPI}
                                aria-label="Copy UPI ID"
                                title="Copy UPI ID"
                              >
                                <i className={`bi ${upiCopied ? 'bi-check2' : 'bi-copy'}`}></i>
                                <span>{upiCopied ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>
                          </div>

                          {/* Tamil Payment Instruction */}
                          <div
                            className="mt-3 p-3 rounded-3 text-center"
                            style={{
                              backgroundColor: 'rgba(40, 167, 69, 0.08)',
                              border: '1px solid rgba(40, 167, 69, 0.25)',
                            }}
                          >
                            <p className="mb-0 text-dark small">
                              <i className="bi bi-whatsapp text-success me-2"></i>
                              நீங்கள் பணம் செலுத்தியவுடன், பணம் செலுத்தியதற்கான
                              ஸ்கிரீன்ஷாட்(Screenshot)-ஐ{' '}
                              <a
                                href="https://wa.me/916380028614"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="whatsapp-number fw-bold"
                              >
                                6380028614
                              </a>{' '}
                              என்ற எண்ணிற்கு வாட்ஸாப்(WhatsApp) மூலம் அனுப்பவும்.
                            </p>
                          </div>
                        </div>

                        {/* Responsive QR Image */}
                        <div className="upi-qr-wrapper mb-4">
                          <img src={QR} alt="UPI Payment QR Code" className="upi-qr-image" />
                        </div>

                        <p className="small text-secondary mt-3 mb-0">
                          After completing your payment, keep your transaction reference for
                          verification.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {step === 2 && (
                <div>
                  <h5 className="mb-3">Review Your Order</h5>
                  {cart.map((item) => (
                    <div
                      key={item.lineId}
                      className="d-flex align-items-center gap-3 border-bottom py-2"
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      <SmartImage
                        src={item.image}
                        alt={item.name}
                        style={{ width: 48, height: 56, objectFit: 'cover', borderRadius: 6 }}
                      />
                      <span className="small flex-grow-1">
                        {item.name} × {item.qty}
                        <span className="d-block text-muted">
                          {[item.color, item.size].filter(Boolean).join(' / ')}
                        </span>
                      </span>
                      <span className="small fw-semibold">{formatCurrency(item.lineTotal)}</span>
                    </div>
                  ))}
                  <div
                    className="mt-3 p-3 rounded-3"
                    style={{ background: 'var(--bg-surface-alt)' }}
                  >
                    <p className="small mb-1">
                      <strong>Ship to:</strong>{' '}
                      {selectedAddress &&
                        `${selectedAddress.label} — ${formatAddress(selectedAddress)}`}
                    </p>
                    <p className="small mb-0">
                      <strong>Payment:</strong> {paymentModeLabel(mode)}
                      {transactionRef.trim() && ` (ref ${transactionRef.trim()})`}
                    </p>
                  </div>
                </div>
              )}

              <div className="d-flex justify-content-between mt-4">
                {step > 0 ? (
                  <button
                    className="btn btn-outline-secondary"
                    onClick={() => setStep((s) => s - 1)}
                  >
                    Back
                  </button>
                ) : (
                  <span />
                )}
                {step < STEPS.length - 1 ? (
                  <button
                    className="btn-boutique-primary"
                    onClick={handleNext}
                    disabled={step === 0 && !selectedAddress}
                  >
                    <span>Continue</span>
                  </button>
                ) : (
                  <button
                    className="btn-boutique-primary"
                    onClick={handlePlaceOrder}
                    disabled={placing || problems.length > 0 || !!summary.couponError}
                  >
                    <span>
                      {placing
                        ? 'Placing Order...'
                        : `Place Order · ${formatCurrency(summary.total)}`}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="card-surface p-4">
              <h6 className="mb-3">Order Summary</h6>
              <OrderSummary summary={summary}>
                {summary.couponError && (
                  <p className="small text-danger mb-2">
                    Coupon {summary.couponCode}: {summary.couponError}.{' '}
                    <button
                      type="button"
                      className="btn btn-link btn-sm text-danger p-0 align-baseline"
                      onClick={removeCoupon}
                    >
                      Remove coupon
                    </button>
                  </p>
                )}
                {!summary.couponCode && (
                  <p className="small text-muted mb-0">
                    Have a coupon? <Link to="/cart">Apply it in your cart</Link>.
                  </p>
                )}
              </OrderSummary>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
