import React from 'react';
import SEO from '../../components/common/SEO';
import Reveal from '../../components/common/Reveal';
import StarRating from '../../components/common/StarRating';
import SmartImage from '../../components/common/SmartImage';
import { EmptyState, ErrorState, LoadingSpinner } from '../../components/common/StateComponents';
import useTestimonials from '../../hooks/useTestimonials';

export default function Testimonials() {
  const { testimonials, loading, error } = useTestimonials();

  return (
    <>
      <SEO
        title="Testimonials"
        description="Read what our customers say about their BRUNEA shopping experience."
        keywords="customer reviews, boutique testimonials, client feedback"
      />
      <div className="container section-padding-sm" style={{ paddingTop: '2rem' }}>
        <Reveal className="text-center mb-5">
          <span className="eyebrow">Client Love</span>
          <h1 className="section-title">
            What Our Clients <em>Say</em>
          </h1>
          <div className="divider-accent"></div>
        </Reveal>

        {loading ? (
          <LoadingSpinner label="Loading testimonials..." />
        ) : error ? (
          <ErrorState message={error.message} />
        ) : !testimonials.length ? (
          <EmptyState
            icon="bi-chat-heart"
            title="No testimonials yet"
            message="Our clients' stories will appear here soon."
          />
        ) : (
          <div className="row g-4 reveal-stagger reveal-visible">
            {testimonials.map((t) => (
              <div className="col-md-6" key={t.id}>
                <div className="card-surface card-shadow p-4 h-100 d-flex flex-row gap-3">
                  <SmartImage
                    src={t.avatar}
                    alt={t.name}
                    icon="bi-person-circle"
                    className="rounded-circle"
                    style={{
                      width: 64,
                      height: 64,
                      objectFit: 'cover',
                      flexShrink: 0,
                    }}
                  />
                  <div>
                    <StarRating rating={t.rating} />
                    <p className="text-secondary small my-2 fst-italic">"{t.quote}"</p>
                    <p className="fw-semibold mb-0 small">{t.name}</p>
                    <p className="text-muted small mb-0">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
