// format.js — price and label helpers shared by the UI.

// Fixed display rate for riel. Prices are charged in USD; riel is shown
// as a guide only, so a rounded fixed rate is enough. Change it here.
export const KHR_PER_USD = 4000;

export const formatUSD = (amount) => `$${Number(amount || 0).toFixed(2)}`;

// Riel has no cents in daily use: round to the nearest 100៛.
export const formatRiel = (amount) => {
  const riel = Math.round((Number(amount || 0) * KHR_PER_USD) / 100) * 100;
  return `${riel.toLocaleString("en-US")}៛`;
};

const CATEGORY_LABELS = {
  cleanser: "Cleanser",
  toner: "Toner",
  serum: "Serum",
  moisturizer: "Moisturizer",
  mask: "Mask",
};

export const categoryLabel = (category) =>
  CATEGORY_LABELS[category] ||
  (category ? category.charAt(0).toUpperCase() + category.slice(1) : "");
