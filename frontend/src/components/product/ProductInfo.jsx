import { useState } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus } from "lucide-react";
import toast from "react-hot-toast";

import useCartStore from "../../store/cart";
import PriceTag from "../PriceTag.jsx";
import { categoryLabel, formatUSD } from "../../utils/format.js";

const MAX_QUANTITY = 10;

export default function ProductInfo({ product }) {
  const { name, price, category } = product;
  const addToCart = useCartStore((state) => state.addToCart);
  const inCart = useCartStore(
    (state) => state.cart.find((item) => item.product._id === product._id)?.quantity || 0
  );
  const [quantity, setQuantity] = useState(1);

  // The cart allows at most 10 of one product
  const maxAddable = Math.max(0, MAX_QUANTITY - inCart);
  const canAdd = maxAddable > 0;
  const qty = Math.min(quantity, Math.max(1, maxAddable));

  const handleAdd = () => {
    if (!canAdd) return;
    addToCart(product, qty);
    toast.success(`Added ${name} to your cart`);
    setQuantity(1);
  };

  return (
    <div className="product-info">
      {/* ── Title block ── */}
      <div className="product-info__header">
        <Link
          to={`/shop?page=1&category=${encodeURIComponent(category)}`}
          className="product-info__category"
        >
          {categoryLabel(category)}
        </Link>
        <div className="product-info__title-row">
          <h1 className="product-info__title">{name}</h1>
          <PriceTag price={price} size="md" tilted />
        </div>
      </div>

      {/* ── Description ── */}
      <p className="product-info__description">
        A ritual of clarity. This high-potency serum harmonizes 15% stabilized
        Vitamin C with Ferulic Acid to awaken your complexion's natural
        luminosity while shielding against environmental stressors.
      </p>

      {/* ── Quantity + add to cart (a bar fixed to the bottom on phones) ── */}
      <div className="product-info__buy-bar">
        <div className="qty-stepper" role="group" aria-label="Quantity">
          <button
            className="qty-stepper__btn"
            aria-label="Remove one"
            onClick={() => setQuantity(Math.max(1, qty - 1))}
            disabled={qty <= 1}
          >
            <Minus size={18} strokeWidth={2} />
          </button>
          <span className="qty-stepper__value" aria-live="polite">{qty}</span>
          <button
            className="qty-stepper__btn"
            aria-label="Add one"
            onClick={() => setQuantity(Math.min(maxAddable, qty + 1))}
            disabled={qty >= maxAddable}
          >
            <Plus size={18} strokeWidth={2} />
          </button>
        </div>

        <button className="product-info__add-btn" onClick={handleAdd} disabled={!canAdd}>
          {canAdd ? `Add to cart, ${formatUSD(price * qty)}` : "You have the maximum of 10"}
        </button>
      </div>

      {inCart > 0 && (
        <p className="product-info__in-cart">
          {inCart} already in your cart. <Link to="/cart">View cart</Link>
        </p>
      )}
    </div>
  );
}
