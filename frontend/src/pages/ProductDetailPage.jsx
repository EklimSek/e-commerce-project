import ProductBreadcrumb from "../components/product/ProductBreadcrumb.jsx";
import ProductGallery from "../components/product/ProductGallery.jsx";
import ProductInfo from "../components/product/ProductInfo.jsx";
import KeyIngredients from "../components/product/KeyIngredients.jsx";
import RecommendedProducts from "../components/RecommendedProducts.jsx";
import { useLocation, useParams } from "react-router-dom";
import { useState, useEffect } from "react";

import useRecommendedProducts from '../utils/useRecommendedProducts.js';

export default function ProductDetailPage() {

  const location = useLocation();
  const { id } = useParams();
  const passedProduct = location.state?.product;
  const [fetchedProduct, setFetchedProduct] = useState(null);

  // A product card passes the product along, so it shows straight away.
  // Otherwise (a shared link, a refresh) it's fetched by id.
  const product =
    passedProduct?._id === id ? passedProduct
    : fetchedProduct?._id === id ? fetchedProduct
    : null;

  const recommendedProducts = useRecommendedProducts();

  useEffect(() => {
    if (passedProduct?._id === id) return;

    let cancelled = false;
    const fetchProductById = async () => {
      try {
        const res = await fetch(`/api/products/${id}`);
        if (!res.ok) throw new Error("Failed to fetch product");
        const data = await res.json();
        if (!cancelled) setFetchedProduct(data.data);
      } catch (error) {
        console.error(error);
      }
    };

    fetchProductById();
    return () => {
      cancelled = true;
    };
  }, [id, passedProduct]);

  if (!product) return null;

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