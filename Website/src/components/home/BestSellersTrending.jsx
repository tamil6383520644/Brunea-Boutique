import React, { useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../common/Reveal";
import ProductCard from "../products/ProductCard";
import useApi from "../../hooks/useApi";
import { catalogApi } from "../../services/api";
import { toProduct } from "../../utils/product";

// Best sellers = highest rated; trending = newest in stock.
const QUERIES = {
  bestsellers: { sort: "rating", min_rating: 1, limit: 4 },
  trending: { sort: "newest", availability: "in_stock", limit: 4 },
};

export default function BestSellersTrending() {
  const [tab, setTab] = useState("bestsellers");
  const { data } = useApi(() => catalogApi.items(QUERIES[tab]).then((res) => res.data.map(toProduct)), [tab]);
  const items = data || [];

  return (
    <section className="section-padding" style={{ background: "var(--bg-surface-alt)" }} aria-labelledby="bestsellers-heading">
      <div className="container-wide">
        <Reveal className="text-center mb-5">
          <span className="eyebrow justify-content-center d-flex">Loved by Our Clients</span>
          <h2 id="bestsellers-heading" className="section-title">
            Best Sellers &amp; <em>Trending Now</em>
          </h2>
          <div className="divider-accent"></div>

          <div className="d-inline-flex gap-2 p-1 rounded-pill mt-2" style={{ background: "var(--card-bg)", border: "1px solid var(--border-color)" }}>
            <button
              className="btn btn-sm rounded-pill px-4"
              onClick={() => setTab("bestsellers")}
              style={{
                background: tab === "bestsellers" ? "var(--ink)" : "transparent",
                color: tab === "bestsellers" ? "var(--ivory)" : "var(--text-primary)",
                border: "none",
                fontSize: "0.82rem",
                letterSpacing: "0.5px",
              }}
            >
              Best Sellers
            </button>
            <button
              className="btn btn-sm rounded-pill px-4"
              onClick={() => setTab("trending")}
              style={{
                background: tab === "trending" ? "var(--ink)" : "transparent",
                color: tab === "trending" ? "var(--ivory)" : "var(--text-primary)",
                border: "none",
                fontSize: "0.82rem",
                letterSpacing: "0.5px",
              }}
            >
              Trending Now
            </button>
          </div>
        </Reveal>

        <div className="row g-4 reveal-stagger reveal-visible">
          {items.map((product) => (
            <div className="col-6 col-lg-3" key={product.id}>
              <ProductCard product={product} />
            </div>
          ))}
        </div>

        <div className="text-center mt-5">
          <Link to="/collections" className="btn-boutique-dark">
            Browse Full Collection <i className="bi bi-arrow-right ms-1"></i>
          </Link>
        </div>
      </div>
    </section>
  );
}
