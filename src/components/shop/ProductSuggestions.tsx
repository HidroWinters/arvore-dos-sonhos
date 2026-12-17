import {categories, products, type Product} from '@/lib/shop/catalog';
import {pausedShopSkus} from '@/lib/shop/holiday-storefront';
import {drawSuggestions} from '@/lib/shop/suggestions';
import {ProductCard} from './ProductCard';

export async function ProductSuggestions({current}: {current: Product}) {
  const others = products.filter(product => product.slug !== current.slug);
  const paused = await pausedShopSkus(others.flatMap(product => product.variants.map(variant => variant.sku)));
  if (!paused) return null;

  const candidates = others.flatMap(product => {
    const available = product.variants.filter(variant => !paused.has(variant.sku));
    if (!available.length) return [];
    const variant = available[Math.floor(Math.random() * available.length)];
    return [{product, variant}];
  });
  const categoryOrder = [
    ...categories.filter(category => category.id !== current.category),
    ...categories.filter(category => category.id === current.category),
  ];
  const suggestions = drawSuggestions(categoryOrder.map(category =>
    candidates.filter(({product}) => product.category === category.id),
  ));
  if (!suggestions.length) return null;

  return <section className="product-suggestions" aria-labelledby="suggestions-title">
    <h2 id="suggestions-title">Você também pode gostar</h2>
    <div className="suggestion-grid">
      {suggestions.map(({product, variant}) => <ProductCard key={product.slug} product={product} variant={variant} suggested/>)}
    </div>
  </section>;
}
