import React from "react";
import { Link } from "react-router-dom";
import Reveal from "../common/Reveal";
import ProductCard from "../products/ProductCard";
import useApi from "../../hooks/useApi";
import { catalogApi } from "../../services/api";
import { toProduct } from "../../utils/product";

export default function FeaturedProducts() {
  // Featured = the biggest discounts right now.
  const { data } = useApi(
    () =>
      catalogApi
        .items({ sort: "discount", on_discount: "true", limit: 4 })
        .then((res) => res.data.map(toProduct)),
    [],
  );
  const featured = data || [];
  // const collectionData = [
  //   {
  //     id: 1,
  //     name: "Kanjivaram Silk Saree",
  //     price: 6999,
  //     discountPrice: 5599,
  //     images: image,
  //     category: "Sarees",
  //   },
  //   {
  //     id: 2,
  //     name: "Designer Banarasi Saree",
  //     price: 8499,
  //     discountPrice: 6799,
  //     images: image,
  //     category: "Designer Sarees",
  //   },
  //   {
  //     id: 3,
  //     name: "Bridal Zardozi Lehenga",
  //     price: 12999,
  //     discountPrice: 10399,
  //     images: image,
  //     category: "Lehengas",
  //   },
  //   {
  //     id: 4,
  //     name: "Chikankari Salwar Suit",
  //     price: 5999,
  //     discountPrice: 4799,
  //     images: image,
  //     category: "Salwar Suits",
  //   },
  // ];

  return (
    <section
      className="section-padding"
      style={{ background: "var(--bg-surface-alt)" }}
      aria-labelledby="featured-heading"
    >
      <div className="container-wide">
        <Reveal className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-5 text-center text-md-start">
          <div>
            <span className="eyebrow">Handpicked by Our Stylists</span>
            <h2 id="featured-heading" className="section-title mb-0">
              Featured <em>Collection</em>
            </h2>
          </div>
          <Link
            to="/collections"
            className="btn-boutique-dark mt-3 mt-md-0 align-self-center align-self-md-end"
          >
            View All Pieces <i className="bi bi-arrow-right ms-1"></i>
          </Link>
        </Reveal>

        {/* <div className="row g-4 reveal-stagger">
          {featured.map((product) => (
            <div className="col-6 col-lg-3" key={product.id}>
              <ProductCard product={product} />
            </div>
          ))}
        </div> */}

        <Reveal variant="stagger" className="row g-4">
          {/* <div className="col-12 col-lg-6">
            <video
              autoPlay
              loop
              muted
              playsInline
              src={video}
              className="w-100 h-100"
              style={{ objectFit: "cover", minHeight: 320 }}
            ></video>
          </div> */}
          <div>
            <div className="row g-4">
              {featured.map((product) => (
                <div className="col-6 col-lg-3" key={product.id}>
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
