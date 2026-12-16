import { Link } from "react-router-dom";
import { SHOP_LINKS } from "../utils/navigation.js";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__brand">
          <Link to="/" className="footer__logo">LoukBeauty</Link>
          <p className="footer__tagline">
            Skincare with clear prices in dollars and riel. Pay with KHQR from any
            bank app in Cambodia.
          </p>
        </div>

        <nav className="footer__col" aria-label="Shop">
          <h2 className="footer__col-heading">Shop</h2>
          <div className="footer__links">
            {SHOP_LINKS.map(({ label, path }) => (
              <Link key={path} to={path} className="footer__link">{label}</Link>
            ))}
          </div>
        </nav>

        <nav className="footer__col" aria-label="Your account">
          <h2 className="footer__col-heading">Your account</h2>
          <div className="footer__links">
            <Link to="/cart" className="footer__link">Cart</Link>
            <Link to="/login" className="footer__link">Sign in</Link>
          </div>
        </nav>
      </div>

      <div className="footer__bottom">
        <p className="footer__copyright">© {new Date().getFullYear()} LoukBeauty</p>
      </div>
    </footer>
  );
}
