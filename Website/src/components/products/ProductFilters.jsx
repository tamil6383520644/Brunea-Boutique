import React from "react";
import { formatCurrency } from "../../utils/formatCurrency";

export const emptyFilters = (priceCap = null) => ({
  category: "all",
  priceMax: priceCap,
  sizes: [],
  colors: [],
  minRating: 0,
  inStockOnly: false,
  onSale: false,
});

/**
 * Sidebar filters. `categories`, `sizes`, `colors` ({ name, hex }) and `priceCap`
 * come from the backend so they always match the catalogue.
 */
export default function ProductFilters({ filters, setFilters, categories = [], sizes = [], colors = [], priceCap = 0 }) {
  const toggleArrayFilter = (key, value) => {
    setFilters((prev) => {
      const arr = prev[key];
      const exists = arr.includes(value);
      return { ...prev, [key]: exists ? arr.filter((v) => v !== value) : [...arr, value] };
    });
  };

  const resetFilters = () => setFilters(emptyFilters(priceCap));
  const priceMax = filters.priceMax ?? priceCap;

  return (
    <div className="card-surface p-3 p-lg-4" style={{ borderRadius: "var(--radius-md)" }}>
      <div className="d-flex justify-content-between align-items-center mb-4 pb-3" style={{ borderBottom: "1px solid var(--border-color)" }}>
        <h6 className="mb-0" style={{ fontFamily: "var(--font-display)", fontSize: "1.2rem" }}>Refine</h6>
        <button className="btn btn-sm btn-link text-decoration-none p-0" style={{ color: "var(--gold-deep)" }} onClick={resetFilters}>
          Reset
        </button>
      </div>

      <div className="mb-4">
        <p className="fw-semibold small mb-2">Category</p>
        <div className="d-flex flex-column gap-2">
          <div className="form-check">
            <input
              className="form-check-input"
              type="radio"
              id="cat-all"
              checked={filters.category === "all"}
              onChange={() => setFilters((f) => ({ ...f, category: "all" }))}
            />
            <label className="form-check-label small" htmlFor="cat-all">
              All Categories
            </label>
          </div>
          {categories.map((c) => (
            <div className="form-check" key={c._id}>
              <input
                className="form-check-input"
                type="radio"
                id={`cat-${c.slug}`}
                checked={filters.category === c.slug}
                onChange={() => setFilters((f) => ({ ...f, category: c.slug }))}
              />
              <label className="form-check-label small" htmlFor={`cat-${c.slug}`}>
                {c.category_name}
              </label>
            </div>
          ))}
        </div>
      </div>

      {priceCap > 0 && (
        <div className="mb-4">
          <p className="fw-semibold small mb-2">
            Max Price: <span style={{ color: "var(--gold-deep)" }}>{formatCurrency(priceMax)}</span>
          </p>
          <input
            type="range"
            className="form-range"
            min="0"
            max={priceCap}
            step="500"
            value={priceMax}
            onChange={(e) => setFilters((f) => ({ ...f, priceMax: Number(e.target.value) }))}
          />
        </div>
      )}

      {sizes.length > 0 && (
        <div className="mb-4">
          <p className="fw-semibold small mb-2">Size</p>
          <div className="d-flex flex-wrap gap-2">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                className="btn btn-sm"
                onClick={() => toggleArrayFilter("sizes", size)}
                style={{
                  borderRadius: 8,
                  minWidth: 40,
                  border: "1px solid var(--border-color)",
                  background: filters.sizes.includes(size) ? "var(--gold)" : "transparent",
                  color: filters.sizes.includes(size) ? "var(--ink)" : "var(--text-primary)",
                }}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      )}

      {colors.length > 0 && (
        <div className="mb-4">
          <p className="fw-semibold small mb-2">Color</p>
          <div className="d-flex flex-wrap gap-2">
            {colors.map((color) => (
              <button
                key={color.name}
                type="button"
                title={color.name}
                aria-label={color.name}
                aria-pressed={filters.colors.includes(color.name)}
                onClick={() => toggleArrayFilter("colors", color.name)}
                className="rounded-circle"
                style={{
                  width: 30,
                  height: 30,
                  background: color.hex || "#ccc",
                  border: filters.colors.includes(color.name) ? "3px solid var(--gold)" : "2px solid var(--border-color)",
                  cursor: "pointer",
                }}
              />
            ))}
          </div>
        </div>
      )}

      <div className="mb-4">
        <p className="fw-semibold small mb-2">Minimum Rating</p>
        <div className="d-flex gap-2">
          {[4, 3, 2, 0].map((r) => (
            <button
              key={r}
              className="btn btn-sm"
              onClick={() => setFilters((f) => ({ ...f, minRating: r }))}
              style={{
                borderRadius: 8,
                border: "1px solid var(--border-color)",
                background: filters.minRating === r ? "var(--gold)" : "transparent",
                color: filters.minRating === r ? "var(--ink)" : "var(--text-primary)",
              }}
            >
              {r === 0 ? "Any" : `${r}+ ★`}
            </button>
          ))}
        </div>
      </div>

      <div className="form-check form-switch mb-2">
        <input
          className="form-check-input"
          type="checkbox"
          role="switch"
          id="onSale"
          checked={filters.onSale}
          onChange={(e) => setFilters((f) => ({ ...f, onSale: e.target.checked }))}
        />
        <label className="form-check-label small" htmlFor="onSale">
          On Sale
        </label>
      </div>
      <div className="form-check form-switch">
        <input
          className="form-check-input"
          type="checkbox"
          role="switch"
          id="inStockOnly"
          checked={filters.inStockOnly}
          onChange={(e) => setFilters((f) => ({ ...f, inStockOnly: e.target.checked }))}
        />
        <label className="form-check-label small" htmlFor="inStockOnly">
          In Stock Only
        </label>
      </div>
    </div>
  );
}
