import Link from 'next/link';
import {ArrowDown} from '@phosphor-icons/react/dist/ssr';
import {ReadyTreeGrid} from '@/components/shop/ReadyTreeCards';
import {ReadyTreeDelivery} from '@/components/shop/CommerceClient';
import {HolidayPromotion} from '@/components/shop/HolidayPromotion';
import {storefront} from '@/lib/shop/commercial-http';
import {campaignTitle} from '@/lib/shop/campaign';
import {availableHolidayKits} from '@/lib/shop/holiday-storefront';
import {campaignReadyTreeCards,fitsHeight,readyTreeCards,readyTreeHeights} from '@/lib/shop/ready-tree-display';
export const dynamic='force-dynamic';

export const metadata = {
  title:'Árvores prontas',
  description:'Encontre seu kit de Natal com árvore, enfeites e luzes para montar em casa. Compare alturas, preços e prazos de entrega.',
};

export default async function ReadyTreesPage({searchParams}:{searchParams:Promise<{altura?:string|string[]}>}) {
  const {altura} = await searchParams;
  const heightRange = readyTreeHeights.find(range=>range.id===altura);
  const {accepting,phase}=storefront();
  const eligible=accepting?await availableHolidayKits():null;
  const cards=readyTreeCards(eligible);
  const catalog=cards.filter(card=>!heightRange||fitsHeight(card.height,heightRange)).sort((a,b)=>a.total-b.total);
  const highlights=accepting&&!heightRange?campaignReadyTreeCards(cards):[];
  const hasOffers=accepting&&catalog.some(card=>card.available);
  return <section className="shop-wrap shop-page ready-page">
    <HolidayPromotion eligibleSlugs={eligible??undefined}/>
    <header className="ready-landing-header">
      <div>
        {accepting&&<p className="shop-eyebrow">{campaignTitle}</p>}
        <h1>Seu Natal pronto para montar</h1>
        <p className="ready-landing-intro">Escolha seu estilo. A árvore, os enfeites e as luzes já vêm no kit.</p>
      </div>
      {highlights.length>0&&<a href="#todos-kits" className="shop-text-link ready-landing-all">Ver todos os kits <ArrowDown size={15} aria-hidden="true"/></a>}
    </header>
    {hasOffers&&<ReadyTreeDelivery phase={phase}/>}
    {highlights.length>0&&<section className="ready-highlights" aria-labelledby="destaques-queima">
      <h2 id="destaques-queima">Destaques da queima</h2>
      <ReadyTreeGrid cards={highlights} mode="campaign" phase={phase}/>
    </section>}
    <section className="ready-catalog" aria-labelledby="todos-kits">
      <h2 id="todos-kits" tabIndex={-1}>{heightRange?'Kits por altura':'Todos os kits'}</h2>
      <nav className="ready-height-filters" aria-label="Filtrar por altura">
        <Link href="/arvores-prontas#todos-kits" aria-current={heightRange?undefined:'true'}>Todas as alturas</Link>
        {readyTreeHeights.map(({id,label})=><Link key={id} href={'/arvores-prontas?altura='+id+'#todos-kits'}
          aria-current={heightRange?.id===id?'true':undefined}>{label}</Link>)}
      </nav>
      <p className="ready-measure-tip">Meça a altura e a largura do espaço. Reserve folga acima para a ponteira.</p>
      <ReadyTreeGrid cards={catalog} mode="catalog" phase={phase}/>
    </section>
  </section>;
}
