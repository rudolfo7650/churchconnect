import { ProductCard } from '../ProductCard';

export default function ProductCardExample() {
  return (
    <ProductCard
      id="1"
      name="Daily Devotional Book"
      description="A year-long journey through daily scripture readings and reflections to deepen your faith."
      price={19.99}
      category="books"
      inStock={true}
    />
  );
}