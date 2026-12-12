import React from 'react';
import { Link } from 'react-router-dom';
import Logo from '../../assets/icons/logo-1.png';
import { LinkData } from '../../data/siteData';
import './footer.css';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="boutique-footer">
      <div className="container">
        <div className="row gy-4 footer-main-row">
          {/* Brand */}
          <div className="col-lg-4 col-md-6">
            <div className="d-flex align-items-center gap-2 mb-3">
              <img src={Logo} alt="BRUNEA Boutique House" className="footer-logo" />

              <div className="d-flex flex-column lh-1">
                <span className="navbar-brand-mark" style={{ color: 'var(--ivory)' }}>
                  BRUNEA
                </span>
                <span className="navbar-brand-tagline footer-brand-tagline">Boutique House</span>
              </div>
            </div>

            <p className="footer-description small mb-3">
              BRUNEA Boutique House — Indian saree elegance, rooted in heritage and curated for the
              modern woman.
            </p>

            <div className="footer-socials">
              {/* <a
                href="https://facebook.com"
                className="footer-social"
                aria-label="Facebook"
                target="_blank"
                rel="noopener noreferrer"
              >
                <i className="bi bi-facebook" />
              </a> */}

              <a
                href={LinkData.Instagram_url || 'https://instagram.com'}
                className="footer-social"
                aria-label="Instagram"
                target="_blank"
                rel="noopener noreferrer"
              >
                <i className="bi bi-instagram" />
              </a>

              <a
                href={LinkData.email}
                className="footer-social"
                aria-label="email"
                target="_blank"
                rel="noopener noreferrer"
              >
                <i className="bi bi-envelope-fill" />
              </a>
            </div>
          </div>

          {/* Shop */}
          <div className="col-lg-2 col-md-6 col-6 footer-column">
            <h5>Shop</h5>
            <Link to="/collections">Collections</Link>
            <Link to="/new-arrivals">New Arrivals</Link>
            <Link to="/offers">Offers</Link>
            <Link to="/lookbook">Lookbook</Link>
          </div>

          {/* Company */}
          <div className="col-lg-2 col-md-6 col-6 footer-column">
            <h5>Company</h5>
            <Link to="/about">About Us</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/testimonials">Testimonials</Link>
            <Link to="/faq">FAQ</Link>
          </div>

          {/* Account */}
          <div className="col-lg-2 col-md-6 col-6 footer-column">
            <h5>Account</h5>
            <Link to="/profile">My Profile</Link>
            <Link to="/orders">Order History</Link>
            <Link to="/wishlist">Wishlist</Link>
            <Link to="/cart">Cart</Link>
          </div>

          {/* Contact */}
          <div className="col-lg-2 col-md-6 footer-column footer-contact">
            <h5>Contact</h5>

            <div className="footer-contact-item">
              <i className="bi bi-geo-alt" aria-hidden="true" />
              <span>{LinkData.address}</span>
            </div>

            <div className="footer-contact-item">
              <i className="bi bi-envelope" aria-hidden="true" />
              <a href={`mailto:${LinkData.email}`}>{LinkData.email}</a>
            </div>

            <div className="footer-contact-item">
              <i className="bi bi-telephone" aria-hidden="true" />
              <a href={`tel:+91${LinkData.contact_num}`}>+91 {LinkData.contact_num}</a>
            </div>
          </div>
        </div>

        <hr className="footer-divider" />

        <div className="footer-bottom">
          <p>&copy; {year} BRUNEA Boutique House. All rights reserved.</p>

          <Link to="/faq">Privacy Policy</Link>
        </div>
      </div>
    </footer>
  );
}
