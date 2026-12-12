import React from 'react';
import { useNavigate } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import ProductCard from '../../components/products/ProductCard';
import { EmptyState } from '../../components/common/StateComponents';
import { useWishlist } from '../../context/WishlistContext';

export default function Wishlist() {
  const { wishlist } = useWishlist();
  const navigate = useNavigate();

  return (
    <>
      <SEO
        title="Wishlist"
        description="Your saved favorite items at BRUNEA."
        robots="noindex, follow"
      />
      <div className="container section-padding-sm" style={{ paddingTop: '2rem' }}>
        <h1 className="section-title mb-4">
          My <em>Wishlist</em>
        </h1>

        {wishlist.length === 0 ? (
          <EmptyState
            icon="bi-heart"
            title="Your wishlist is empty"
            message="Save your favorite pieces here to shop them later."
            actionLabel="Explore Collections"
            onAction={() => navigate('/collections')}
          />
        ) : (
          <div className="row g-4 reveal-stagger reveal-visible">
            {wishlist.map((product) => (
              <div className="col-6 col-md-4 col-lg-3" key={product.id}>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
