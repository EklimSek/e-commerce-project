import { Link } from "react-router-dom";


export default function ProductBreadcrumb( { name }) {
  return (
    <nav className="product-breadcrumb" aria-label="Breadcrumb">
      <Link to="/" className="product-breadcrumb__link">Home</Link>
      <span className="product-breadcrumb__sep">›</span>
      <Link to="/shop" className="product-breadcrumb__link">Shop</Link>
      <span className="product-breadcrumb__sep">›</span>
      <span className="product-breadcrumb__current">{name}</span>
    </nav>
  );
}