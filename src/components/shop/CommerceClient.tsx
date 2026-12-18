'use client';

import {useEffect,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {Truck} from '@phosphor-icons/react';
import {dateLabel,deliveryLabel,type Window} from '@/lib/shop/commercial';
import {money} from '@/lib/shop/catalog';
import {campaignLimitHeading,campaignLimitInstruction,campaignLimitLabel,campaignOrderLimit,campaignRibbonLabel} from '@/lib/shop/campaign';
import {christmasShippingCondition,christmasCutoff,christmasPaymentCutoffDate,deliveryFee,deliveryMethods,deliveryPhase,expressChristmasCutoff,salesEnd,type DeliveryPhase} from '@/lib/shop/delivery-window';
import {shippingCepStorage,validCep} from '@/lib/shop/shipping';

export class CommerceRequestError extends Error {
  constructor(message:string,readonly status:number,readonly field?:'cep'|'uf'){super(message)}
}

export async function commerceRequest<T>(body:Record<string,unknown>,url='/api/commerce',signal?:AbortSignal):Promise<T> {
  const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal});
  const data=await response.json().catch(()=>null);
  if(!response.ok||data===null) throw new CommerceRequestError(data?.error??'Tente novamente em instantes.',response.status,
    data?.field==='cep'||data?.field==='uf'?data.field:undefined);
  return data;
}

export function rememberedCep() {
  try {return validCep(sessionStorage.getItem(shippingCepStorage))??''} catch {return ''}
}

export function rememberCep(cep:string) {
  try {sessionStorage.setItem(shippingCepStorage,cep)} catch {}
}

export function DeliveryEstimate({delivery,paid=false}:{delivery:Window;paid?:boolean}) {
  const method=delivery.method??'standard';
  return <div className="commerce-estimate">
    {!paid&&<strong>{delivery.christmas?'Entrega antes do Natal':'Pague hoje para manter esta data'}</strong>}
    <span>{deliveryMethods[method].label} · {delivery.shippingCents?money(delivery.shippingCents):'Grátis'} · {delivery.from===delivery.by?'entrega até '+dateLabel(delivery.by):'previsão de '+deliveryLabel(delivery)}</span>
    {!paid&&delivery.christmas&&<small>Para Pix confirmado hoje, até 23h59 (Brasília).</small>}
  </div>;
}

export function useDeliveryPhase(initial:DeliveryPhase) {
  const [phase,setPhase]=useState(initial);
  useEffect(()=>{
    if(initial==='off'){setPhase('off');return}
    let timer:ReturnType<typeof setTimeout>;
    function sync() {
      clearTimeout(timer);
      const now=Date.now();
      setPhase(deliveryPhase(now));
      const next=[christmasCutoff,expressChristmasCutoff,salesEnd].find(cutoff=>cutoff>now);
      if(next)timer=setTimeout(sync,Math.min(next-now,2_147_483_647));
    }
    sync();
    document.addEventListener('visibilitychange',sync);
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',sync)};
  },[initial]);
  return initial==='off'?'off':phase;
}

export function canUseExpress(total?:number,freeExpress=false) {
  return total===undefined||total+deliveryFee('express',freeExpress)<=campaignOrderLimit;
}

export function deliveryCampaignCopy(phase:DeliveryPhase,freeExpress=false) {
  const christmas=phase==='standard'||phase==='express';
  return {
    headline:freeExpress?(christmas?'Frete expresso grátis antes do Natal':'Frete expresso grátis')
      :christmas?'Receba antes do Natal com frete grátis':'Frete grátis em todo o Brasil',
    condition:christmas?christmasShippingCondition(freeExpress):'',
  };
}

export function OrderLimitNotice({total}:{total:number}) {
  return <div className="commerce-limit" role="status">
    <h2>{campaignLimitHeading}</h2>
    <p className="commerce-limit-totals"><strong>{campaignLimitLabel}</strong><span>Total atual {money(total)}</span></p>
    <p>{campaignLimitInstruction(money(total-campaignOrderLimit))}</p>
  </div>;
}

export function DeliveryRibbon({phase:initial,linked=true}:{phase:DeliveryPhase;linked?:boolean}) {
  const phase=useDeliveryPhase(initial);
  if(phase==='off')return null;
  const content=<><Truck size={18} aria-hidden="true"/><span>{phase==='standard'||phase==='express'
    ?<><strong>Frete grátis antes do Natal</strong>{' '}<small>Para pagamentos até {christmasPaymentCutoffDate('express')}</small></>
    :<strong>{campaignRibbonLabel}</strong>}</span></>;
  return <div className="delivery-ribbon">{linked
    ?<Link className="delivery-ribbon-inner" href="/arvores-prontas" prefetch={false}>{content}</Link>
    :<div className="delivery-ribbon-inner">{content}</div>}
  </div>;
}

export function DeliveryOffer({phase:initial,buy=false,total}:{phase:DeliveryPhase;buy?:boolean;total?:number}) {
  const phase=useDeliveryPhase(initial);
  if(phase==='off'||(total!==undefined&&total>campaignOrderLimit))return null;
  const {headline,condition}=deliveryCampaignCopy(phase);
  return <section className="commerce-delivery" aria-label="Opções de entrega">
    <Truck size={21} aria-hidden="true"/>
    <div>
      <strong>{buy&&condition?'Compre agora para receber antes do Natal':headline}</strong>
      {condition&&<small>{condition}</small>}
      <span>{phase==='express'?`Entrega expressa grátis em até ${deliveryMethods.express.days} dias. `
        :<>Frete grátis em até {deliveryMethods.standard.days} dias{canUseExpress(total)&&` ou expresso em até ${deliveryMethods.express.days} dias por ${money(deliveryFee('express'))}`}. </>}
        Dias corridos após a confirmação do Pix.</span>
    </div>
  </section>;
}

export function DeliveryCampaignTag({phase:initial,total}:{phase:DeliveryPhase;total:number}) {
  const phase=useDeliveryPhase(initial);
  if(phase==='off'||total>campaignOrderLimit)return null;
  const eligible=phase==='standard'||phase==='express';
  return <small className="commerce-campaign-tag">{eligible?'Entrega antes do Natal':'Até acabar o estoque'}</small>;
}

export function DeliveryFlyer({phase:initial,home=false}:{phase:DeliveryPhase;home?:boolean}) {
  const phase=useDeliveryPhase(initial);
  if(phase==='off')return null;
  const christmas=phase==='standard'||phase==='express';
  return <section className={'delivery-flyer'+(home?' shop-wrap':' delivery-flyer-compact')} aria-label="Opções de entrega">
    <div className="delivery-flyer-content">
      <div>
        <h2>{christmas?'Compre agora para receber antes do Natal':'Entrega para todo o Brasil'}</h2>
        {christmas&&<p>{christmasShippingCondition()}</p>}
        <p>{phase==='express'?<>Entrega expressa grátis em até <strong>{deliveryMethods.express.days} dias</strong></>:<>Até <strong>{deliveryMethods.standard.days} dias no padrão</strong> ou <strong>{deliveryMethods.express.days} no expresso</strong></>}. Dias corridos após a confirmação do Pix.</p>
      </div>
      {home&&<Link className="shop-btn" href="/arvores-prontas" prefetch={false}>Ver kits para montar</Link>}
    </div>
  </section>;
}

export function submitForm(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}
