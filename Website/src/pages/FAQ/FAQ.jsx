import React, { useState } from 'react';
import SEO from '../../components/common/SEO';
import Reveal from '../../components/common/Reveal';
import { faqs } from '../../data/siteData';

export default function FAQ() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <>
      <SEO
        title="FAQ"
        description="Frequently asked questions about shipping, returns, sizing, and more at BRUNEA."
        keywords="boutique faq, shipping returns policy, sizing guide"
      />
      <div className="container section-padding-sm" style={{ paddingTop: '2rem' }}>
        <Reveal className="text-center mb-5">
          <span className="eyebrow">Support</span>
          <h1 className="section-title">
            Frequently Asked <em>Questions</em>
          </h1>
          <div className="divider-accent"></div>
        </Reveal>

        <div className="row justify-content-center">
          <div className="col-lg-8">
            {faqs.map((item, idx) => (
              <Reveal key={idx} className="card-surface mb-3 overflow-hidden">
                <button
                  className="btn w-100 text-start d-flex justify-content-between align-items-center p-3"
                  onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)}
                  aria-expanded={openIdx === idx}
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span className="fw-semibold">{item.q}</span>
                  <i
                    className={`bi ${openIdx === idx ? 'bi-dash-circle' : 'bi-plus-circle'}`}
                    style={{ color: 'var(--gold-deep)' }}
                  ></i>
                </button>
                {openIdx === idx && (
                  <div className="px-3 pb-3">
                    <p className="text-secondary small mb-0">{item.a}</p>
                  </div>
                )}
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
