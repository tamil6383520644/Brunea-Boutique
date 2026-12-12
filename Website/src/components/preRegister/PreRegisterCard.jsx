import React from "react";
import { Link } from "react-router-dom";
import SmartImage from "../common/SmartImage";
import { formatCurrency } from "../../utils/formatCurrency";
import { bookedPercent, coverOf, formatDate, isHot } from "../../utils/preRegister";
import "../../styles/pre-register.css";

// Laid out like the collection's ProductCard; the whole card opens the item page.
export default function PreRegisterCard({ item }) {
  const hot = isHot(item);
  const discountPct = item.mrp > item.price ? Math.round(((item.mrp - item.price) / item.mrp) * 100) : 0;

  return (
    <div className="product-card-3d card-surface card-shadow h-100 position-relative overflow-hidden">
      <Link to={`/pre-register/${item._id}`} className="text-decoration-none" style={{ color: "inherit" }}>
        <div className="img-zoom-wrap position-relative">
          <SmartImage src={coverOf(item)} alt={item.title_name} className="product-thumb" icon="bi-hourglass-split" />
          <div className="position-absolute top-0 start-0 p-2 d-flex flex-column align-items-start gap-1">
            <span className={`prereg-ribbon ${hot ? "is-hot" : ""}`}>
              {hot ? `Only ${item.remaining} left` : "Pre-register"}
            </span>
            {discountPct > 0 && (
              <span
                className="badge"
                style={{ borderRadius: 50, fontSize: "0.68rem", background: "var(--wine)", letterSpacing: "0.5px" }}
              >
                -{discountPct}%
              </span>
            )}
          </div>
          {item.expected_date && (
            <div className="prereg-card-eta">
              <i className="bi bi-truck me-1"></i>Expected by {formatDate(item.expected_date)}
            </div>
          )}
        </div>

        <div className="p-3">
          <p
            className="text-uppercase small mb-1 text-truncate"
            style={{ color: "var(--gold-deep)", fontSize: "0.66rem", letterSpacing: "1.5px" }}
          >
            {item.collection_id?.collection_name || "Pre-register"}
          </p>
          <h6 className="mb-1 text-truncate" style={{ fontFamily: "var(--font-display)", fontSize: "1.05rem" }}>
            {item.title_name}
          </h6>
          <div className="d-flex align-items-center flex-wrap column-gap-2">
            <span className="fw-semibold">{formatCurrency(item.price)}</span>
            {discountPct > 0 && (
              <span className="text-muted text-decoration-line-through small">{formatCurrency(item.mrp)}</span>
            )}
          </div>

          {item.variants?.length > 0 && (
            <div className="d-flex align-items-center gap-1 mt-2" aria-label={`${item.variants.length} colors`}>
              {item.variants.slice(0, 5).map((v) => (
                <span
                  key={v.color}
                  className="prereg-swatch"
                  title={v.color}
                  style={{ background: v.color_hex || "var(--bg-surface-alt)" }}
                />
              ))}
              {item.variants.length > 5 && <span className="small text-muted">+{item.variants.length - 5}</span>}
            </div>
          )}

          <div className="d-flex justify-content-between small mt-2 mb-1">
            <span className="text-secondary">
              {item.booked_count} of {item.total_slots} reserved
            </span>
            <span style={{ color: hot ? "#c43b48" : "var(--gold-deep)", fontWeight: 600 }}>{item.remaining} left</span>
          </div>
          <div className={`prereg-meter ${hot ? "is-hot" : ""}`} aria-hidden="true">
            <span style={{ width: `${bookedPercent(item)}%` }} />
          </div>
        </div>
      </Link>
    </div>
  );
}
