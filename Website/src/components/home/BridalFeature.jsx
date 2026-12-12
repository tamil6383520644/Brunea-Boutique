import React from 'react';
import { Link } from 'react-router-dom';
import Reveal from '../common/Reveal';
import SmartImage from '../common/SmartImage';
import Image from '../../assets/images/home-1.jpg';

export default function BridalFeature() {
  return (
    <section className="section-padding" aria-labelledby="bridal-heading">
      <div className="container-wide">
        <div
          className="row align-items-stretch g-0 feature-split card-shadow"
          style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden' }}
        >
          <div
            className="col-lg-6 feature-split-image"
            style={{
              minHeight: '480px',
              overflow: 'hidden',
            }}
          >
            <SmartImage
              src={Image}
              alt="Bridal saree and lehenga collection at BRUNEA"
              icon="bi-heart"
              style={{
                width: '100%',
                height: '480px',
                display: 'block',
                objectFit: 'cover',
              }}
            />
          </div>
          <div
            className="col-lg-6 d-flex align-items-center"
            style={{ background: 'var(--ink)', color: 'var(--ivory)' }}
          >
            <Reveal variant="right" className="p-4 p-md-5">
              <span className="hero-eyebrow" style={{ color: 'var(--gold-light)' }}>
                The Bridal Edit
              </span>
              <h2
                id="bridal-heading"
                className="section-title mt-3"
                style={{ color: 'var(--ivory)' }}
              >
                Your Forever Begins with <em style={{ color: 'var(--gold-light)' }}>BRUNEA</em>
              </h2>
              <p className="mb-4" style={{ color: '#cfc6ba', lineHeight: 1.85 }}>
                Discover extraordinary bridal lehengas, intricate zardozi artistry, and exquisite
                kundan embellishments, handcrafted to make you unforgettable. Your wedding deserves
                more than an outfit - it deserves a masterpiece made just for you.
              </p>
              <div className="d-flex flex-wrap gap-3">
                <Link
                  to="/collections?collection=bridal-collections"
                  className="btn-boutique-outline"
                >
                  Shop Bridal Collection
                </Link>
                <Link to="/contact" className="btn-boutique-outline">
                  Book Consultation
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
