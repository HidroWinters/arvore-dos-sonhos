
import Link from 'next/link';
import {ArrowRight} from '@phosphor-icons/react/dist/ssr';
import {HomeHero} from '@/components/shop/HomeHero';
import {ProductCard} from '@/components/shop/ProductCard';
import {ReadyTreeCards} from '@/components/shop/ReadyTreeCards';
import {products} from '@/lib/shop/catalog';
import {storefront} from '@/lib/shop/commercial-http';
import {DeliveryFlyer} from '@/components/shop/CommerceClient';
import {HolidayPromotion} from '@/components/shop/HolidayPromotion';
import {ReviewGallery} from '@/components/shop/ReviewGallery';
import {homeReviews,reviewDisclosure} from '@/lib/shop/selected-reviews';

export const dynamic='force-dynamic';
export default function Home() {
  const {phase}=storefront();
  const reviews=homeReviews();
  return <>
    <HolidayPromotion home/>
    <HomeHero/>
    <DeliveryFlyer phase={phase} home/>
    <section className="ready-home" aria-labelledby="home-looks"><div className="shop-wrap home-collection">
      <div className="shop-section-head" data-moment>
        <div>
          <h2 id="home-looks">Árvores prontas</h2>
          <p className="ready-home-intro">Pinheiros de 150 a 210 cm com enfeites e luzes para montar em casa.</p>
        </div>
        <Link className="shop-text-link" href="/arvores-prontas" prefetch={false}>Ver todas as composições <ArrowRight size={17} aria-hidden="true"/></Link>
      </div>
      <ReadyTreeCards featured/>
    </div></section>
    {reviews.length>0&&<section className="home-reviews" aria-labelledby="home-reviews"><div className="shop-wrap home-collection">
      <div className="shop-section-head">
        <div><h2 id="home-reviews">O que os compradores disseram</h2><p className="review-disclosure">{reviewDisclosure}</p></div>
        <Link className="shop-text-link" href="/avaliacoes">Ver todas as avaliações <ArrowRight size={17} aria-hidden="true"/></Link>
      </div>
      <ReviewGallery entries={reviews} home/>
    </div></section>}
    <section className="shop-wrap home-collection home-trees" aria-labelledby="home-trees">
      <div className="shop-section-head"><h2 id="home-trees" tabIndex={-1}>Encontre sua árvore</h2>
      <Link className="shop-text-link" href="/collections?categoria=trees">Ver todas as árvores <ArrowRight size={17}/></Link></div>
      <div className="shop-grid">{['pinheiro-classico','pinheiro-verde-180','pinheiro-nevado-compacto','pinheiro-esguio'].flatMap(slug=>products.find(product=>product.slug===slug)??[]).map(product=><ProductCard key={product.slug} product={product}/>)}</div>
    </section>
    <section className="home-editorial-decoration" aria-labelledby="home-decorations"><div className="shop-wrap home-collection">
      <div className="shop-section-head"><h2 id="home-decorations">Enfeites para a árvore</h2>
      <Link className="shop-text-link" href="/collections">Explorar a coleção <ArrowRight size={17}/></Link></div>
      <div className="shop-grid">{['bolas-grandes-8cm','laco-vinho-com-glitter','estrela-vermelha-com-laco','fio-de-fada-5m'].flatMap(slug=>products.find(product=>product.slug===slug)??[]).map(product=><ProductCard key={product.slug} product={product}/>)}</div>
    </div></section>
  </>;
}


