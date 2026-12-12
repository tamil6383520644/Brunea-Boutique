import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import SEO from '../../components/common/SEO';
import ProductCard from '../../components/products/ProductCard';
import ProductFilters, { emptyFilters } from '../../components/products/ProductFilters';
import {
  ProductCardSkeleton,
  EmptyState,
  ErrorState,
} from '../../components/common/StateComponents';
import useApi from '../../hooks/useApi';
import { catalogApi } from '../../services/api';
import { toProduct } from '../../utils/product';

const PAGE_SIZE = 12;

// Storefront sort options -> backend `sort` presets.
const SORTS = {
  newest: 'newest',
  'price-low': 'price_asc',
  'price-high': 'price_desc',
  rating: 'rating',
  discount: 'discount',
};

// Round the most expensive item up so the slider ends on a nice number.
const priceCapFor = (max) => (max > 0 ? Math.ceil(max / 1000) * 1000 : 0);

export default function Collections() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [sortBy, setSortBy] = useState('newest');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [filters, setFilters] = useState(() => ({
    ...emptyFilters(),
    category: searchParams.get('category') || 'all',
  }));
  const [page, setPage] = useState(1);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const searchTerm = searchParams.get('search') || '';
  const collectionSlug = searchParams.get('collection') || '';

  const options = useApi(() => Promise.all([catalogApi.categories(), catalogApi.filters()]), []);
  const [categories, facets] = options.data || [[], null];
  const priceCap = priceCapFor(facets?.max_price);

  const collection = useApi(
    () => (collectionSlug ? catalogApi.collection(collectionSlug) : Promise.resolve(null)),
    [collectionSlug]
  );

  // Keep the category filter in step with links like /collections?category=sarees.
  useEffect(() => {
    const cat = searchParams.get('category');
    setFilters((f) => ({ ...f, category: cat || 'all' }));
  }, [searchParams]);

  // Any filter/sort/search change starts again from page 1.
  const queryKey = JSON.stringify({ filters, sortBy, searchTerm, collectionSlug, priceCap });
  useEffect(() => setPage(1), [queryKey]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const priceMax = filters.priceMax ?? priceCap;
    catalogApi
      .items({
        category: filters.category !== 'all' ? filters.category : undefined,
        collection: collectionSlug || undefined,
        max_price: priceCap && priceMax < priceCap ? priceMax : undefined,
        size: filters.sizes,
        color: filters.colors,
        min_rating: filters.minRating || undefined,
        availability: filters.inStockOnly ? 'in_stock' : undefined,
        on_discount: filters.onSale ? 'true' : undefined,
        search: searchTerm || undefined,
        sort: SORTS[sortBy],
        page,
        limit: PAGE_SIZE,
      })
      .then((res) => {
        if (cancelled) return;
        const next = res.data.map(toProduct);
        setProducts((prev) => (page === 1 ? next : [...prev, ...next]));
        setTotal(res.pagination.total);
      })
      .catch((e) => !cancelled && setError(e))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey, page]);

  const clearParam = (key) => {
    searchParams.delete(key);
    setSearchParams(searchParams);
  };

  const resetAll = () => {
    setFilters(emptyFilters(priceCap));
    setSearchParams({});
  };

  const filterPanel = (
    <ProductFilters
      filters={filters}
      setFilters={setFilters}
      categories={categories}
      sizes={facets?.sizes}
      colors={facets?.colors}
      priceCap={priceCap}
    />
  );

  const heading = collection.data?.collection_name;

  return (
    <>
      <SEO
        title={heading || 'Collections'}
        description="Browse BRUNEA's full collection of handwoven sarees, designer sarees, bridal lehengas, salwar suits, and hand-set accessories."
        keywords="designer sarees online, bridal lehenga, salwar suit, ethnic wear collection, kanjivaram silk saree"
      />
      <div className="container-wide section-padding-sm" style={{ paddingTop: '2rem' }}>
        <div className="mb-5 text-center">
          <span className="eyebrow d-inline-flex">Shop The Collection</span>
          <h1 className="section-title mb-1">
            {heading ? (
              <em>{heading}</em>
            ) : (
              <>
                All <em>Collections</em>
              </>
            )}
          </h1>
          {collectionSlug && (
            <p className="text-secondary mb-1">
              {collection.error ? 'This collection is not available right now. ' : ''}
              <button className="btn btn-sm btn-link p-0" onClick={() => clearParam('collection')}>
                Show all collections
              </button>
            </p>
          )}
          {searchTerm && (
            <p className="text-secondary">
              Showing results for "<strong>{searchTerm}</strong>"{' '}
              <button className="btn btn-sm btn-link p-0" onClick={() => clearParam('search')}>
                Clear
              </button>
            </p>
          )}
        </div>

        <div className="row g-4">
          <div className="col-lg-3 d-none d-lg-block">{filterPanel}</div>

          <div className="col-12 d-lg-none mb-2">
            <button
              className="btn btn-outline-secondary w-100"
              onClick={() => setShowFiltersMobile((s) => !s)}
            >
              <i className="bi bi-sliders me-2"></i>
              {showFiltersMobile ? 'Hide Filters' : 'Show Filters'}
            </button>
            {showFiltersMobile && <div className="mt-3">{filterPanel}</div>}
          </div>

          <div className="col-lg-9">
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
              <p className="text-secondary mb-0 small">
                {loading && page === 1
                  ? 'Loading…'
                  : `${total} product${total === 1 ? '' : 's'} found`}
              </p>
              <select
                className="form-select form-select-sm w-auto"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{
                  background: 'var(--input-bg)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                }}
                aria-label="Sort products"
              >
                <option value="newest">Newest</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="discount">Biggest Discount</option>
              </select>
            </div>

            {error ? (
              <ErrorState message={error.message} />
            ) : loading && page === 1 ? (
              <div className="row g-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div className="col-6 col-md-4" key={i}>
                    <ProductCardSkeleton />
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <EmptyState
                icon="bi-search"
                title="No products found"
                message="Try adjusting your filters or search terms."
                actionLabel="Reset Filters"
                onAction={resetAll}
              />
            ) : (
              <>
                <div className="row g-4 reveal-stagger reveal-visible">
                  {products.map((product) => (
                    <div className="col-6 col-md-4" key={product.id}>
                      <ProductCard product={product} />
                    </div>
                  ))}
                </div>
                {products.length < total && (
                  <div className="text-center mt-5">
                    <button
                      className="btn-boutique-dark"
                      onClick={() => setPage((p) => p + 1)}
                      disabled={loading}
                    >
                      {loading ? 'Loading…' : `Load More (${total - products.length} more)`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
