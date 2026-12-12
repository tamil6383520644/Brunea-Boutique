import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import StarRating from '../../components/common/StarRating';
import Reveal from '../../components/common/Reveal';
import SmartImage from '../../components/common/SmartImage';
import ProductCard from '../../components/products/ProductCard';
import { ErrorState, LoadingSpinner } from '../../components/common/StateComponents';
import useApi from '../../hooks/useApi';
import { catalogApi } from '../../services/api';
import { defaultSelection, stockFor, toProduct } from '../../utils/product';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { formatCurrency, calcDiscountPercent } from '../../utils/formatCurrency';

const formatDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

function Reviews({ itemId, count }) {
  const { data, loading, error } = useApi(
    () => catalogApi.reviews(itemId, { limit: 20 }),
    [itemId]
  );

  if (loading) return <LoadingSpinner label="Loading reviews..." />;
  if (error) return <ErrorState message={error.message} />;
  if (!data.data.length) {
    return (
      <p className="text-secondary">
        No reviews yet. Reviews can be written from your orders once an item is delivered.
      </p>
    );
  }

  const breakdown = data.rating_breakdown;
  return (
    <div className="row g-4">
      <div className="col-md-4">
        <div className="card-surface p-3">
          {[5, 4, 3, 2, 1].map((star) => {
            const pct = count
              ? Math.round(((breakdown[star] || 0) / data.pagination.total) * 100)
              : 0;
            return (
              <div key={star} className="d-flex align-items-center gap-2 small mb-1">
                <span style={{ width: 28 }}>{star}★</span>
                <div className="progress flex-grow-1" style={{ height: 6 }}>
                  <div
                    className="progress-bar"
                    style={{ width: `${pct}%`, background: 'var(--gold)' }}
                  />
                </div>
                <span className="text-muted" style={{ width: 24 }}>
                  {breakdown[star] || 0}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="col-md-8 d-flex flex-column gap-3">
        {data.data.map((r) => (
          <div key={r._id} className="card-surface p-3">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <strong>{r.customer_id?.customer_name || 'Customer'}</strong>
              <span className="text-muted small">{formatDate(r.createdAt)}</span>
            </div>
            <StarRating rating={r.rating} />
            {r.is_verified_purchase && (
              <span
                className="badge bg-success-subtle text-success ms-2"
                style={{ borderRadius: 50 }}
              >
                Verified purchase
              </span>
            )}
            {r.title && <p className="fw-semibold small mb-0 mt-2">{r.title}</p>}
            <p className="text-secondary small mb-0 mt-1">{r.comment}</p>
            {(r.color || r.size) && (
              <p className="text-muted small mb-0 mt-1">
                {[r.color, r.size].filter(Boolean).join(' / ')}
              </p>
            )}
            {r.admin_reply && (
              <div
                className="mt-2 p-2 small"
                style={{ background: 'var(--bg-surface-alt)', borderRadius: 8 }}
              >
                <strong>BRUNEA replied:</strong> {r.admin_reply}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();

  const { data: product, loading, error } = useApi(() => catalogApi.item(id).then(toProduct), [id]);
  const related = useApi(
    () =>
      product?.categorySlug
        ? catalogApi
            .items({ category: product.categorySlug, limit: 5, sort: 'rating' })
            .then((res) =>
              res.data
                .map(toProduct)
                .filter((p) => p.id !== product.id)
                .slice(0, 4)
            )
        : Promise.resolve([]),
    [product?.id]
  );

  const [activeImg, setActiveImg] = useState(0);
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [activeTab, setActiveTab] = useState('description');

  useEffect(() => {
    if (!product) return;
    const choice = defaultSelection(product);
    setSelectedColor(choice?.color ?? product.colors[0] ?? null);
    setSelectedSize(choice?.size ?? null);
    setActiveImg(0);
    setQty(1);
  }, [product]);

  if (loading) return <LoadingSpinner label="Loading product..." />;
  if (!product) {
    const notFound = !error || error.status === 404 || error.status === 400;
    return (
      <div className="container py-5">
        <ErrorState
          message={
            notFound
              ? 'Product not found. It may have been removed or the link is incorrect.'
              : error.message
          }
        />
        <div className="text-center">
          <Link to="/collections" className="btn-boutique-primary">
            <span>Back to Collections</span>
          </Link>
        </div>
      </div>
    );
  }

  const variant = product.variants.find((v) => v.color === selectedColor);
  const gallery = variant?.images.length ? variant.images : product.images;
  const sizes = variant?.sizes ?? [];
  const stock = stockFor(product, selectedColor, selectedSize);
  const needsSize = sizes.length > 0 && !selectedSize;
  const canBuy = product.inStock && !needsSize && stock > 0;
  const maxQty = Number.isFinite(stock) ? stock : 10;

  const discountPct = calcDiscountPercent(product.price, product.discountPrice);
  const wishlisted = isWishlisted(product.id);

  const chooseColor = (color) => {
    setSelectedColor(color);
    setActiveImg(0);
    setQty(1);
    // Keep the size if the new color has it in stock, otherwise pick its first available size.
    const next = product.variants.find((v) => v.color === color);
    if (!next?.sizes.length) return setSelectedSize(null);
    const keep = next.sizes.find(
      (s) => s.size === selectedSize && (product.madeToOrder || s.stock > 0)
    );
    const first = next.sizes.find((s) => product.madeToOrder || s.stock > 0);
    setSelectedSize((keep || first)?.size ?? null);
  };

  const add = async () => {
    setAdding(true);
    const ok = await addToCart(product, {
      size: selectedSize || undefined,
      color: selectedColor,
      qty,
    });
    setAdding(false);
    return ok;
  };

  const handleBuyNow = async () => {
    if (await add()) navigate('/cart');
  };

  let stockNote = null;
  if (product.madeToOrder) stockNote = 'Made to order — stitched for you after you order.';
  else if (Number.isFinite(stock) && stock > 0 && stock <= 3)
    stockNote = `Only ${stock} left in this size!`;
  else if (selectedSize && stock === 0) stockNote = 'This size is sold out in this color.';

  return (
    <>
      <SEO
        title={product.name}
        description={product.description}
        keywords={`${product.name}, ${product.category}, women BRUNEA, buy online`}
      />
      <div className="container section-padding-sm" style={{ paddingTop: '2rem' }}>
        <nav aria-label="breadcrumb" className="mb-3">
          <ol className="breadcrumb small">
            <li className="breadcrumb-item">
              <Link to="/">Home</Link>
            </li>
            <li className="breadcrumb-item">
              <Link to="/collections">Collections</Link>
            </li>
            {product.categorySlug && (
              <li className="breadcrumb-item">
                <Link to={`/collections?category=${product.categorySlug}`}>{product.category}</Link>
              </li>
            )}
            <li
              className="breadcrumb-item active text-truncate"
              aria-current="page"
              style={{ maxWidth: 220 }}
            >
              {product.name}
            </li>
          </ol>
        </nav>

        <div className="row g-5">
          <div className="col-lg-6">
            <Reveal variant="left">
              <div className="img-zoom-wrap mb-3">
                <SmartImage
                  key={gallery[activeImg]}
                  src={gallery[activeImg]}
                  alt={`${product.name} - ${selectedColor || ''} view ${activeImg + 1}`}
                  icon="bi-flower2"
                  className="img-fluid w-100"
                  style={{ borderRadius: 'var(--radius-md)', height: 560, objectFit: 'cover' }}
                />
              </div>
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
                      alt={`${product.name} thumbnail ${idx + 1}`}
                      icon="bi-flower2"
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
            </Reveal>
          </div>

          <div className="col-lg-6">
            <Reveal variant="right">
              <p
                className="text-uppercase small mb-2"
                style={{ color: 'var(--gold-deep)', letterSpacing: '1px' }}
              >
                {[product.category, product.collection?.name].filter(Boolean).join(' · ')}
              </p>
              <h1 className="mb-2" style={{ fontSize: '1.9rem' }}>
                {product.name}
              </h1>
              <div className="d-flex align-items-center gap-3 mb-3 flex-wrap">
                {product.reviewsCount > 0 ? (
                  <StarRating rating={product.rating} count={product.reviewsCount} size="1rem" />
                ) : (
                  <span className="text-muted small">No reviews yet</span>
                )}
                {product.madeToOrder ? (
                  <span className="badge bg-dark" style={{ borderRadius: 50 }}>
                    Made to Order
                  </span>
                ) : product.inStock ? (
                  <span
                    className="badge bg-success-subtle text-success"
                    style={{ borderRadius: 50 }}
                  >
                    In Stock
                  </span>
                ) : (
                  <span className="badge bg-danger-subtle text-danger" style={{ borderRadius: 50 }}>
                    Out of Stock
                  </span>
                )}
              </div>

              <div className="d-flex align-items-center gap-3 mb-1">
                <h3 className="fw-bold mb-0">{formatCurrency(product.sellingPrice)}</h3>
                {product.discountPrice && (
                  <>
                    <span className="text-muted text-decoration-line-through">
                      {formatCurrency(product.price)}
                    </span>
                    <span className="badge bg-danger" style={{ borderRadius: 50 }}>
                      -{discountPct}%
                    </span>
                  </>
                )}
              </div>
              <p className="text-muted small mb-4">Inclusive of all taxes</p>

              <p className="text-secondary mb-4">{product.description}</p>

              {product.variants.length > 0 && (
                <div className="mb-4">
                  <p className="fw-semibold small mb-2">Color: {selectedColor}</p>
                  <div className="d-flex flex-wrap gap-2">
                    {product.variants.map((v) => (
                      <button
                        key={v.color}
                        className="btn btn-sm d-flex align-items-center gap-2"
                        onClick={() => chooseColor(v.color)}
                        style={{
                          borderRadius: 8,
                          border: '1px solid var(--border-color)',
                          background: selectedColor === v.color ? 'var(--gold)' : 'transparent',
                          color: selectedColor === v.color ? 'var(--ink)' : 'var(--text-primary)',
                        }}
                      >
                        {v.hex && (
                          <span
                            className="rounded-circle d-inline-block"
                            style={{
                              width: 14,
                              height: 14,
                              background: v.hex,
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

              {sizes.length > 0 && (
                <div className="mb-4">
                  <p className="fw-semibold small mb-2">Size</p>
                  <div className="d-flex flex-wrap gap-2">
                    {sizes.map(({ size, stock: left }) => {
                      const soldOut = !product.madeToOrder && left <= 0;
                      return (
                        <button
                          key={size}
                          className="btn btn-sm"
                          onClick={() => {
                            setSelectedSize(size);
                            setQty(1);
                          }}
                          disabled={soldOut}
                          title={soldOut ? 'Sold out' : undefined}
                          style={{
                            minWidth: 44,
                            borderRadius: 8,
                            border: '1px solid var(--border-color)',
                            background: selectedSize === size ? 'var(--gold)' : 'transparent',
                            color: selectedSize === size ? 'var(--ink)' : 'var(--text-primary)',
                            textDecoration: soldOut ? 'line-through' : 'none',
                          }}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {product.fit && (
                <p className="small text-secondary mb-3">
                  <i className="bi bi-rulers me-1"></i>
                  {product.fit}
                </p>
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
                {stockNote && (
                  <span className="small" style={{ color: 'var(--wine)' }}>
                    {stockNote}
                  </span>
                )}
              </div>

              <div className="d-flex flex-wrap gap-3 mb-4">
                <button
                  className="btn-boutique-primary flex-grow-1"
                  onClick={add}
                  disabled={!canBuy || adding}
                >
                  <i className="bi bi-bag-plus me-2"></i>
                  {adding ? 'Adding...' : 'Add to Cart'}
                </button>
                <button
                  className="btn-boutique-dark flex-grow-1"
                  onClick={handleBuyNow}
                  disabled={!canBuy || adding}
                >
                  Buy Now
                </button>
                <button
                  className="btn btn-outline-secondary"
                  onClick={() => toggleWishlist(product)}
                  aria-label="Toggle wishlist"
                  style={{ borderRadius: 50 }}
                >
                  <i className={`bi ${wishlisted ? 'bi-heart-fill text-danger' : 'bi-heart'}`}></i>
                </button>
              </div>

              <div className="d-flex gap-4 small text-secondary flex-wrap">
                <span>
                  <i className="bi bi-shield-check me-1"></i>Secure checkout
                </span>
                <span>
                  <i className="bi bi-arrow-repeat me-1"></i>Easy returns after delivery
                </span>
                {product.material && (
                  <span>
                    <i className="bi bi-flower1 me-1"></i>
                    {product.material}
                  </span>
                )}
              </div>
            </Reveal>
          </div>
        </div>

        <div className="mt-5">
          <ul className="nav nav-tabs">
            {['description', 'reviews'].map((tab) => (
              <li className="nav-item" key={tab}>
                <button
                  className={`nav-link ${activeTab === tab ? 'active fw-semibold' : ''}`}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    color: activeTab === tab ? 'var(--gold-deep)' : 'var(--text-secondary)',
                    background: 'transparent',
                    border: 'none',
                    borderBottom:
                      activeTab === tab ? '2px solid var(--gold)' : '2px solid transparent',
                  }}
                >
                  {tab === 'description' ? 'Description' : `Reviews (${product.reviewsCount})`}
                </button>
              </li>
            ))}
          </ul>
          <div className="py-4">
            {activeTab === 'description' ? (
              <div className="text-secondary">
                <p>{product.description}</p>
                <ul className="small">
                  {product.material && <li>Material: {product.material}</li>}
                  {product.fit && <li>Fit: {product.fit}</li>}
                  {product.colors.length > 0 && <li>Colors: {product.colors.join(', ')}</li>}
                  {product.sizes.length > 0 && <li>Sizes: {product.sizes.join(', ')}</li>}
                </ul>
              </div>
            ) : (
              <Reviews itemId={product.id} count={product.reviewsCount} />
            )}
          </div>
        </div>

        {related.data?.length > 0 && (
          <div className="mt-5">
            <h3 className="section-title mb-4">You May Also Like</h3>
            <div className="row g-4">
              {related.data.map((p) => (
                <div className="col-6 col-md-3" key={p.id}>
                  <ProductCard product={p} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
