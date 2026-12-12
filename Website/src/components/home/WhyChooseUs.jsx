import React from 'react';
import Reveal from '../common/Reveal';
import CountUp from '../common/CountUp';

const reasons = [
  {
    icon: 'bi-stars',
    title: 'Elegance in Every Drape',
    desc: 'Discover thoughtfully curated sarees that blend timeless Indian traditions with refined elegance for every occasion.',
  },
  {
    icon: 'bi-gem',
    title: 'Curated Saree Collections',
    desc: 'From graceful everyday drapes to exquisite wedding silks, find a collection that reflects your unique style.',
  },
  {
    icon: 'bi-heart',
    title: 'Quality You Can Feel',
    desc: 'Every saree is selected with care, with attention to fabric, intricate details, and beautiful craftsmanship.',
  },
  {
    icon: 'bi-person-check',
    title: 'Personalised Shopping Experience',
    desc: "We're here to help you discover the perfect saree for your celebrations, special occasions, and personal style.",
  },
];

const stats = [
  { end: 100, suffix: '%', label: 'Quality Commitment' },
  { end: 24, suffix: '/7', label: 'Customer Care' },
  { end: 100, suffix: '+', label: 'Saree Collections' },
  { end: 98, suffix: '%', label: 'Client Satisfaction' },
];

export default function WhyChooseUs() {
  return (
    <section className="section-padding" aria-labelledby="why-heading">
      <div className="container-wide">
        <Reveal className="text-center mb-5">
          <span className="eyebrow justify-content-center d-flex">Why BRUNEA</span>
          <h2 id="why-heading" className="section-title">
            Craftsmanship You Can <em>Trace</em>
          </h2>
          <div className="divider-accent"></div>
        </Reveal>

        <Reveal variant="stagger" className="row g-4 mb-5">
          {reasons.map((r, i) => (
            <div className="col-md-6 col-lg-3" key={i}>
              <div className="h-100 p-4 text-center">
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center mx-auto mb-3"
                  style={{
                    width: 64,
                    height: 64,
                    background: 'rgba(var(--gold-rgb),0.12)',
                  }}
                >
                  <i
                    className={`bi ${r.icon}`}
                    style={{ fontSize: '1.5rem', color: 'var(--gold-deep)' }}
                  ></i>
                </div>
                <h6 className="mb-2">{r.title}</h6>
                <p className="text-secondary small mb-0">{r.desc}</p>
              </div>
            </div>
          ))}
        </Reveal>

        <Reveal variant="scale">
          <div
            className="row g-4 text-center p-4 p-md-5"
            style={{
              background: 'var(--ivory-deep)',
              borderRadius: 'var(--radius-md)',
            }}
          >
            {stats.map((s, i) => (
              <div className="col-6 col-md-3" key={i}>
                <div className="stat-counter-value">
                  <CountUp end={s.end} suffix={s.suffix} />
                </div>
                <p className="text-secondary small mb-0 mt-1 stat-label">{s.label}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
