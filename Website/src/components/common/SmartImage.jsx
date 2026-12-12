import React, { useState } from "react";

/**
 * Renders an image with a guaranteed-elegant fallback: if the primary
 * source fails to load (network issue, hotlink block, etc.), it swaps
 * to an on-brand gradient panel with a monogram/icon instead of a
 * broken-image glyph, so the layout never looks broken.
 */
export default function SmartImage({
  src,
  alt,
  className = "",
  style = {},
  icon = "bi-flower2",
  loading = "lazy",
  onLoad,
  ...rest
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`smart-image-fallback d-flex align-items-center justify-content-center ${className}`}
        style={style}
        role="img"
        aria-label={alt}
      >
        <i className={`bi ${icon}`}></i>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={style}
      loading={loading}
      onLoad={onLoad}
      onError={() => setFailed(true)}
      {...rest}
    />
  );
}
