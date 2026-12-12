import React from 'react';
import Reveal from '../common/Reveal';
import SmartImage from '../common/SmartImage';
import { lookbookImages } from '../../data/siteData';

export default function InstagramGallery() {
  return (
    <section
      className="section-padding"
      style={{ background: 'var(--bg-surface-alt)' }}
      aria-labelledby="gallery-heading"
    >
      <div className="container-wide">
        <Reveal className="text-center mb-5">
          <span className="eyebrow justify-content-center d-flex">@BRUNEA Boutique House</span>
          <h2 id="gallery-heading" className="section-title">
            The Style <em>Gallery</em>
          </h2>
          <div className="divider-accent"></div>
          <p className="section-subtitle mx-auto">
            Real drapes, real moments — a look inside our latest shoots and client celebrations.
          </p>
        </Reveal>

        <div className="masonry-gallery reveal-stagger reveal-visible">
          {lookbookImages.map((img, idx) => (
            <div
              className="masonry-item img-zoom-wrap position-relative"
              key={img.id}
              style={{ height: idx % 3 === 0 ? 380 : 280 }}
            >
              <SmartImage
                src={img.src}
                alt={img.caption}
                icon="bi-camera"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div
                className="position-absolute bottom-0 start-0 end-0 p-3 d-flex align-items-center gap-2"
                style={{
                  background: 'linear-gradient(180deg, transparent, rgba(0,0,0,0.65))',
                }}
              >
                <i className="bi bi-instagram text-white"></i>
                <span className="text-white small">{img.caption}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
