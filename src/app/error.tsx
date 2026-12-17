
'use client';
export default function ErrorPage({reset}:{reset:()=>void}) {
  return <section className="shop-wrap shop-page"><div className="shop-page-heading"><h1>Algo deu errado</h1><p>Recarregue esta etapa para continuar.</p><button className="shop-btn" onClick={reset}>Tentar novamente</button></div></section>;
}

