
import Link from 'next/link';
export default function NotFound() {
  return <section className="shop-wrap shop-page"><div className="shop-page-heading"><h1>Página não encontrada</h1><p>Volte à coleção para encontrar árvores e enfeites.</p><Link href="/collections" className="shop-btn">Ver coleção</Link></div></section>;
}

