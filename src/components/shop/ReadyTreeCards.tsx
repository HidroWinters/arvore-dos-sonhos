import Link from 'next/link';
import {ArrowRight} from '@phosphor-icons/react/dist/ssr';
import {money} from '@/lib/shop/catalog';
import {readyTreeContentsAlt,readyTreeImage,readyTreePath,readyTrees} from '@/lib/shop/ready-trees';
import {availableHolidayKits} from '@/lib/shop/holiday-storefront';
import {storefront} from '@/lib/shop/commercial-http';
import {drawSuggestions} from '@/lib/shop/suggestions';
import {deliveryMethods,kitHasFreeExpress,type DeliveryPhase} from '@/lib/shop/delivery-window';
import {fitsHeight,readyTreeCards,readyTreeHeights,readyTreeHeightLabel,type ReadyTreeCard} from '@/lib/shop/ready-tree-display';
import {DeliveryCampaignTag} from './CommerceClient';

const featuredSlugs = ['natal-classico','noite-nevada','noite-azul-esguia'] as const;

type Suggestions = {excludeSlug:string; eligibleSlugs: readonly string[] | null};

export async function ReadyTreeCards({featured=false,suggestions}:{featured?:boolean;suggestions?:Suggestions}) {
  const selection = featured?featuredSlugs.flatMap(slug=>readyTrees.find(look=>look.slug===slug)??[]):readyTrees;
  const {accepting,phase} = storefront();
  const eligible=suggestions?suggestions.eligibleSlugs:accepting?await availableHolidayKits():null;
  const cards = readyTreeCards(eligible,selection);
  const alternatives = suggestions ? cards.filter(card => card.available && card.look.slug !== suggestions.excludeSlug) : [];
  const selected = suggestions
    ? drawSuggestions(readyTreeHeights.map(range=>alternatives.filter(({height})=>fitsHeight(height,range))))
    : cards;
  if(!featured)selected.sort((a,b)=>a.total-b.total);
  if(suggestions&&!selected.length)return null;
  const grid=<ReadyTreeGrid cards={selected} mode={suggestions?'suggestions':featured?'home':'catalog'} phase={eligible===null?'off':phase}/>;
  return suggestions?<section className="product-suggestions" aria-labelledby="suggestions-title">
    <h2 id="suggestions-title">Outros kits para montar</h2>
    {grid}
  </section>:grid;
}

export function ReadyTreeGrid({cards,mode,phase}:{cards:readonly ReadyTreeCard[];mode:'suggestions'|'home'|'campaign'|'catalog';phase:DeliveryPhase}) {
  const featured=mode==='home';
  const campaign=mode==='campaign';
  const suggestions=mode==='suggestions';
  const Heading=mode==='catalog'?'h2':'h3';
  return <div className={suggestions?'suggestion-grid':campaign?'ready-grid ready-highlight-grid':'ready-grid'}>
    {cards.map(({look,available,total,height},index)=>{
      const freeExpress=phase!=='off'&&kitHasFreeExpress(total);
      const compact=height!==undefined&&height<=90;
      return <article className="ready-card" key={look.slug}>
        <Link className="ready-card-link" href={readyTreePath(look.slug)} prefetch={false}>
          <div className="ready-card-image">
            <img src={readyTreeImage(look.slug,'card')} width={640} height={640} alt={readyTreeContentsAlt(look)}
              loading={featured||suggestions||index>=(campaign?1:3)?'lazy':undefined}
              fetchPriority={campaign&&index===0?'high':undefined} decoding="async"/>
          </div>
          <div className="ready-card-copy">
            {featured ? <>
              {height!==undefined&&<div className="ready-home-height">{height} cm de altura</div>}
              <Heading>{look.name}</Heading>
              <p>{look.description}</p>
              <div className="ready-home-price">
                <strong>{available?money(total):'Indisponível'}</strong>
                {available&&<span>{freeExpress?'Frete expresso grátis':'Com frete grátis'}</span>}
              </div>
              <span className={'shop-btn ready-home-cta'+(index>0?' shop-btn-outline':'')}>
                Ver kit <ArrowRight size={17} aria-hidden="true"/>
              </span>
            </> : <>
              <Heading>{look.name}</Heading>{!campaign&&<ArrowRight size={19} aria-hidden="true"/>}
              <div className="ready-card-offer">
                {height!==undefined&&<span>{campaign?readyTreeHeightLabel(height):height+' cm'}</span>}
                <strong>{available?money(total):'Indisponível'}</strong>
              </div>
              {freeExpress&&<small className="ready-express">{campaign?`Expresso grátis em até ${deliveryMethods.express.days} dias`:'Frete expresso grátis'}</small>}
              {!suggestions&&<p>{campaign&&look.slug==='natal-classico'?'Bolas vermelhas e douradas, laços, estrela e luzes.':look.description}</p>}
            </>}
            {campaign&&<span className="ready-highlight-action">Ver kit <ArrowRight size={16} aria-hidden="true"/></span>}
            {available&&phase!=='off'&&(campaign
              ?compact&&<small className="commerce-campaign-tag">Para espaços pequenos</small>
              :<DeliveryCampaignTag phase={phase} total={total} freeExpress={freeExpress}/>)}
          </div>
        </Link>
      </article>;
    })}
  </div>;
}
