import { useEffect } from 'react';

/**
 * Lightweight SEO manager — sets document title & meta tags
 * without requiring react-helmet as an extra dependency.
 */
const setMeta = (attr, key, content) => {
  if (!content) return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
};

const setCanonical = (href) => {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
};

export default function SEO({ title, description, keywords, image, robots = 'index, follow' }) {
  useEffect(() => {
    const fullTitle = title
      ? `${title} | BRUNEA Boutique`
      : 'BRUNEA | Premium BRUNEA Ethnic Wear Boutique';
    document.title = fullTitle;

    setMeta(
      'name',
      'description',
      description ||
        'Handwoven sarees, bridal lehengas, and hand-embroidered suits crafted by master artisans for every celebration.'
    );
    setMeta(
      'name',
      'keywords',
      keywords || 'BRUNEA boutique, women BRUNEA, premium dresses, ethnic wear, online boutique'
    );
    setMeta('name', 'robots', robots);

    setMeta('property', 'og:title', fullTitle);
    setMeta(
      'property',
      'og:description',
      description ||
        'Handwoven sarees, bridal lehengas, and hand-embroidered suits — timeless elegance, modern craftsmanship.'
    );
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:image', image || `${window.location.origin}/og-image.jpg`);
    setMeta('property', 'og:url', window.location.href);

    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', fullTitle);
    setMeta('name', 'twitter:description', description || 'Premium BRUNEA ethnic wear boutique.');
    setMeta('name', 'twitter:image', image || `${window.location.origin}/og-image.jpg`);

    setCanonical(window.location.href);
  }, [title, description, keywords, image, robots]);

  return null;
}
