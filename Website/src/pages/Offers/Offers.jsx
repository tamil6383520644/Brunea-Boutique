import React from 'react';
import SEO from '../../components/common/SEO';
import Reveal from '../../components/common/Reveal';
import { EmptyState, ErrorState, LoadingSpinner } from '../../components/common/StateComponents';
import useApi from '../../hooks/useApi';
import { catalogApi } from '../../services/api';
import { formatCurrency } from '../../utils/formatCurrency';
import { toast } from 'react-toastify';

const headline = (c) =>
  c.discount_type === 'percentage'
    ? `${c.discount_value}% OFF`
    : `${formatCurrency(c.discount_value)} OFF`;

const conditions = (c) => {
  const list = [];
  if (c.min_order_value > 0) list.push(`On orders above ${formatCurrency(c.min_order_value)}`);
  if (c.discount_type === 'percentage' && c.max_discount_amount)
    list.push(`Save up to ${formatCurrency(c.max_discount_amount)}`);
  if (c.applicable_to === 'specific_categories' && c.applicable_category_ids?.length) {
    list.push(`Valid on ${c.applicable_category_ids.map((cat) => cat.category_name).join(', ')}`);
  }
  if (c.applicable_to === 'specific_items') list.push('Valid on selected items');
  if (!c.stackable_with_item_discount) list.push('Not valid on items already on sale');
  return list;
};

export default function Offers() {
  const { data: offers, loading, error } = useApi(() => catalogApi.offers(), []);

  const copyCode = (code) => {
    navigator.clipboard?.writeText(code);
    toast.success(`Code "${code}" copied to clipboard`);
  };

  return (
    <>
      <SEO
        title="Offers & Promotions"
        description="Explore current offers, discount codes, and seasonal promotions at BRUNEA."
        keywords="boutique discount, promo codes, sale offers, BRUNEA deals"
      />
      <div className="container section-padding-sm" style={{ paddingTop: '2rem' }}>
        <Reveal className="text-center mb-5">
          <span className="eyebrow">Exclusive Deals</span>
          <h1 className="section-title">
            Offers &amp; <em>Promotions</em>
          </h1>
          <div className="divider-accent"></div>
        </Reveal>

        {loading ? (
          <LoadingSpinner label="Loading offers..." />
        ) : error ? (
          <ErrorState message={error.message} />
        ) : offers.length === 0 ? (
          <EmptyState
            icon="bi-ticket-perforated"
            title="No offers right now"
            message="New offers are added regularly — check back soon."
          />
        ) : (
          <div className="row g-4">
            {offers.map((promo) => (
              <div className="col-md-6 col-lg-4" key={promo._id}>
                <Reveal
                  variant="scale"
                  className="card-surface card-shadow p-4 h-100 text-center tilt-3d-card d-flex flex-column"
                >
                  <i
                    className="bi bi-ticket-perforated"
                    style={{ fontSize: '2rem', color: 'var(--gold-deep)' }}
                  ></i>
                  <h4 className="mt-2 mb-1">{headline(promo)}</h4>
                  {promo.description && (
                    <p className="small text-secondary mb-2">{promo.description}</p>
                  )}
                  <ul className="list-unstyled small text-muted mb-3">
                    {conditions(promo).map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <div className="mt-auto">
                    <div
                      className="d-inline-block px-3 py-2 mb-3"
                      style={{
                        border: '2px dashed var(--gold)',
                        borderRadius: 10,
                        fontFamily: 'monospace',
                        fontWeight: 700,
                        letterSpacing: 2,
                      }}
                    >
                      {promo.code}
                    </div>
                    <p className="text-muted small mb-3">
                      {promo.valid_until
                        ? `Valid until ${new Date(promo.valid_until).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
                        : 'No expiry date'}
                    </p>
                    <button
                      className="btn btn-boutique-dark btn-sm"
                      onClick={() => copyCode(promo.code)}
                    >
                      Copy Code
                    </button>
                  </div>
                </Reveal>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
