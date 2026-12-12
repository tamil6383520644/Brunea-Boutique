import React from "react";

export default function StarRating({ rating = 0, count, size = "0.85rem" }) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  const stars = [];
  for (let i = 0; i < 5; i++) {
    if (i < full) stars.push("bi-star-fill");
    else if (i === full && half) stars.push("bi-star-half");
    else stars.push("bi-star");
  }
  return (
    <span className="rating-stars d-inline-flex flex-wrap align-items-center gap-1" style={{ fontSize: size }}>
      {stars.map((cls, idx) => (
        <i key={idx} className={`bi ${cls}`} aria-hidden="true"></i>
      ))}
      {count !== undefined && (
        <span className="text-muted ms-1" style={{ fontSize: "0.78rem" }}>
          ({count})
        </span>
      )}
    </span>
  );
}
