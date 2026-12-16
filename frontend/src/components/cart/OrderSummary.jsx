import { useNavigate } from "react-router-dom";
import { formatRiel } from "../../utils/format.js";

export default function OrderSummary({ subtotal, shipping, tax, total }) {

  const navigate = useNavigate();

  return (
    <aside className="order-summary">
      <div className="order-summary__card">
        <h2 className="order-summary__heading">Order summary</h2>

        <div className="order-summary__rows">
          <div className="order-summary__row">
            <span>Subtotal</span>
            <span>${subtotal.toFixed(2)}</span>
          </div>
          <div className="order-summary__row">
            <span>Shipping</span>
            <span className="order-summary__free">
              {shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`}
            </span>
          </div>
          <div className="order-summary__row">
            <span>Tax</span>
            <span>${tax.toFixed(2)}</span>
          </div>

          <div className="order-summary__total-row">
            <span>Total</span>
            <span className="order-summary__total-amount">
              ${total.toFixed(2)}
              <span className="order-summary__riel">{formatRiel(total)}</span>
            </span>
          </div>
        </div>

        <button 
          className="order-summary__checkout-btn"
          onClick={() => {navigate('/checkout')}}
        >
          Check out
        </button>

        <p className="order-summary__secure-note">
          You'll pay by scanning KHQR with your bank app.
        </p>
      </div>
    </aside>
  );
}