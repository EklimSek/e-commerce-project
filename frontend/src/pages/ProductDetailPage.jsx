import ProductBreadcrumb from "../components/product/ProductBreadcrumb.jsx";
import ProductGallery from "../components/product/ProductGallery.jsx";
import ProductInfo from "../components/product/ProductInfo.jsx";
import KeyIngredients from "../components/product/KeyIngredients.jsx";
import RecommendedProducts from "../components/RecommendedProducts.jsx";
import NotFoundPage from "./NotFoundPage.jsx";
import { Link, useLocation, useParams } from "react-router-dom";
import { useState, useEffect } from "react";

import useRecommendedProducts from '../utils/useRecommendedProducts.js';

export default function ProductDetailPage() {

  const location = useLocation();
  const { id } = useParams();
  const passedProduct = location.state?.product;
  const hasPassedProduct = passedProduct?._id === id;

  // Each fetch is tagged with the id and attempt it was for, so a slow
  // answer for an old id (or an old attempt) is never shown.
  const [attempt, setAttempt] = useState(0);
  const requestKey = `${id}:${attempt}`;
  const [result, setResult] = useState({ key: null, status: "loading", product: null });

  // A product card passes the product along, so it shows straight away.
  // Otherwise (a shared link, a refresh) it's fetched by id.
  let status = "loading";
  let product = null;
  if (hasPassedProduct) {
    status = "ready";
    product = passedProduct;
  } else if (result.key === requestKey) {
    status = result.status;
    product = result.product;
  }

  const recommendedProducts = useRecommendedProducts();

  useEffect(() => {
    if (hasPassedProduct) return;

    let cancelled = false;
    const fetchProductById = async () => {
      let next;
      try {
        const res = await fetch(`/api/products/${id}`);
        // 400 = malformed id, 404 = no such product: both mean "not found"
        if (res.status === 400 || res.status === 404) {
          next = { status: "notfound", product: null };
        } else if (!res.ok) {
          throw new Error(`Failed to fetch product (${res.status})`);
        } else {
          const data = await res.json();
          next = { status: "ready", product: data.data };
        }
      } catch (error) {
        console.error(error);
        next = { status: "error", product: null };
      }
      if (!cancelled) setResult({ key: requestKey, ...next });
    };

    fetchProductById();
    return () => {
      cancelled = true;
    };
  }, [id, hasPassedProduct, requestKey]);

  if (status === "loading") return <ProductDetailSkeleton />;

  if (status === "notfound") {
    return (
      <NotFoundPage
        title="This product isn't available"
        message="It may have sold out for good or been removed from the shop."
      />
    );
  }

  if (status === "error") {
    return (
      <section className="status-page" role="alert">
        <h1 className="status-page__title">We couldn't load this product</h1>
        <p className="status-page__message">
          Check your connection and try again.
        </p>
        <div className="status-page__actions">
          <button
            type="button"
            className="btn-pill btn-pill--solid"
            onClick={() => setAttempt((n) => n + 1)}
          >
            Try again
          </button>
          <Link className="btn-pill btn-pill--outline" to="/shop">
            Browse the shop
          </Link>
        </div>
      </section>
    );
  }

  return (
    <main className="product-detail-page">

      <ProductBreadcrumb name={product.name}/>

      {/* ── Hero — gallery + info ── */}
      <div className="product-detail-page__hero">
        <ProductGallery 
          images={product.image} 
        />
        <ProductInfo 
          key={product._id}
          product={product} 
        />
      </div>

      <KeyIngredients />

      <RecommendedProducts products={recommendedProducts} />

    </main>
  );
}

// Grey blocks in the shape of the page while the product loads.
function ProductDetailSkeleton() {
  return (
    <main className="product-detail-page" aria-busy="true" aria-label="Loading product">
      <div className="pd-skeleton pd-skeleton--crumb" />
      <div className="product-detail-page__hero">
        <div className="pd-skeleton pd-skeleton--image" />
        <div className="pd-skeleton__info">
          <div className="pd-skeleton pd-skeleton--line-sm" />
          <div className="pd-skeleton pd-skeleton--title" />
          <div className="pd-skeleton pd-skeleton--price" />
          <div className="pd-skeleton pd-skeleton--line" />
          <div className="pd-skeleton pd-skeleton--line" />
          <div className="pd-skeleton pd-skeleton--line-md" />
          <div className="pd-skeleton pd-skeleton--button" />
        </div>
      </div>
    </main>
  );
}
