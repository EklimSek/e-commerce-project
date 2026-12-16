import { X, LogOut } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import useModalStore from "../store/modal.js";
import useAuthStore from "../store/auth.js";
import useLogout from "../utils/useLogout.js";
import { SHOP_LINKS } from "../utils/navigation.js";

const NAV_LINKS = [{ label: "Home", path: "/" }, ...SHOP_LINKS];

export default function NavSidebar() {
  const { activeModal, closeModal } = useModalStore();
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn } = useAuthStore();
  const logout = useLogout();

  const handleNavigate = (path) => {
    closeModal();
    navigate(path);
  };

  return (
    <div
      className={`nav-sidebar-container ${activeModal === "navbar" ? "modal-open" : ""}`}
      onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}
    >
      <div className="nav-sidebar">

        {/* ── Close ── */}
        <div className="nav-sidebar__close-row">
          <button className="nav-sidebar__close-btn" onClick={closeModal} aria-label="Close menu">
            <X size={22} strokeWidth={1.5} />
          </button>
        </div>

        {/* ── Title ── */}
        <h2 className="nav-sidebar__title">Shop</h2>

        {/* ── Nav links ── */}
        <nav className="nav-sidebar__links">
          {NAV_LINKS.map(({ label, path }) => (
            <div key={path} className="nav-sidebar__link-item">
              <button
                className="nav-sidebar__link-btn"
                onClick={() => handleNavigate(path)}
              >
                {label}
              </button>
              <hr className="nav-sidebar__divider" />
            </div>
          ))}
        </nav>

        {/* ── Footer ── */}
        <div className="nav-sidebar__footer">
          {isLoggedIn ? (
            <button className="nav-sidebar__signin-btn nav-sidebar__logout-btn" onClick={logout}>
              <LogOut size={18} strokeWidth={1.75} />
              Log out
            </button>
          ) : (
            <button
              className="nav-sidebar__signin-btn"
              onClick={() => {
                closeModal();
                navigate("/login", { state: { from: location } });
              }}
            >
              Sign in or create an account
            </button>
          )}
        </div>

      </div>
    </div>
  );
}