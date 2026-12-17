'use client';

import {useEffect,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {Truck} from '@phosphor-icons/react';
import {dateLabel,deliveryLabel,type Window} from '@/lib/shop/commercial';
import {money} from '@/lib/shop/catalog';
import {campaignLimitHeading,campaignLimitInstruction,campaignLimitLabel,campaignOrderLimit,campaignRibbonLabel,campaignTitle} from '@/lib/shop/campaign';
import {christmasShippingCondition,christmasCutoff,christmasPaymentCutoffDate,christmasPaymentCutoffLabel,deliveryFee,deliveryMethods,deliveryPhase,expressChristmasCutoff,salesEnd,type DeliveryPhase} from '@/lib/shop/delivery-window';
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

const christmasAddressInstruction='Confirme o Pix e salve o endereço no mesmo dia';

function christmasAddressCutoffs(standard:boolean,express:boolean) {
  return [
    standard&&'Padrão até '+christmasPaymentCutoffDate('standard'),
    express&&'Expresso até '+christmasPaymentCutoffDate('express'),
  ].filter(Boolean).join(' · ');
}

export function DeliveryEstimate({delivery,paid=false,addressAfterPix=false}:{delivery:Window;paid?:boolean;addressAfterPix?:boolean}) {
  const method=delivery.method??'standard';
  const christmas=delivery.christmas&&!paid;
  return <div className="commerce-estimate">
    {christmas&&<>
      <strong>Entrega antes do Natal</strong>
      <small>{addressAfterPix?`${christmasAddressInstruction}, até ${christmasPaymentCutoffLabel(method)}.`
        :christmasShippingCondition(method,delivery.shippingCents)}</small>
    </>}
    <span>{deliveryMethods[method].label} · {delivery.shippingCents?money(delivery.shippingCents):'Grátis'} · {delivery.from===delivery.by?'entrega até '+dateLabel(delivery.by):'previsão de '+deliveryLabel(delivery)}</span>
    {addressAfterPix&&!christmas&&<small>Para manter esta data, salve o endereço no mesmo dia do pagamento, até 23h59 de Brasília.</small>}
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

export function deliveryCampaignCopy(phase:DeliveryPhase,total?:number,freeExpress=false) {
  if(freeExpress){
    const beforeChristmas=phase==='standard'||phase==='express';
    return {headline:beforeChristmas?'Frete expresso grátis antes do Natal':'Frete expresso grátis',
      condition:beforeChristmas?christmasShippingCondition('express',0):''};
  }
  if(phase==='standard')return {headline:'Receba antes do Natal com frete grátis',condition:christmasShippingCondition('standard')};
  if(phase==='express'&&canUseExpress(total))return {headline:'Receba antes do Natal com o frete expresso',condition:christmasShippingCondition('express')};
  return {headline:'Frete grátis em todo o Brasil',condition:''};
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
  const content=<><Truck size={18} aria-hidden="true"/><span><strong>{campaignTitle}</strong>{' '}<small>{campaignRibbonLabel}</small></span></>;
  return <div className="delivery-ribbon">{linked
    ?<Link className="delivery-ribbon-inner" href="/arvores-prontas" prefetch={false}>{content}</Link>
    :<div className="delivery-ribbon-inner">{content}</div>}
  </div>;
}

export function DeliveryOffer({phase:initial,buy=false,total,freeExpress=false,addressAfterPix=false}:{
  phase:DeliveryPhase;buy?:boolean;total?:number;freeExpress?:boolean;addressAfterPix?:boolean;
}) {
  const phase=useDeliveryPhase(initial);
  if(phase==='off'||(total!==undefined&&total>campaignOrderLimit))return null;
  const {headline,condition}=deliveryCampaignCopy(phase,total,freeExpress);
  const showChristmas=buy&&Boolean(condition);
  const express=canUseExpress(total,freeExpress);
  return <section className="commerce-delivery" aria-label="Opções de entrega">
    <Truck size={21} aria-hidden="true"/>
    <div>
      <strong>{freeExpress?`Expresso grátis em até ${deliveryMethods.express.days} dias`:showChristmas?'Compre agora para receber antes do Natal':headline}</strong>
      {freeExpress&&showChristmas&&<span>Compre agora para receber antes do Natal</span>}
      {condition&&(addressAfterPix?<small>{christmasAddressInstruction}, até 23h59 de Brasília.{' '}
        {christmasAddressCutoffs(phase==='standard',express)}.</small>:<small>{condition}</small>)}
      <span>{freeExpress?null:<>Frete grátis em até {deliveryMethods.standard.days} dias{express&&` ou expresso em até ${deliveryMethods.express.days} dias por ${money(deliveryFee('express'))}`}. </>}
        {addressAfterPix?'Dias corridos com o endereço salvo no dia do Pix.':'Dias corridos após a confirmação do Pix.'}</span>
    </div>
  </section>;
}

export function DeliveryCampaignTag({phase:initial,total,freeExpress=false}:{phase:DeliveryPhase;total:number;freeExpress?:boolean}) {
  const phase=useDeliveryPhase(initial);
  if(phase==='off'||total>campaignOrderLimit)return null;
  const eligible=phase==='standard'||(phase==='express'&&canUseExpress(total,freeExpress));
  return <small className="commerce-campaign-tag">{eligible?'Entrega antes do Natal':'Até acabar o estoque'}</small>;
}

export function ReadyTreeDelivery({phase:initial}:{phase:DeliveryPhase}) {
  const phase=useDeliveryPhase(initial);
  if(phase==='off')return null;
  const christmas=phase==='standard'||phase==='express';
  return <aside className="ready-landing-delivery" aria-label="Prazos de entrega">
    <Truck size={21} aria-hidden="true"/>
    <div>
      <strong>{christmas?'Receba antes do Natal':'Entrega para todo o Brasil'}</strong>
      {christmas ? <>
        <span>{christmasAddressInstruction}, até 23h59 de Brasília.</span>
        <span><b>{christmasAddressCutoffs(phase==='standard',true)}</b></span>
        {phase==='express'&&<span>Padrão em até {deliveryMethods.standard.days} dias corridos.</span>}
      </> : <span>Até {deliveryMethods.standard.days} dias corridos no padrão ou {deliveryMethods.express.days} no expresso, com o endereço salvo no dia do Pix.</span>}
    </div>
  </aside>;
}

export function DeliveryFlyer({phase:initial,home=false}:{phase:DeliveryPhase;home?:boolean}) {
  const phase=useDeliveryPhase(initial);
  if(phase==='off')return null;
  const christmas=phase==='standard'||phase==='express';
  return <section className={'delivery-flyer'+(home?' shop-wrap':' delivery-flyer-compact')} aria-label="Opções de entrega">
    <div className="delivery-flyer-content">
      <div>
        <h2>{christmas?'Compre agora para receber antes do Natal':'Entrega para todo o Brasil'}</h2>
        {phase==='standard'&&<p>{christmasShippingCondition('standard')}</p>}
        {phase==='express'&&<p>Entrega antes do Natal com frete expresso para Pix confirmado até {christmasPaymentCutoffLabel('express')}.</p>}
        <p>Até <strong>{deliveryMethods.standard.days} dias no padrão</strong> ou <strong>{deliveryMethods.express.days} no expresso</strong>. Dias corridos após a confirmação do Pix.</p>
      </div>
      {home&&<Link className="shop-btn" href="/arvores-prontas" prefetch={false}>Ver kits para montar</Link>}
    </div>
  </section>;
}

export function submitForm(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}
