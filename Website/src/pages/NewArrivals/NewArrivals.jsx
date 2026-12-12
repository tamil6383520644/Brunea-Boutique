import React from 'react';
import SEO from '../../components/common/SEO';
import Reveal from '../../components/common/Reveal';
import ProductCard from '../../components/products/ProductCard';
import {
  EmptyState,
  ErrorState,
  ProductCardSkeleton,
} from '../../components/common/StateComponents';
import useApi from '../../hooks/useApi';
import { catalogApi } from '../../services/api';
import { toProduct } from '../../utils/product';

export default function NewArrivals() {
  const {
    data: items,
    loading,
    error,
  } = useApi(
    () => catalogApi.items({ sort: 'newest', limit: 12 }).then((res) => res.data.map(toProduct)),
    []
  );

  return (
    <>
      <SEO
        title="New Arrivals"
        description="Explore the latest arrivals at BRUNEA — fresh silhouettes and premium fabrics just landed."
        keywords="new arrivals, latest BRUNEA, new dresses, women BRUNEA new collection"
      />
      <div className="container section-padding-sm" style={{ paddingTop: '2rem' }}>
        <Reveal className="text-center mb-5">
          <span className="eyebrow">Just Landed</span>
          <h1 className="section-title">
            New <em>Arrivals</em>
          </h1>
          <div className="divider-accent"></div>
          <p className="section-subtitle mx-auto">
            Be the first to discover our latest pieces, fresh from the atelier.
          </p>
        </Reveal>

        {error ? (
          <ErrorState message={error.message} />
        ) : loading ? (
          <div className="row g-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div className="col-6 col-md-4 col-lg-3" key={i}>
                <ProductCardSkeleton />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon="bi-stars"
            title="Nothing new just yet"
            message="Check back soon for fresh arrivals."
          />
        ) : (
          <div className="row g-4 reveal-stagger reveal-visible">
            {items.map((product) => (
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
