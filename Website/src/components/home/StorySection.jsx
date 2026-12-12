import React from 'react';
import { Link } from 'react-router-dom';
import Reveal from '../common/Reveal';
import SmartImage from '../common/SmartImage';
import CountUp from '../common/CountUp';
import about_image from '../../assets/images/about.webp';

export default function StorySection() {
  return (
    <section className="section-padding" aria-labelledby="story-heading">
      <div className="container-wide">
        <div className="row align-items-center g-5">
          <div className="col-lg-6">
            <Reveal variant="left">
              <div className="position-relative">
                <SmartImage
                  src={about_image}
                  alt="BRUNEA atelier — artisans hand-weaving sarees in Salem"
                  icon="bi-flower2"
                  className="img-fluid"
                  style={{
                    borderRadius: 'var(--radius-md)',
                    width: '100%',
                    height: 'auto',
                    objectFit: 'contain',
                  }}
                />
                <div
                  className="position-absolute card-surface card-shadow p-3 float-el-slow d-none d-md-block"
                  style={{ bottom: -30, right: -20, maxWidth: 230 }}
                >
                  <div className="d-flex align-items-center gap-2">
                    <i
                      className="bi bi-award-fill"
                      style={{ color: 'var(--gold-deep)', fontSize: '1.6rem' }}
                    ></i>
                    <div>
                      <p className="fw-semibold mb-0 small">
                        <CountUp end={100} suffix=" %" />
                      </p>
                      <p className="text-muted mb-0" style={{ fontSize: '0.72rem' }}>
                        Weaving Elegance
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
          <div className="col-lg-6">
            <Reveal variant="right">
              <span className="eyebrow">About Our Boutique</span>
              <h2 id="story-heading" className="section-title">
                Where Heritage <em>Meet</em> Modern Elegance
              </h2>
              <p className="text-secondary mb-3">
                At BRUNEA Boutique House, we bring together the timeless beauty of Indian
                craftsmanship and the refined elegance of contemporary BRUNEA. From exquisite
                handwoven sarees to intricately detailed bridal ensembles, every collection is
                thoughtfully curated for the woman who values tradition, individuality, and
                effortless sophistication.
              </p>

              <p className="text-secondary mb-3">
                We believe every garment tells a story. With a special appreciation for artisanal
                details, graceful silhouettes, and quality craftsmanship, we aspire to make every
                occasion feel extraordinary.
              </p>

              <p className="text-secondary mb-4">
                From your first festive celebration to your most cherished bridal moments, BRUNEA
                Boutique House is here to help you discover pieces that feel uniquely yours —
                because every beautiful moment deserves an equally beautiful expression.
              </p>
              <div className="row g-3 mb-4">
                <div className="col-6">
                  <h3 className="text-gradient fw-bold mb-0">
                    <CountUp end={100} suffix="%" />
                  </h3>
                  <p className="text-secondary small">Commitment to Quality</p>
                </div>
                <div className="col-6">
                  <h3 className="text-gradient fw-bold mb-0">
                    <CountUp end={340} suffix="+" />
                  </h3>
                  <p className="text-secondary small">Exclusive Weaves</p>
                </div>
                <div className="col-6">
                  <h3 className="text-gradient fw-bold mb-0">
                    <CountUp end={98} suffix="%" />
                  </h3>
                  <p className="text-secondary small">Client Satisfaction</p>
                </div>
                <div className="col-6">
                  <h3 className="text-gradient fw-bold mb-0">
                    <CountUp end={180} suffix="+" />
                  </h3>
                  <p className="text-secondary small">Artisan Families</p>
                </div>
              </div>
              <Link to="/about" className="btn-boutique-primary">
                <span>Discover Our Journey</span>
              </Link>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
