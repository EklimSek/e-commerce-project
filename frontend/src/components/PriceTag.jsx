import { formatRiel, formatUSD } from "../utils/format.js";

// The LoukBeauty price tag: dollars on top, riel underneath.
// size: "sm" (product cards), "md" (product page), "lg" (home hero)
export default function PriceTag({ price, size = "sm", label, tilted = false }) {
  return (
    <div
      className={`price-tag price-tag--${size}${tilted ? " price-tag--tilted" : ""}`}
    >
      {size !== "sm" && <span className="price-tag__hole" aria-hidden="true" />}
      {label && <span className="price-tag__label">{label}</span>}
      <span className="price-tag__usd">{formatUSD(price)}</span>
      <span className="price-tag__riel">{formatRiel(price)}</span>
    </div>
  );
}
