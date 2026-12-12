import React from 'react';
import { Link } from 'react-router-dom';
import Reveal from '../common/Reveal';
import SmartImage from '../common/SmartImage';
import useApi from '../../hooks/useApi';
import { catalogApi, mediaUrl } from '../../services/api';

// Fallback photos and icons for categories that have no image set in the dashboard.
const categoryImages = {
  sarees: 'photo-1610030469983-98e550d6193c',
  'designer-sarees': 'photo-1595777457583-95e059d581b8',
  lehengas: 'photo-1509631179647-0177331693ae',
  'salwar-suits': 'photo-1496747611176-843222e1e57c',
  kurtis: 'photo-1551163943-3f6a855d1153',
  bridal: 'photo-1769500804057-ca1391bf4617',
  'party-wear': 'photo-1544022613-e87ca75a784a',
  jewellery: 'photo-1591369822096-ffd140ec948f',
  accessories: 'photo-1591369822096-ffd140ec948f',
};

const categoryIcons = {
  sarees: 'bi-flower1',
  lehengas: 'bi-stars',
  'salwar-suits': 'bi-vest',
  kurtis: 'bi-vest',
  jewellery: 'bi-gem',
  accessories: 'bi-bag-heart',
};

const imageFor = (cat) =>
  mediaUrl(cat.image) ||
  (categoryImages[cat.slug] &&
    `https://images.unsplash.com/${categoryImages[cat.slug]}?w=600&h=800&fit=crop&q=80&auto=format`);

const categoryCopy = {
  sarees: 'Handloom weaves for everyday grace',
  'designer-sarees': 'Contemporary silhouettes, traditional soul',
  lehengas: 'Statement pieces for your biggest days',
  'salwar-suits': 'Effortless elegance, hand-embroidered',
  bridal: 'Heirloom pieces for the woman who says yes',
  'party-wear': 'Shimmer that moves with you',
  kurtis: 'Everyday comfort, handcrafted prints',
  jewellery: 'The finishing touch, hand-set in gold',
  accessories: 'The finishing touch, hand-set in gold',
};

export default function CategoryShowcase() {
  const { data } = useApi(() => catalogApi.categories(), []);
  const categories = (data || []).map((c) => ({
    id: c.slug,
    name: c.category_name,
    image: imageFor(c),
    icon: categoryIcons[c.slug] || 'bi-flower2',
    copy: categoryCopy[c.slug] || `Explore now`,
  }));
  // Tiles for categories with a photo, a compact list for the rest.
  const featured = categories.filter((c) => c.image).slice(0, 4);
  const rest = categories.filter((c) => !featured.includes(c));

  if (!categories.length) return null;

  return (
    <section className="section-padding" aria-labelledby="category-heading">
      <div className="container-wide">
        <Reveal className="text-center mb-5">
          <span className="eyebrow justify-content-center d-flex">Shop by Category</span>
          <h2 id="category-heading" className="section-title">
            Curated for Every <em>Occasion</em>
          </h2>
          <div className="divider-accent"></div>
          <p className="section-subtitle mx-auto">
            From timeless handwoven sarees to exquisite bridal couture, BRUNEA Boutique House brings
            together thoughtfully curated collections for every celebration, special moment, and
            expression of personal style.
          </p>
        </Reveal>

        <div className="row g-3 g-lg-4">
          {featured.map((cat, idx) => (
            <div className={`col-6 col-lg-${idx < 2 ? 3 : 3}`} key={cat.id}>
              <Reveal variant="scale" style={{ transitionDelay: `${idx * 0.08}s` }}>
                <Link
                  to={`/collections?category=${cat.id}`}
                  className="category-tile img-zoom-wrap"
                >
                  <SmartImage
                    src={cat.image}
                    alt={`${cat.name} — ${cat.copy}`}
                    icon={cat.icon}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div className="category-tile-overlay"></div>
                  <div className="category-tile-label">
                    <p className="mb-0 small" style={{ opacity: 0.85, letterSpacing: '1px' }}>
                      {String(idx + 1).padStart(2, '0')}
                    </p>
                    <h5 className="mb-0" style={{ color: '#fff' }}>
                      {cat.name}
                    </h5>
                  </div>
                </Link>
              </Reveal>
            </div>
          ))}
        </div>

        <div className="row g-3 g-lg-4 mt-1">
          {rest.map((cat, idx) => (
            <div className="col-6 col-md-4" key={cat.id}>
              <Reveal variant="scale" style={{ transitionDelay: `${idx * 0.08}s` }}>
                <Link
                  to={`/collections?category=${cat.id}`}
                  className="d-flex flex-column flex-sm-row align-items-center text-center text-sm-start gap-2 gap-sm-3 p-3 card-surface card-shadow h-100"
                >
                  <div
                    className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: 52, height: 52, background: 'rgba(var(--gold-rgb),0.12)' }}
                  >
                    <i
                      className={`bi ${cat.icon}`}
                      style={{ color: 'var(--gold-deep)', fontSize: '1.3rem' }}
                    ></i>
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <h6 className="mb-0">{cat.name}</h6>
                    <p className="text-muted small mb-0">{cat.copy}</p>
                  </div>
                </Link>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
