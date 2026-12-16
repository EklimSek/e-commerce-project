import { Link } from "react-router-dom";
import ProductCard from "../shop/ProductCard";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";

const SKELETON_COUNT = 4;

export default function NewArrivals({ products, isLoading }) {
  return (
    <section className="arrivals" id="new-arrivals">
      <div className="wrap">
        <div className="arrivals__head">
          <h2 className="section-title">New arrivals</h2>
          <Link className="arrivals__view-all" to="/shop?sortBy=newest">
            Shop all products
          </Link>
        </div>

        <div className="recommended-products__grid">
          {isLoading ? (
            Array.from({ length: SKELETON_COUNT }).map((_, i) => (
              <div key={i} className="product-card" aria-hidden="true">
                <div className="product-card__image-wrap">
                  <Skeleton height="100%" style={{ position: "absolute", inset: 0 }} />
                </div>
                <div className="product-card__info">
                  <div className="product-card__text" style={{ flex: 1 }}>
                    <Skeleton width="70%" height={16} style={{ marginBottom: 8 }} />
                    <Skeleton width="40%" height={12} />
                  </div>
                  <Skeleton width={64} height={40} />
                </div>
              </div>
            ))
          ) : products.length === 0 ? (
            <p className="arrivals__empty">
              New products will show here. <Link to="/shop">Browse the shop</Link> in the meantime.
            </p>
          ) : (
            products.map((product) => <ProductCard key={product._id} product={product} />)
          )}
        </div>
      </div>
    </section>
  );
}
