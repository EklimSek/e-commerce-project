import { Link } from "react-router-dom";

// Used for unknown routes and, with its own wording, for missing products.
export default function NotFoundPage({
  title = "We couldn't find that page",
  message = "The link may be old, or the page may have moved.",
}) {
  return (
    <section className="status-page">
      <p className="status-page__code">404</p>
      <h1 className="status-page__title">{title}</h1>
      <p className="status-page__message">{message}</p>
      <div className="status-page__actions">
        <Link className="btn-pill btn-pill--solid" to="/shop">
          Browse the shop
        </Link>
        <Link className="btn-pill btn-pill--outline" to="/">
          Go home
        </Link>
      </div>
    </section>
  );
}
