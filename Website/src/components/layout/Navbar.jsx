import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Dropdown from 'react-bootstrap/Dropdown';
import { useTheme } from '../../context/ThemeContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import Logo from '../../assets/icons/logo-1.png';

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { cartCount } = useCart();
  const { wishlistCount } = useWishlist();
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/collections?search=${encodeURIComponent(searchTerm.trim())}`);
      setSearchOpen(false);
      setSearchTerm('');
    }
  };

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/collections?category=sarees', label: 'Sarees' },
    { to: '/collections?category=lehengas', label: 'Lehengas' },
    { to: '/collections?collection=bridal-collections', label: 'Bridal' },
    { to: '/collections', label: 'All Collections' },
    { to: '/pre-register', label: 'Pre-register' },
    { to: '/about', label: 'About' },
    { to: '/contact', label: 'Contact' },
  ];

  // Several links share /collections and differ only by query, which NavLink ignores.
  // A link matches when the path matches and the URL has all of its query values;
  // the most specific match wins, so /collections?category=sarees lights up "Sarees" only.
  const linkMatches = (to) => {
    const [path, query = ''] = to.split('?');
    const onPath =
      path === '/'
        ? location.pathname === '/'
        : location.pathname === path || location.pathname.startsWith(`${path}/`);
    if (!onPath) return false;
    const current = new URLSearchParams(location.search);
    return [...new URLSearchParams(query)].every(([key, value]) => current.get(key) === value);
  };
  const activeTo = navLinks
    .filter((link) => linkMatches(link.to))
    .sort((a, b) => b.to.length - a.to.length)[0]?.to;

  return (
    <header className="fixed-top">
      <div
        className="d-none d-md-block text-center py-2"
        style={{
          background: 'var(--ink)',
          color: 'var(--gold-light)',
          fontSize: '0.78rem',
          letterSpacing: '1px',
        }}
      >
        Complimentary styling consultation on all bridal orders &nbsp;·&nbsp; shipping across India
      </div>
      <nav
        className={`navbar navbar-expand-lg boutique-navbar py-3 ${scrolled ? 'shadow-sm' : ''}`}
        aria-label="Main navigation"
      >
        <div className="container">
          <Link
            className="navbar-brand d-flex align-items-center gap-2"
            to="/"
            aria-label="BRUNEA Boutique House"
          >
            <img src={Logo} alt="BRUNEA Boutique House Logo" className="navbar-logo" />

            <span className="d-flex flex-column lh-1">
              <span className="navbar-brand-mark">BRUNEA</span>
              <span className="navbar-brand-tagline">Boutique House</span>
            </span>
          </Link>

          <button
            className="navbar-toggler border-0"
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-controls="mainNav"
            aria-expanded={expanded}
            aria-label="Toggle navigation"
          >
            <i className="bi bi-list" style={{ fontSize: '1.8rem' }}></i>
          </button>

          <div className={`collapse navbar-collapse ${expanded ? 'show' : ''}`} id="mainNav">
            <ul className="navbar-nav mx-auto mb-2 mb-lg-0">
              {navLinks.map((link) => (
                <li className="nav-item" key={link.to}>
                  <Link
                    to={link.to}
                    onClick={() => setExpanded(false)}
                    aria-current={link.to === activeTo ? 'page' : undefined}
                    className={`nav-link nav-link-boutique ${link.to === activeTo ? 'active' : ''}`}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="d-flex align-items-center gap-3 flex-wrap">
              <div className="position-relative">
                <button
                  className="icon-btn"
                  onClick={() => setSearchOpen((s) => !s)}
                  aria-label="Search products"
                >
                  <i className="bi bi-search"></i>
                </button>
                {searchOpen && (
                  <form
                    onSubmit={handleSearchSubmit}
                    className="position-absolute end-0 mt-2 p-2 card-surface card-shadow"
                    style={{ zIndex: 1000, width: 260 }}
                  >
                    <input
                      type="search"
                      autoFocus
                      className="form-control form-control-sm"
                      placeholder="Search products..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      style={{
                        background: 'var(--input-bg)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-color)',
                      }}
                    />
                  </form>
                )}
              </div>

              <Link to="/wishlist" className="icon-btn position-relative" aria-label="Wishlist">
                <i className="bi bi-heart"></i>
                {wishlistCount > 0 && <span className="icon-count">{wishlistCount}</span>}
              </Link>

              <Link to="/cart" className="icon-btn position-relative" aria-label="Shopping cart">
                <i className="bi bi-bag"></i>
                {cartCount > 0 && <span className="icon-count">{cartCount}</span>}
              </Link>

              {/* Account menu: Login / Create account when signed out; Profile / Logout when signed in. */}
              <Dropdown align="end">
                <Dropdown.Toggle
                  as="button"
                  type="button"
                  className="icon-btn account-toggle"
                  aria-label={isAuthenticated ? `Account menu for ${user?.name}` : 'Account menu'}
                  title={isAuthenticated ? user?.name : 'Account'}
                >
                  <i
                    className={`bi ${isAuthenticated ? 'bi-person-check' : 'bi-person-circle'}`}
                  ></i>
                </Dropdown.Toggle>

                <Dropdown.Menu className="account-menu">
                  {isAuthenticated ? (
                    <>
                      <div className="account-menu-header">
                        <div className="fw-semibold text-truncate">{user?.name}</div>
                        <div className="small text-secondary text-truncate">{user?.email}</div>
                      </div>
                      <Dropdown.Divider />
                      <Dropdown.Item as={Link} to="/profile">
                        <i className="bi bi-person me-2"></i>My profile
                      </Dropdown.Item>
                      <Dropdown.Item as={Link} to="/orders">
                        <i className="bi bi-bag-check me-2"></i>My orders
                      </Dropdown.Item>
                      <Dropdown.Divider />
                      <Dropdown.Item
                        as="button"
                        type="button"
                        onClick={() => {
                          logout();
                          navigate('/login');
                        }}
                      >
                        <i className="bi bi-box-arrow-right me-2"></i>Logout
                      </Dropdown.Item>
                    </>
                  ) : (
                    <>
                      <Dropdown.Item as={Link} to="/login">
                        <i className="bi bi-box-arrow-in-right me-2"></i>Login
                      </Dropdown.Item>
                      <Dropdown.Item as={Link} to="/register">
                        <i className="bi bi-person-plus me-2"></i>Create account
                      </Dropdown.Item>
                    </>
                  )}
                </Dropdown.Menu>
              </Dropdown>

              <button
                className="theme-toggle-btn"
                onClick={toggleTheme}
                aria-label="Toggle light/dark theme"
                title="Toggle theme"
              >
                <i className={`bi ${theme === 'light' ? 'bi-moon-stars' : 'bi-sun'}`}></i>
              </button>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
