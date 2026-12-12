import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import SEO from '../../components/common/SEO';
import Reveal from '../../components/common/Reveal';
import SmartImage from '../../components/common/SmartImage';
import PreRegisterCard from '../../components/preRegister/PreRegisterCard';
import { ErrorState, LoadingSpinner } from '../../components/common/StateComponents';
import { useAuth } from '../../context/AuthContext';
import useApi from '../../hooks/useApi';
import { preRegisterApi } from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';
import { bookedPercent, formatDate, galleryFor, isHot } from '../../utils/preRegister';
import '../../styles/pre-register.css';

// Reservations that still hold slots (same rule as the backend's per-customer limit).
const holdsSlots = (r) => r.status !== 'cancelled';

const optionStyle = (selected) => ({
  borderRadius: 8,
  border: '1px solid var(--border-color)',
  background: selected ? 'var(--gold)' : 'transparent',
  color: selected ? 'var(--ink)' : 'var(--text-primary)',
});

/** One pre-register piece, laid out like the product page: gallery, color, size, quantity. */
export default function PreRegisterDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token, isAuthenticated, expireSession } = useAuth();

  const { data: item, loading, error, reload } = useApi(() => preRegisterApi.item(id), [id]);
  const mine = useApi(() => (token ? preRegisterApi.mine(token) : Promise.resolve([])), [token]);
  const others = useApi(() => preRegisterApi.items({ limit: 5 }), []);

  const [activeImg, setActiveImg] = useState(0);
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!item) return;
    setSelectedColor((c) =>
      item.variants.some((v) => v.color === c) ? c : (item.variants[0]?.color ?? null)
    );
    setSelectedSize((s) =>
      item.sizes.includes(s) ? s : item.sizes.length === 1 ? item.sizes[0] : null
    );
    setQty(1);
  }, [item]);

  if (loading && !item) return <LoadingSpinner label="Loading pre-register piece..." />;
  if (!item) {
    const notFound = !error || error.status === 404 || error.status === 400;
    return (
      <div className="container py-5">
        <ErrorState
          message={notFound ? 'This pre-register piece is no longer available.' : error.message}
        />
        <div className="text-center">
          <Link to="/pre-register" className="btn-boutique-primary">
            <span>Back to Pre-register</span>
          </Link>
        </div>
      </div>
    );
  }

  const gallery = galleryFor(item, selectedColor);
  const images = gallery.length ? gallery : [null];
  const hot = isHot(item);

  const alreadyMine = (mine.data || [])
    .filter((r) => r.item_id?._id === item._id && holdsSlots(r))
    .reduce((sum, r) => sum + r.qty, 0);
  const maxQty = Math.max(0, Math.min(item.remaining, item.max_per_customer - alreadyMine));

  const needsColor = item.variants.length > 0 && !selectedColor;
  const needsSize = item.sizes.length > 0 && !selectedSize;
  const canReserve = item.is_open && maxQty > 0 && !needsColor && !needsSize;
  const discountPct =
    item.mrp > item.price ? Math.round(((item.mrp - item.price) / item.mrp) * 100) : 0;

  const chooseColor = (color) => {
    setSelectedColor(color);
    setActiveImg(0);
  };

  const reserve = async () => {
    if (!isAuthenticated) {
      toast.info('Please sign in to pre-register');
      navigate(`/login?redirect=${encodeURIComponent(`/pre-register/${item._id}`)}`);
      return;
    }
    setSaving(true);
    try {
      await preRegisterApi.create(token, {
        itemId: item._id,
        qty,
        color: selectedColor || undefined,
        size: selectedSize || undefined,
        notes: notes.trim() || undefined,
      });
      toast.success("You're on the list! We'll send your order as soon as the stock arrives.");
      setNotes('');
      setQty(1);
      reload();
      mine.reload();
    } catch (err) {
      if (err.status === 401) expireSession();
      toast.error(err.message);
      if (err.status === 409) reload(); // count changed meanwhile
    } finally {
      setSaving(false);
    }
  };

  let statusBadge;
  if (!item.is_open) {
    statusBadge = (
      <span className="badge bg-secondary" style={{ borderRadius: 50 }}>
        {item.remaining <= 0 ? 'All slots taken' : 'Pre-register closed'}
      </span>
    );
  } else {
    statusBadge = (
      <span className={`prereg-ribbon ${hot ? 'is-hot' : ''}`}>
        {hot ? `Only ${item.remaining} left` : 'Pre-register'}
      </span>
    );
  }

  let reserveNote = null;
  if (!item.is_open) reserveNote = 'This piece can no longer be pre-registered.';
  else if (alreadyMine && maxQty === 0)
    reserveNote = `You have reserved the maximum (${item.max_per_customer}) for this piece.`;
  else if (alreadyMine)
    reserveNote = `You have already reserved ${alreadyMine}. You can add ${maxQty} more.`;
  else if (needsColor) reserveNote = 'Choose a color.';
  else if (needsSize) reserveNote = 'Choose a size.';

  const related = (others.data || []).filter((i) => i._id !== item._id).slice(0, 4);

  return (
    <>
      <SEO
        title={item.title_name}
        description={
          item.description || `Pre-register ${item.title_name} at BRUNEA before it arrives.`
        }
        keywords={`${item.title_name}, pre-register, pre-order, limited edition`}
      />
      <div className="container section-padding-sm" style={{ paddingTop: '2rem' }}>
        <nav aria-label="breadcrumb" className="mb-3">
          <ol className="breadcrumb small">
            <li className="breadcrumb-item">
              <Link to="/">Home</Link>
            </li>
            <li className="breadcrumb-item">
              <Link to="/pre-register">Pre-register</Link>
            </li>
            <li
              className="breadcrumb-item active text-truncate"
              aria-current="page"
              style={{ maxWidth: 220 }}
            >
              {item.title_name}
            </li>
          </ol>
        </nav>

        <div className="row g-5">
          <div className="col-lg-6">
            <Reveal variant="left">
              <div className="img-zoom-wrap mb-3">
                <SmartImage
                  key={images[activeImg]}
                  src={images[activeImg]}
                  alt={`${item.title_name}${selectedColor ? ` - ${selectedColor}` : ''} view ${activeImg + 1}`}
                  icon="bi-hourglass-split"
                  className="img-fluid w-100"
                  style={{ borderRadius: 'var(--radius-md)', height: 560, objectFit: 'cover' }}
                />
              </div>
              {gallery.length > 1 && (
                <div className="d-flex gap-2 flex-wrap">
                  {gallery.map((img, idx) => (
                    <button
                      key={img}
                      className="btn p-0 border-0"
                      onClick={() => setActiveImg(idx)}
                      style={{ opacity: activeImg === idx ? 1 : 0.5 }}
                      aria-label={`Show image ${idx + 1}`}
                    >
                      <SmartImage
                        src={img}
                        alt={`${item.title_name} thumbnail ${idx + 1}`}
                        icon="bi-hourglass-split"
                        style={{
                          width: 70,
                          height: 70,
                          objectFit: 'cover',
                          borderRadius: 8,
                          border:
                            activeImg === idx
                              ? '2px solid var(--gold)'
                              : '1px solid var(--border-color)',
                        }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </Reveal>
          </div>

          <div className="col-lg-6">
            <Reveal variant="right">
              <p
                className="text-uppercase small mb-2"
                style={{ color: 'var(--gold-deep)', letterSpacing: '1px' }}
              >
                {['Pre-register', item.collection_id?.collection_name].filter(Boolean).join(' · ')}
              </p>
              <h1 className="mb-2" style={{ fontSize: '1.9rem' }}>
                {item.title_name}
              </h1>
              <div className="d-flex align-items-center gap-3 mb-3 flex-wrap">{statusBadge}</div>

              <div className="d-flex align-items-center gap-3 mb-1">
                <h3 className="fw-bold mb-0">{formatCurrency(item.price)}</h3>
                {discountPct > 0 && (
                  <>
                    <span className="text-muted text-decoration-line-through">
                      {formatCurrency(item.mrp)}
                    </span>
                    <span className="badge bg-danger" style={{ borderRadius: 50 }}>
                      -{discountPct}%
                    </span>
                  </>
                )}
              </div>
              <p className="text-muted small mb-4">
                Inclusive of all taxes · Pay when the stock arrives
              </p>

              {item.description && <p className="text-secondary mb-4">{item.description}</p>}

              <div className="mb-4">
                <div className="d-flex justify-content-between small mb-1">
                  <span>
                    <strong>{item.booked_count}</strong> of {item.total_slots} reserved
                  </span>
                  <span style={{ color: hot ? '#c43b48' : 'var(--gold-deep)', fontWeight: 600 }}>
                    {item.remaining} left
                  </span>
                </div>
                <div className={`prereg-meter ${hot ? 'is-hot' : ''}`} aria-hidden="true">
                  <span style={{ width: `${bookedPercent(item)}%` }} />
                </div>
              </div>

              {item.variants.length > 0 && (
                <div className="mb-4">
                  <p className="fw-semibold small mb-2">Color: {selectedColor}</p>
                  <div className="d-flex flex-wrap gap-2">
                    {item.variants.map((v) => (
                      <button
                        key={v.color}
                        className="btn btn-sm d-flex align-items-center gap-2"
                        onClick={() => chooseColor(v.color)}
                        aria-pressed={selectedColor === v.color}
                        style={optionStyle(selectedColor === v.color)}
                      >
                        {v.color_hex && (
                          <span
                            className="rounded-circle d-inline-block"
                            style={{
                              width: 14,
                              height: 14,
                              background: v.color_hex,
                              border: '1px solid rgba(0,0,0,0.2)',
                            }}
                          />
                        )}
                        {v.color}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {item.sizes.length > 0 && (
                <div className="mb-4">
                  <p className="fw-semibold small mb-2">Size</p>
                  <div className="d-flex flex-wrap gap-2">
                    {item.sizes.map((size) => (
                      <button
                        key={size}
                        className="btn btn-sm"
                        onClick={() => setSelectedSize(size)}
                        aria-pressed={selectedSize === size}
                        style={{ minWidth: 44, ...optionStyle(selectedSize === size) }}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mb-4 d-flex align-items-center gap-3 flex-wrap">
                <p className="fw-semibold small mb-0">Quantity</p>
                <div
                  className="d-flex align-items-center border rounded-pill"
                  style={{ borderColor: 'var(--border-color)' }}
                >
                  <button
                    className="btn btn-sm"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    disabled={qty <= 1}
                    aria-label="Decrease quantity"
                  >
                    <i className="bi bi-dash"></i>
                  </button>
                  <span className="px-3">{qty}</span>
                  <button
                    className="btn btn-sm"
                    onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                    disabled={qty >= maxQty}
                    aria-label="Increase quantity"
                  >
                    <i className="bi bi-plus"></i>
                  </button>
                </div>
                <span className="small text-muted">Up to {item.max_per_customer} per customer</span>
              </div>

              <div className="mb-4">
                <label className="form-label small fw-semibold" htmlFor="prereg-notes">
                  Notes <span className="text-muted fw-normal">(optional)</span>
                </label>
                <textarea
                  id="prereg-notes"
                  className="form-control"
                  rows={2}
                  maxLength={500}
                  placeholder="Blouse stitching, delivery timing..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <div className="d-flex justify-content-between align-items-center pt-3 mb-3 border-top">
                <span className="text-secondary">Total on arrival</span>
                <strong className="fs-5">{formatCurrency(item.price * qty)}</strong>
              </div>

              <button
                className="btn-boutique-primary w-100 mb-2"
                onClick={reserve}
                disabled={(isAuthenticated && !canReserve) || !item.is_open || saving}
              >
                <span>
                  <i className="bi bi-hourglass-split me-2"></i>
                  {saving
                    ? 'Reserving...'
                    : isAuthenticated
                      ? 'Pre-register now'
                      : 'Sign in to pre-register'}
                </span>
              </button>
              {reserveNote && (
                <p className="small mb-4" style={{ color: 'var(--wine)' }}>
                  {reserveNote}
                  {alreadyMine > 0 && (
                    <>
                      {' '}
                      <Link to="/pre-register">See my pre-registrations</Link>
                    </>
                  )}
                </p>
              )}

              <div className="d-flex gap-4 small text-secondary flex-wrap mt-3">
                {item.expected_date && (
                  <span>
                    <i className="bi bi-truck me-1"></i>Expected by {formatDate(item.expected_date)}
                  </span>
                )}
                {item.closes_at && (
                  <span>
                    <i className="bi bi-clock me-1"></i>Closes {formatDate(item.closes_at)}
                  </span>
                )}
                <span>
                  <i className="bi bi-telephone me-1"></i>We call you to confirm
                </span>
              </div>
            </Reveal>
          </div>
        </div>

        {related.length > 0 && (
          <div className="mt-5">
            <h3 className="section-title mb-4">More to Pre-register</h3>
            <div className="row g-4">
              {related.map((p) => (
                <div className="col-6 col-md-3" key={p._id}>
                  <PreRegisterCard item={p} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
