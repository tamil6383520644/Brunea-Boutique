import React from 'react';
import { Link } from 'react-router-dom';
import useTilt3D from '../../hooks/useTilt3D';
import banner from '../../assets/images/banner-2.png';
import Video from '../../assets/videos/bannerVideo.mp4';

export default function Hero() {
  const tilt = useTilt3D(6);

  const getYear = new Date().getFullYear();

  return (
    <section className="hero-section" aria-label="BRUNEA Boutique House hero banner">
      {/* Background Image */}
      {/* <div
        className="hero-video-bg"
        style={{
          backgroundImage: `url(${banner})`,
        }}
        aria-hidden="true"
      /> */}

      <video className="hero-video" autoPlay muted loop playsInline preload="auto">
        <source src={Video} type="video/mp4" />
      </video>

      {/* Dark Gradient Overlay */}
      <div className="hero-overlay" aria-hidden="true" />

      {/* Floating 3D Ornament */}
      {/* <div
        ref={tilt.ref}
        onMouseMove={tilt.handleMouseMove}
        onMouseLeave={tilt.handleMouseLeave}
        className="tilt-3d d-none d-lg-block position-absolute float-el"
        style={{
          top: '16%',
          right: '9%',
          zIndex: 2,
          width: 160,
          height: 160,
        }}
        aria-hidden="true"
      >
        <div
          className="rounded-circle glass-panel h-100 w-100 d-flex align-items-center justify-content-center"
          style={{
            border: '1px solid rgba(201,161,90,0.45)',
          }}
        >
          <i
            className="bi bi-gem"
            style={{
              fontSize: '2.4rem',
              color: 'var(--gold-light)',
            }}
          />
        </div>
      </div> */}

      {/* Decorative Circle */}
      <div
        className="d-none d-lg-block position-absolute float-el-delay"
        style={{
          bottom: '24%',
          left: '6%',
          zIndex: 2,
          opacity: 0.8,
        }}
        aria-hidden="true"
      >
        <div
          className="rounded-circle spin-slow"
          style={{
            width: 68,
            height: 68,
            border: '1px dashed rgba(228,205,154,0.55)',
          }}
        />
      </div>

      {/* Hero Content */}
      <div className="container-wide hero-content">
        <div className="row">
          <div className="col-lg-8 col-xl-7">
            <span className="hero-eyebrow hero-anim-1 mb-4">
              The Festive &amp; Bridal Edit, {getYear}
            </span>

            <h1 className="hero-title hero-anim-2 mb-4">
              Handwoven for <em>every</em>
              <br className="d-none d-sm-block" />
              Celebration
            </h1>

            <p className="hero-subtitle hero-anim-3 mb-4 mb-md-5">
              BRUNEA Boutique House curates exquisite Kanjivarams, intricately embellished bridal
              lehengas, and timeless Chikankari ensembles — thoughtfully crafted to celebrate the
              beauty of tradition and the elegance of the modern woman.
            </p>

            <div className="hero-anim-4 d-flex flex-wrap gap-3">
              <Link to="/collections" className="btn-boutique-outline">
                Explore The Collection
              </Link>

              <Link
                to="/collections?collection=bridal-collections"
                className="btn-boutique-outline"
              >
                Shop Bridal Edit
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="hero-scroll-cue" aria-hidden="true">
        <span>SCROLL</span>
        <div className="hero-scroll-line" />
      </div>
    </section>
  );
}
