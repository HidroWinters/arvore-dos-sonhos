'use client';

import Link from 'next/link';
import {useEffect,useRef} from 'react';
import {ArrowRight,X} from '@phosphor-icons/react';
import {money} from '@/lib/shop/catalog';
import {holidayDeadline} from '@/lib/shop/promotions';
import {deliveryMethods,kitHasFreeExpress,salesEnd,type DeliveryPhase} from '@/lib/shop/delivery-window';
import {canUseExpress,deliveryCampaignCopy,useDeliveryPhase} from './CommerceClient';

export type HolidayPopupOffer={slug:string;name:string;price:number;image:string;discount:number};
const storageKey='arvore-natal-2026-offer-seen';
const week=7*24*60*60*1000;
let seenInThisPage=false;

export function HolidayPopup({offers,phase:initial,home=false,direct=false}:{
  offers:HolidayPopupOffer[];phase:DeliveryPhase;home?:boolean;direct?:boolean;
}) {
  const dialog=useRef<HTMLDialogElement>(null);
  const phase=useDeliveryPhase(initial);
  useEffect(()=>{
    if(!offers.length||initial==='off'||seenInThisPage||Date.now()>=salesEnd)return;
    let ready=false;
    function show() {
      if(!ready||seenInThisPage||Date.now()>=salesEnd||!dialog.current||document.querySelector('dialog[open]'))return;
      const hero=home?document.querySelector('.home-hero'):null;
      if(hero?hero.getBoundingClientRect().bottom>window.innerHeight*.85:window.scrollY<100)return;
      try {
        if(Date.now()-Number(localStorage.getItem(storageKey)??0)<week)return;
        localStorage.setItem(storageKey,String(Date.now()));
      } catch {}
      seenInThisPage=true;
      dialog.current.showModal();
    }
    const timer=window.setTimeout(()=>{ready=true;show()},5000);
    window.addEventListener('scroll',show,{passive:true});
    const expiry=window.setTimeout(()=>dialog.current?.close(),Math.min(salesEnd-Date.now(),2_147_483_647));
    return ()=>{window.clearTimeout(timer);window.clearTimeout(expiry);window.removeEventListener('scroll',show)};
  },[offers,home,initial]);
  if(!offers.length||phase==='off')return null;
  const highestTotal=Math.max(...offers.map(offer=>offer.price));
  const allFreeExpress=offers.every(offer=>kitHasFreeExpress(offer.price));
  const {headline,condition}=deliveryCampaignCopy(phase,highestTotal,allFreeExpress);
  const expressDays=deliveryMethods.express.days;
  const expressNote=phase!=='express'&&(allFreeExpress?`Entrega expressa em até ${expressDays} dias corridos após o Pix.`:
    canUseExpress(highestTotal)&&`Expresso em até ${expressDays} dias corridos por R$ 15,00.`);
  const discount=offers.some(offer=>offer.discount>0);
  return <dialog className="holiday-popup" ref={dialog} aria-labelledby="holiday-title"
    onClick={event=>{if(event.target===event.currentTarget)event.currentTarget.close()}}>
    <section>
      <button type="button" className="shop-icon-close" aria-label="Fechar promoção" onClick={()=>dialog.current?.close()}><X size={21}/></button>
      <h2 id="holiday-title">{headline}</h2>
      {(condition||expressNote)&&<p>{condition} {expressNote}</p>}
      <ul>{offers.map(offer=><li key={offer.slug}><Link prefetch={false}
        href={direct?'/checkout?kit='+encodeURIComponent(offer.slug):'/arvores-prontas/'+offer.slug}
        onClick={()=>dialog.current?.close()}>
        <img src={offer.image} width={72} height={72} alt="" loading="lazy"/>
        <span><strong>{offer.name}</strong><span>{money(offer.price)}</span>
          {kitHasFreeExpress(offer.price)&&!allFreeExpress&&<small>Frete expresso grátis</small>}
          {offer.discount>0&&<small>{money(offer.discount)} de desconto extra</small>}
          {direct&&<b>Comprar agora</b>}
        </span>
        <ArrowRight size={19} aria-hidden="true"/>
      </Link></li>)}</ul>
      {discount&&<small>Desconto nos kits indicados até {holidayDeadline}, conforme disponibilidade.</small>}
    </section>
  </dialog>;
}
