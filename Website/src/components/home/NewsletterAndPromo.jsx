import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';
import Reveal from '../common/Reveal';
import SmartImage from '../common/SmartImage';
import season_1 from '../../assets/images/season-1.webp';
import season_2 from '../../assets/images/season-2.jpg';
import season_3 from '../../assets/images/season-3.jfif';
import season_4 from '../../assets/images/season-4.jfif';
import season_5 from '../../assets/images/season-5.jfif';
import season_6 from '../../assets/images/season-6.jfif';

export function NewsletterSection() {
  const [email, setEmail] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }
    toast.success('Thank you for subscribing!');
    setEmail('');
  };

  return (
    <section className="section-padding" aria-labelledby="newsletter-heading">
      <div className="container-wide">
        <Reveal variant="scale">
          <div
            className="p-5 py-md-5 text-center position-relative overflow-hidden"
            style={{
              borderRadius: 'var(--radius-md)',
              background: 'linear-gradient(120deg, var(--ink), var(--ink-soft))',
            }}
          >
            <div
              className="position-absolute float-el d-none d-md-block"
              style={{
                top: -20,
                right: 40,
                width: 140,
                height: 140,
                borderRadius: '50%',
                background: 'rgba(var(--gold-rgb),0.1)',
              }}
              aria-hidden="true"
            />
            <i
              className="bi bi-envelope-heart"
              style={{ fontSize: '1.8rem', color: 'var(--gold-light)' }}
            ></i>
            <h2 id="newsletter-heading" className="section-title mt-3" style={{ color: '#fff' }}>
              Join The <em style={{ color: 'var(--gold-light)' }}>BRUNEA Boutique</em> Circle
            </h2>
            <p className="mb-4" style={{ color: '#c9c0b3', maxWidth: 520, margin: '0 auto' }}>
              Subscribe for early access to new weaves, bridal trunk shows, and styling notes from
              our design team.
            </p>
            <form
              onSubmit={handleSubmit}
              className="d-flex flex-column flex-sm-row gap-2 justify-content-center"
              style={{ maxWidth: 460, margin: '0 auto' }}
            >
              <input
                type="email"
                className="form-control"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                style={{ borderRadius: 2, padding: '0.75rem 1.2rem' }}
                aria-label="Email address"
              />
              <button
                type="submit"
                className="btn-boutique-primary"
                style={{ whiteSpace: 'nowrap' }}
              >
                <span>Subscribe</span>
              </button>
            </form>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function PromoBanner() {
  return (
    <section aria-label="Seasonal offer">
      <div className="container-wide">
        <Reveal variant="scale">
          <div
            className="p-4 p-md-5 text-center mb-4 position-relative overflow-hidden"
            style={{
              background:
                'linear-gradient(120deg, rgba(var(--gold-rgb),0.14), rgba(107,16,41,0.08))',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
            }}
          >
            <span className="badge-boutique mb-2 shimmer-badge text-dark">Limited Time</span>
            <h3 className="mb-2" style={{ fontFamily: 'var(--font-display)', fontSize: '1.7rem' }}>
              Festive Edit — Up to 20% Off Ethnic Wear
            </h3>
            <p className="text-secondary mb-0">
              Find this season's coupon codes on our{' '}
              <Link to="/offers" style={{ color: 'var(--gold-deep)', fontWeight: 600 }}>
                Offers page
              </Link>{' '}
              and apply them in your cart.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const seasonalItems = [
  { image: season_1, label: 'Wedding Silk Sarees' },
  { image: season_2, label: 'Festive Saree Edit' },
  { image: season_3, label: 'Everyday Handloom' },
  { image: season_4, label: 'Bridal Kanjivarams' },
  { image: season_5, label: 'Elegant Party Wear' },
  { image: season_6, label: 'Traditional Silk Edit' },
];

export function SeasonalCollection() {
  return (
    <section
      className="section-padding"
      style={{ background: 'var(--bg-surface-alt)' }}
      aria-labelledby="seasonal-heading"
    >
      <div className="container-wide">
        <Reveal className="text-center mb-5">
          <span className="eyebrow justify-content-center d-flex">This Season</span>
          <h2 id="seasonal-heading" className="section-title">
            The Wedding Celebration <em>Edit</em>
          </h2>
          <div className="divider-accent"></div>
          <p className="section-subtitle mx-auto">
            From exquisite handwoven silks to elegant traditional drapes, discover sarees that
            celebrate the beauty of Indian heritage, graceful craftsmanship, and timeless
            femininity.
          </p>
        </Reveal>

        <Reveal variant="stagger" className="row g-3 g-lg-4">
          {seasonalItems.map((item, idx) => (
            <div className="col-md-4" key={idx}>
              <Link
                to="/collections"
                className="d-block img-zoom-wrap position-relative"
                style={{
                  borderRadius: 'var(--radius-md)',
                  overflow: 'hidden',
                  height: 420,
                }}
              >
                <SmartImage
                  src={item.image}
                  alt={item.label}
                  icon="bi-snow2"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div
                  className="position-absolute bottom-0 start-0 end-0 p-3"
                  style={{
                    background: 'linear-gradient(180deg, transparent, rgba(0,0,0,0.6))',
                  }}
                >
                  <span className="text-white fw-semibold">{item.label}</span>
                </div>
              </Link>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
