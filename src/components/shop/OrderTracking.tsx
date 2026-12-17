'use client';

import {useEffect,useRef,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {dateLabel,deliveryLabel,volumeStates,type OrderItem,type Tracking} from '@/lib/shop/commercial';
import {deliveryMethods} from '@/lib/shop/delivery-window';
import {money} from '@/lib/shop/catalog';
import {commerceRequest} from './CommerceClient';

function items(lines:OrderItem[]) {
  return <ul className="shop-review-lines">{lines.map(line=><li key={line.sku}>{line.quantity} × {line.name} · {line.variant}</li>)}</ul>;
}
const timestamp=(value:string)=>new Date(value).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'});

export function OrderTracking() {
  const [code,setCode]=useState('');
  const [result,setResult]=useState<Tracking|null>(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const focus=useRef<HTMLHeadingElement>(null);
  const active=useRef<AbortController|null>(null);
  async function lookup(value:string) {
    active.current?.abort();
    const clean=value.trim();
    if(/^ADS-\d+$/i.test(clean)) {
      setResult(null);setBusy(false);
      setError('Esse é o número do pedido. Use o código de acompanhamento exibido na confirmação do Pix.');
      return;
    }
    const request=new AbortController();
    active.current=request;
    setError('');setResult(null);setBusy(true);
    try {
      const data=await commerceRequest<{tracking:Tracking}>({action:'track',code:clean},undefined,request.signal);
      if(!request.signal.aborted)setResult(data.tracking);
    } catch(error) {if(!request.signal.aborted)setError((error as Error).message)}
    finally {if(!request.signal.aborted)setBusy(false)}
  }
  useEffect(()=>{
    const value=window.location.hash.slice(1);
    if(/^[\w-]{24}$/.test(value)) {
      setCode(value);void lookup(value);
    }
    return ()=>active.current?.abort();
  },[]);
  useEffect(()=>{
    if(!result)return;
    if(window.location.hash) history.replaceState(history.state,'',window.location.pathname+window.location.search);
    focus.current?.focus();
  },[result]);
  function submit(event:FormEvent<HTMLFormElement>) {event.preventDefault();void lookup(code)}
  return <>
    <form className="commerce-cep-row" onSubmit={submit}>
      <label className="shop-field">Código de acompanhamento<input name="code" value={code}
        onChange={event=>{setCode(event.target.value);setError('')}}
        aria-describedby={error?'tracking-instructions tracking-error':'tracking-instructions'}
        aria-invalid={Boolean(error)||undefined} autoCapitalize="none" spellCheck={false}
        autoComplete="off" maxLength={64} required/></label>
      <button className="shop-btn" disabled={busy}>{busy?'Consultando…':'Rastrear'}</button>
    </form>
    <p id="tracking-error" role="status" className="commerce-error">{error}</p>
    {!result&&<p><Link className="shop-text-link" href="/ajuda/contato#ajuda-pedido">Preciso recuperar meu link de acompanhamento</Link></p>}
    {result&&<div className="commerce-tracking">
      <h2 ref={focus} tabIndex={-1}>Pedido {result.reference}</h2>
      <p>Pagamento confirmado em {timestamp(result.paidAt)}</p>
      <p>{deliveryMethods[result.delivery.method??'standard'].label} · {result.delivery.shippingCents?money(result.delivery.shippingCents):'Grátis'} · entrega informada na compra {deliveryLabel(result.delivery)}</p>
      {result.preparing.length>0&&<section><h3>Em preparação</h3>{items(result.preparing)}</section>}
      {result.volumes.map((volume,index)=><section key={volume.id}>
        <h3>Volume {index+1} · {volumeStates[volume.state]}</h3>
        <dl className="shop-totals"><div><dt>Transportadora</dt><dd>{volume.carrier}</dd></div>
          <div><dt>Código do volume</dt><dd>{volume.carrier_code}</dd></div>
          <div><dt>Despachado em</dt><dd>{timestamp(volume.shipped_at)}</dd></div>
          <div><dt>Previsão atual</dt><dd>{dateLabel(volume.arrival_date)}</dd></div></dl>
        {items(volume.contents)}
        <ol className="commerce-timeline">{result.history.filter(event=>event.volume_id===volume.id).map(event=>
          <li key={event.id}><time dateTime={event.at}>{timestamp(event.at)}</time> · {event.kind==='forecast'?'Previsão atualizada para '+dateLabel(event.arrival_date!):event.state?volumeStates[event.state]:'Atualização do envio'}</li>)}</ol>
      </section>)}
    </div>}
  </>;
}
