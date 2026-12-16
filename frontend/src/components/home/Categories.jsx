import { Link } from "react-router-dom";

// Ordered the way a routine goes: clean, tone, treat, moisturize; masks once or twice a week.
const CATEGORIES = [
  { name: "Cleansers",    value: "cleanser",    use: "Wash off sunscreen, sweat and oil." },
  { name: "Toners",       value: "toner",       use: "Rebalance skin after washing." },
  { name: "Serums",       value: "serum",       use: "Treat one concern, like dark spots." },
  { name: "Moisturizers", value: "moisturizer", use: "Keep water in, without feeling heavy." },
  { name: "Masks",        value: "mask",        use: "A deeper treatment once or twice a week." },
];

export default function Categories() {
  return (
    <section className="categories">
      <div className="wrap">
        <h2 className="section-title">Shop by step</h2>
        <div className="categories__grid">
          {CATEGORIES.map((cat) => (
            <Link
              key={cat.value}
              className="categories__item"
              to={`/shop?page=1&category=${encodeURIComponent(cat.value)}`}
            >
              <span className="categories__name">{cat.name}</span>
              <span className="categories__use">{cat.use}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
