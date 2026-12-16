import { useEffect, useRef, useState } from "react";
import { Search, User, ShoppingBag, Menu, LogOut } from "lucide-react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import useModalStore from "../store/modal.js";
import useCartStore from "../store/cart.js";
import useAuthStore from "../store/auth.js";
import useLogout from "../utils/useLogout.js";
import { SHOP_LINKS } from "../utils/navigation.js";

function AccountMenu() {
  const { user, isLoggedIn } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useLogout();
  // The menu remembers which page it was opened on, so it closes on navigation
  const [openOn, setOpenOn] = useState(null);
  const open = openOn === location.pathname;
  const close = () => setOpenOn(null);
  const menuRef = useRef(null);

  // Close when clicking outside, pressing Escape or changing page
  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) close();
    };
    const onKey = (e) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!isLoggedIn) {
    return (
      <button
        className="header__icon-btn"
        aria-label="Sign in"
        onClick={() => navigate("/login", { state: { from: location } })}
      >
        <User size={26} strokeWidth={1.5} />
      </button>
    );
  }

  return (
    <div className="account-menu" ref={menuRef}>
      <button
        className="header__icon-btn"
        aria-label="Account"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpenOn(open ? null : location.pathname)}
      >
        <User size={26} strokeWidth={1.5} />
      </button>

      {open && (
        <div className="account-menu__panel">
          {user && (
            <div className="account-menu__who">
              <span className="account-menu__name">{[user.firstName, user.lastName].filter(Boolean).join(" ")}</span>
              <span className="account-menu__email">{user.email}</span>
            </div>
          )}
          <button className="account-menu__item account-menu__item--danger" onClick={logout}>
            <LogOut size={18} strokeWidth={1.75} />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

export default function Header() {
  const { openModal } = useModalStore();
  const location = useLocation();
  const navigate = useNavigate();
  const cartCount = useCartStore((state) =>
    state.cart.reduce((sum, item) => sum + item.quantity, 0)
  );

  const handleCartClick = () => {
    if (location.pathname === "/cart" || location.pathname === "/checkout") return;

    if (window.innerWidth <= 768) {
      navigate("/cart");
    } else {
      openModal("cart");
    }
  };

  const cartLabel =
    cartCount === 0 ? "Cart, empty" : `Cart, ${cartCount} item${cartCount === 1 ? "" : "s"}`;

  return (
    <header className="header">
      <div className="header__inner">
        <button
          className="header__icon-btn header__icon-menu"
          aria-label="Menu"
          onClick={() => openModal("navbar")}
        >
          <Menu size={26} strokeWidth={1.5} />
        </button>

        {/* ── Logo ── */}
        <Link to="/" className="header__logo">LoukBeauty</Link>

        {/* ── Shop links ── */}
        <nav className="header__nav" aria-label="Shop">
          {SHOP_LINKS.map(({ label, path }) => (
            <NavLink key={path} to={path} className="header__nav-link" end>
              {label}
            </NavLink>
          ))}
        </nav>

        {/* ── Icon actions ── */}
        <div className="header__actions">
          <button
            className="header__icon-btn header__icon-search"
            aria-label="Search"
            onClick={() => openModal("search")}
          >
            <Search size={26} strokeWidth={1.5} />
          </button>

          <AccountMenu />

          <button className="header__icon-btn header__cart-btn" aria-label={cartLabel} onClick={handleCartClick}>
            <ShoppingBag size={28} strokeWidth={1.5} />
            {cartCount > 0 && (
              <span className="header__cart-count" aria-hidden="true">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
