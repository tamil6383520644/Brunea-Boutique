import React from 'react';
import { Link } from 'react-router-dom';
import Reveal from '../common/Reveal';
import SmartImage from '../common/SmartImage';
import useApi from '../../hooks/useApi';
import { preRegisterApi } from '../../services/api';
import { coverOf } from '../../utils/preRegister';
import '../../styles/pre-register.css';

/**
 * Home page banner for the items staff marked "Show in the home page banner".
 * Sold-out items are left out by the backend; with none left the banner disappears.
 */
export default function PreRegisterBanner() {
  const { data } = useApi(() => preRegisterApi.items({ banner: true, limit: 3 }), []);
  const items = data || [];
  if (!items.length) return null;

  const slotsLeft = items.reduce((sum, i) => sum + i.remaining, 0);
  const names = [...new Set(items.map((i) => i.collection_id?.collection_name).filter(Boolean))];

  return (
    <section className="section-padding-sm" aria-labelledby="prereg-banner-heading">
      <div className="container-wide">
        <Reveal variant="scale">
          <Link to="/pre-register" className="prereg-banner p-4 p-md-5">
            <div
              className="position-absolute float-el d-none d-md-block"
              style={{
                top: -40,
                left: -40,
                width: 180,
                height: 180,
                borderRadius: '50%',
                background: 'rgba(var(--gold-rgb),0.1)',
              }}
              aria-hidden="true"
            />
            <div className="row g-4 align-items-center position-relative">
              <div className="col-lg-5">
                <span className="badge-boutique shimmer-badge mb-3 d-inline-block">
                  Pre-register · Limited slots
                </span>
                <h2
                  id="prereg-banner-heading"
                  className="section-title mb-3"
                  style={{ color: '#fff', fontSize: 'clamp(1.8rem, 3vw, 2.6rem)' }}
                >
                  Reserve it <em style={{ color: 'var(--gold-light)' }}>before</em> it arrives
                </h2>
                <p className="mb-4" style={{ color: '#c9c0b3' }}>
                  {names.length ? `${names.join(' · ')} - ` : ''}
                  new pieces on their way to our studio. Only {slotsLeft} slot
                  {slotsLeft === 1 ? '' : 's'} left — pre-register now and we'll send yours as soon
                  as the stock lands.
                </p>
                <span className="btn-boutique-primary">
                  <span>
                    View pre-register collection <i className="bi bi-arrow-right ms-1"></i>
                  </span>
                </span>
              </div>
              <div className="col-lg-7">
                <div className="prereg-banner-items">
                  {items.map((item) => (
                    <div className="prereg-banner-item" key={item._id}>
                      <SmartImage
                        src={coverOf(item)}
                        alt={item.title_name}
                        icon="bi-hourglass-split"
                      />
                      <span className="left">Only {item.remaining} left</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
