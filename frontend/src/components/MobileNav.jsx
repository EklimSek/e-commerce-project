import { NavLink, useLocation } from "react-router-dom";
import { Home, Search, LayoutGrid, ShoppingBag } from "lucide-react";
import useModalStore from "../store/modal.js";
import useCartStore from "../store/cart.js";

const NAV_ITEMS = [
  { label: "Home",       to: "/",        icon: Home },
  { label: "Search",     to: null,       icon: Search,     modal: "search" },
  { label: "Shop", to: "/shop",    icon: LayoutGrid },
  { label: "Cart",       to: "/cart",    icon: ShoppingBag, showCount: true },
];

export default function MobileNav() {
  const { openModal } = useModalStore();
  const { pathname } = useLocation();
  const cartCount = useCartStore((state) =>
    state.cart.reduce((sum, item) => sum + item.quantity, 0)
  );

  // Product pages have their own add-to-cart bar at the bottom
  if (pathname.startsWith("/shop/")) return null;

  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {NAV_ITEMS.map(({ label, to, icon: Icon, modal, showCount }) => {

        if (modal) {
          return (
            <button
              key={label}
              className="mobile-nav__item"
              onClick={() => openModal(modal)}
              aria-label={label}
            >
              <Icon size={22} strokeWidth={1.5} />
              <span className="mobile-nav__label">{label}</span>
            </button>
          );
        }

        return (
          <NavLink
            key={label}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `mobile-nav__item ${isActive ? "mobile-nav__item--active" : ""}`
            }
            aria-label={showCount && cartCount > 0 ? `${label}, ${cartCount} items` : label}
          >
            {({ isActive }) => (
              <>
                <span className="mobile-nav__icon">
                  <Icon size={22} strokeWidth={isActive ? 2.25 : 1.5} />
                  {showCount && cartCount > 0 && (
                    <span className="mobile-nav__count" aria-hidden="true">
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </span>
                <span className="mobile-nav__label">{label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}