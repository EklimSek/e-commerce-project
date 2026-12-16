import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import toast from "react-hot-toast";
import { LazyLoadImage } from "react-lazy-load-image-component";
import "react-lazy-load-image-component/src/effects/opacity.css";
import useCartStore from "../../store/cart.js";
import PriceTag from "../PriceTag.jsx";
import { categoryLabel } from "../../utils/format.js";

export default function ProductCard({ product }) {
  const { _id, image, category, name, price } = product;
  const addToCart = useCartStore((state) => state.addToCart);

  const handleAddProduct = (e) => {
    e.preventDefault(); // the button sits inside the card link
    e.stopPropagation();
    addToCart(product);
    toast.success(`Added ${name} to your cart`);
  };

  return (
    <Link to={`/shop/${_id}`} state={{ product }} className="product-card">
      {/* ── Image ── */}
      <div className="product-card__image-wrap">
        <LazyLoadImage
          src={image}
          alt={name}
          effect="opacity"
          className="product-card__image"
          wrapperClassName="product-card__image-wrapper"
        />

        <button
          className="product-card__add"
          aria-label={`Add ${name} to cart`}
          onClick={handleAddProduct}
        >
          <Plus size={22} strokeWidth={2} />
        </button>
      </div>

      {/* ── Info ── */}
      <div className="product-card__info">
        <div className="product-card__text">
          <h3 className="product-card__name">{name}</h3>
          <p className="product-card__category">{categoryLabel(category)}</p>
        </div>
        <PriceTag price={price} />
      </div>
    </Link>
  );
}
