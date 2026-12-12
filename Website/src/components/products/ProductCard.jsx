import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import StarRating from '../common/StarRating';
import SmartImage from '../common/SmartImage';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';
import { formatCurrency, calcDiscountPercent } from '../../utils/formatCurrency';
import { defaultSelection } from '../../utils/product';

export default function ProductCard({ product }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const wishlisted = isWishlisted(product.id);
  const discountPct = calcDiscountPercent(product.price, product.discountPrice);

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!product.inStock) return;
    // Items with several colors or sizes need a choice first.
    const choice = defaultSelection(product);
    const needsChoice = product.variants.length > 1 || product.sizes.length > 1;
    if (!choice || needsChoice) {
      navigate(`/product/${product.id}`);
      return;
    }
    addToCart(product, { ...choice, qty: 1 });
  };

  const handleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  return (
    <div className="product-card-3d card-surface card-shadow h-100 position-relative overflow-hidden">
      <Link
        to={`/product/${product.id}`}
        className="text-decoration-none"
        style={{ color: 'inherit' }}
      >
        <div className="img-zoom-wrap position-relative">
          <SmartImage
            src={product.images[0]}
            alt={`${product.name}${product.category ? ` — ${product.category}` : ''} by BRUNEA`}
            className="product-thumb"
            icon="bi-flower2"
          />
          <div className="position-absolute top-0 start-0 p-2 d-flex flex-column gap-1">
            {product.isNew && <span className="badge-boutique shimmer-badge text-dark">New</span>}
            {discountPct > 0 && (
              <span
                className="badge"
                style={{
                  borderRadius: 50,
                  fontSize: '0.68rem',
                  background: 'var(--wine)',
                  letterSpacing: '0.5px',
                }}
              >
                -{discountPct}%
              </span>
            )}
            {product.madeToOrder && (
              <span className="badge bg-dark" style={{ borderRadius: 50, fontSize: '0.68rem' }}>
                Made to Order
              </span>
            )}
            {!product.inStock && (
              <span
                className="badge bg-secondary"
                style={{ borderRadius: 50, fontSize: '0.68rem' }}
              >
                Out of Stock
              </span>
            )}
          </div>

          <button
            className="position-absolute top-0 end-0 m-2 btn btn-sm rounded-circle d-flex align-items-center justify-content-center"
            style={{
              width: 38,
              height: 38,
              background: 'rgba(255,255,255,0.92)',
              border: 'none',
            }}
            onClick={handleWishlist}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            <i
              className={`bi ${wishlisted ? 'bi-heart-fill' : 'bi-heart'}`}
              style={{ color: wishlisted ? 'var(--wine)' : '#333' }}
            ></i>
          </button>

          <div
            className="quick-add-overlay position-absolute bottom-0 start-0 end-0 p-2 text-center"
            style={{
              background: 'linear-gradient(180deg, transparent, rgba(0,0,0,0.6))',
            }}
          >
            <button
              className="btn btn-sm w-100"
              onClick={handleQuickAdd}
              disabled={!product.inStock}
              style={{
                background: 'var(--ivory)',
                color: 'var(--ink)',
                borderRadius: 2,
                fontWeight: 500,
                letterSpacing: '0.5px',
                fontSize: '0.78rem',
                textTransform: 'uppercase',
              }}
            >
              <i className="bi bi-bag-plus me-1"></i>{' '}
              {product.variants.length > 1 || product.sizes.length > 1
                ? 'Choose Options'
                : 'Quick Add'}
            </button>
          </div>
        </div>

        <div className="p-3">
          <p
            className="text-uppercase small mb-1"
            style={{
              color: 'var(--gold-deep)',
              fontSize: '0.66rem',
              letterSpacing: '1.5px',
            }}
          >
            {product.category}
          </p>
          <h6
            className="mb-1 text-truncate"
            style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem' }}
          >
            {product.name}
          </h6>
          {product.reviewsCount > 0 ? (
            <StarRating rating={product.rating} count={product.reviewsCount} />
          ) : (
            <span className="text-muted small">No reviews yet</span>
          )}
          <div className="d-flex align-items-center flex-wrap column-gap-2 mt-2">
            <span className="fw-semibold">
              {formatCurrency(product.discountPrice || product.price)}
            </span>
            {product.discountPrice && (
              <span className="text-muted text-decoration-line-through small">
                {formatCurrency(product.price)}
              </span>
            )}
          </div>
        </div>
      </Link>
    </div>
  );
}
