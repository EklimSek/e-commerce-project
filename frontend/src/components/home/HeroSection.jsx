import { Link } from "react-router-dom";
import PriceTag from "../PriceTag.jsx";

// product: the newest product, shown with its price tag. May be undefined while loading.
export default function HeroSection({ product }) {
  return (
    <section className="hero">
      <div className="wrap hero__inner">
        <div className="hero__copy">
          <h1 className="hero__title">Good skincare, with the price on the tag.</h1>
          <p className="hero__text">
            Cleansers, toners, serums and masks for warm, humid days. Every price
            is shown in dollars and riel, and you pay by scanning KHQR with your
            bank app.
          </p>
          <div className="hero__actions">
            <Link className="btn-pill btn-pill--solid" to="/shop">
              Shop all products
            </Link>
            <a className="btn-pill btn-pill--outline" href="#new-arrivals">
              See what's new
            </a>
          </div>
        </div>

        <div className="hero__visual">
          {product ? (
            <Link
              to={`/shop/${product._id}`}
              state={{ product }}
              className="hero__photo-link"
              aria-label={`${product.name}, view product`}
            >
              <img className="hero__photo" src={product.image} alt={product.name} />
            </Link>
          ) : (
            <div className="hero__photo hero__photo--empty" aria-hidden="true" />
          )}

          {product && (
            <div className="hero__tag">
              <PriceTag price={product.price} size="lg" label={product.name} tilted />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
