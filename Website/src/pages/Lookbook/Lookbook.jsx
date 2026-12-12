import React, { useState } from 'react';
import SEO from '../../components/common/SEO';
import Reveal from '../../components/common/Reveal';
import SmartImage from '../../components/common/SmartImage';
import { lookbookImages } from '../../data/siteData';

export default function Lookbook() {
  const [selected, setSelected] = useState(null);

  return (
    <>
      <SEO
        title="Lookbook"
        description="Explore the BRUNEA lookbook — editorial styling and seasonal BRUNEA inspiration."
        keywords="BRUNEA lookbook, style gallery, editorial BRUNEA"
      />
      <div className="container section-padding-sm" style={{ paddingTop: '2rem' }}>
        <Reveal className="text-center mb-5">
          <span className="eyebrow">Editorial</span>
          <h1 className="section-title">
            The <em>Lookbook</em>
          </h1>
          <div className="divider-accent"></div>
          <p className="section-subtitle mx-auto">
            Styling inspiration from our latest seasonal shoot.
          </p>
        </Reveal>

        <div className="row g-3 reveal-stagger reveal-visible">
          {lookbookImages.map((img) => (
            <div className="col-6 col-md-4" key={img.id}>
              <div
                className="img-zoom-wrap position-relative"
                style={{ cursor: 'pointer' }}
                onClick={() => setSelected(img)}
              >
                <SmartImage
                  src={img.src}
                  alt={img.caption}
                  icon="bi-camera"
                  className="w-100"
                  style={{ height: 320, objectFit: 'cover' }}
                />
                <div
                  className="position-absolute bottom-0 start-0 end-0 p-2 text-white small"
                  style={{
                    background: 'linear-gradient(180deg, transparent, rgba(0,0,0,0.6))',
                  }}
                >
                  {img.caption}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {selected && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center"
          style={{ background: 'rgba(0,0,0,0.85)', zIndex: 2000 }}
          onClick={() => setSelected(null)}
        >
          <button
            className="btn-close btn-close-white position-absolute top-0 end-0 m-4"
            onClick={() => setSelected(null)}
            aria-label="Close"
          ></button>
          <SmartImage
            src={selected.src}
            alt={selected.caption}
            icon="bi-camera"
            style={{ maxHeight: '85vh', maxWidth: '90vw', borderRadius: 12 }}
          />
        </div>
      )}
    </>
  );
}
