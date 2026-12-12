import React from 'react';
import SEO from '../../components/common/SEO';
import Reveal from '../../components/common/Reveal';
import SmartImage from '../../components/common/SmartImage';
import CountUp from '../../components/common/CountUp';
import Image from '../../assets/images/banner-1.png';

const team = [
  {
    name: 'Meera Krishnan',
    role: 'Founder & Creative Director',
    img: 'photo-1573496359142-b8d87734a5a2',
  },
  {
    name: 'Ananya Iyer',
    role: 'Head of Design',
    img: 'photo-1580489944761-15a19d654956',
  },
  {
    name: 'Lakshmi Narayan',
    role: 'Textile Curator, Kanchipuram',
    img: 'photo-1544005313-94ddf0286df2',
  },
  {
    name: 'Divya Menon',
    role: 'Bridal Trousseau Consultant',
    img: 'photo-1567532939604-b6b5b0db2604',
  },
];

export default function About() {
  return (
    <>
      <SEO
        title="About Us"
        description="Discover BRUNEA's story — a premium BRUNEA ethnic wear boutique dedicated to handloom heritage, artisan craftsmanship, and timeless bridal trousseaus."
        keywords="about BRUNEA, boutique story, handloom saree heritage, indian craftsmanship"
      />
      <section className="section-padding" style={{ paddingTop: '2rem' }}>
        <div className="container-wide">
          <Reveal className="text-center mb-5">
            <span className="eyebrow justify-content-center d-flex">Our Story</span>
            <h1 className="section-title">
              Celebrating Heritage Through <em>Timeless Elegance</em>
            </h1>
            <div className="divider-accent"></div>
            <p className="section-subtitle mx-auto">
              BRUNEA Boutique House brings the beauty of Indian saree traditions to the modern
              woman, where every drape reflects grace, craftsmanship, and understated luxury.
            </p>
          </Reveal>

          <div className="row align-items-center g-5 mb-5">
            <div className="col-lg-6">
              <Reveal variant="left">
                <SmartImage
                  src={Image}
                  alt="BRUNEA atelier where premium sarees and bridal wear are hand-finished"
                  icon="bi-flower2"
                  className="img-fluid"
                  style={{
                    borderRadius: 'var(--radius-md)',
                    width: '100%',
                    height: 460,
                    objectFit: 'cover',
                  }}
                />
              </Reveal>
            </div>
            <div className="col-lg-6">
              <Reveal variant="right">
                <div className="section-title">
                  <h2 className="mb-3">
                    A Celebration of <em>Timeless Craftsmanship</em>
                  </h2>
                </div>
                <p className="mb-3">
                  At BRUNEA Boutique House, we believe a saree is more than a garment — it is an
                  expression of grace, culture, and individuality. Inspired by the rich heritage of
                  Indian textiles and the elegance of modern BRUNEA, we bring together thoughtfully
                  curated saree collections for women who appreciate timeless beauty.
                </p>
                <p>
                  Our collections celebrate the artistry of Indian sarees, from graceful traditional
                  drapes to sophisticated styles for contemporary occasions. Every selection is made
                  with an appreciation for beautiful fabrics, intricate details, elegant colours,
                  and the unique charm that makes each saree special.
                </p>
                <p>
                  At BRUNEA Boutique House, every drape tells a story of elegance — and every
                  occasion becomes an opportunity to express your unique style.
                </p>
              </Reveal>
            </div>
          </div>

          <Reveal variant="scale" className="mb-5">
            <div
              className="row g-4 text-center p-4 p-md-5"
              style={{
                background: 'var(--ivory-deep)',
                borderRadius: 'var(--radius-md)',
              }}
            >
              {[
                { end: 20, suffix: '+', label: 'Saree Collections' },
                { end: 100, suffix: '%', label: 'Quality Commitment' },
                { end: 10, suffix: '+', label: 'Saree Categories' },
                { end: 100, suffix: '%', label: 'Destination for Elegance' },
              ].map((s, i) => (
                <div className="col-6 col-md-3" key={i}>
                  <div className="stat-counter-value">
                    <CountUp end={s.end} suffix={s.suffix} />
                  </div>
                  <p className="text-secondary small mb-0 mt-1 stat-label">{s.label}</p>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal className="text-center mb-5">
            <h2 className="section-title">Our Values</h2>
            <div className="divider-accent"></div>
          </Reveal>
          <Reveal variant="stagger" className="row g-4 mb-5">
            {[
              {
                icon: 'bi-gem',
                title: 'Timeless Elegance',
                desc: 'We celebrate the beauty of Indian sarees through timeless designs that blend traditional charm with contemporary sophistication.',
              },
              {
                icon: 'bi-stars',
                title: 'Quality & Craftsmanship',
                desc: 'Every saree is thoughtfully selected with an appreciation for beautiful fabrics, intricate details, and elegant finishing.',
              },
              {
                icon: 'bi-heart',
                title: 'Customer First',
                desc: 'We believe every woman deserves a special shopping experience, with collections chosen to complement her style and every cherished occasion.',
              },
            ].map((v, i) => (
              <div className="col-md-4" key={i}>
                <div className="card-surface card-shadow h-100 p-4 text-center tilt-3d-card">
                  <i
                    className={`bi ${v.icon}`}
                    style={{ fontSize: '1.9rem', color: 'var(--gold-deep)' }}
                  ></i>
                  <h5 className="mt-3">{v.title}</h5>
                  <p className="text-secondary small mb-0">{v.desc}</p>
                </div>
              </div>
            ))}
          </Reveal>

          {/* <Reveal className="text-center mb-5">
            <h2 className="section-title">Meet The Team</h2>
            <div className="divider-accent"></div>
          </Reveal>
          <Reveal variant="stagger" className="row g-4">
            {team.map((member, i) => (
              <div className="col-6 col-lg-3" key={i}>
                <div className="text-center">
                  <SmartImage
                    src={`https://images.unsplash.com/${member.img}?w=300&h=300&fit=crop&q=80&auto=format`}
                    alt={`${member.name}, ${member.role} at BRUNEA`}
                    icon="bi-person-circle"
                    className="rounded-circle mb-3 img-zoom-wrap"
                    style={{ width: 130, height: 130, objectFit: 'cover' }}
                  />
                  <h6 className="mb-0">{member.name}</h6>
                  <p className="text-muted small">{member.role}</p>
                </div>
              </div>
            ))}
          </Reveal> */}
        </div>
      </section>
    </>
  );
}
