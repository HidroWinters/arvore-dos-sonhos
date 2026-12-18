'use client';

import {useEffect,useRef,useState} from 'react';
import {ArrowClockwise,ArrowRight,MagnifyingGlass,Package} from '@phosphor-icons/react';
import {money} from '@/lib/shop/catalog';
import {orderPricing} from '@/lib/shop/promotions';
import {adminOrderFilters,deliveryLabel,hasDeliveryAddress,referenceFor,volumeStates,type AdminOrderFilter,type Order,type OrderEvent,type Volume} from '@/lib/shop/commercial';
import {brazilDate,deliveryMethods,purchasePromise} from '@/lib/shop/delivery-window';
import {commerceRequest,submitForm} from './CommerceClient';

const url='/api/commerce-admin';
const words={pending:'Aguardando Pix',paid:'Pago',expired:'Pix vencido',cancelled:'Pix cancelado',creating:'Gerando Pix',review:'Conferir pagamento'};
const mailWords:Record<string,string>={queued:'Na fila',sent:'Enviado',attention:'Requer atenção',paid:'Confirmação de pagamento',merchant:'Aviso à loja',shipment:'Despacho',forecast:'Previsão atualizada'};
type Row=Pick<Order,'id'|'created_at'|'paid_at'|'reference'|'payment_state'|'total_cents'|'admin_seen'>&{
  uf:string|null;remaining:number;deliverBy:string;shipping:string|null;addressReady:boolean;
};
type Detail={order:Omit<Order,'access_hash'|'tracking_hash'|'quote_hash'>;volumes:Volume[];history:OrderEvent[];pix:{externalId:string;checkedAt:string|null;expiresAt:string|null}|null;
  trackingPath:string|null;mailEnabled:boolean;
  mail:{id:number;kind:string;state:string;attempts:number}[]};
type QueueCheck={payments:{attempts:number;failures:number}|null;mail:number|null;mailEnabled:boolean;manualTracking:boolean};
type Settings={paused:string[];variants:{sku:string;label:string}[];
  readiness:{pix:boolean;webhook:boolean;email:boolean;manualTracking:boolean;seller:boolean;accepting:boolean;closed:boolean;pilot:boolean};
};
const connectionLabels={
  preview:'A consulta à TichuPay está disponível no painel publicado.',
  missing:'Cadastre a chave TICHUPAY_API_KEY no servidor.',
  invalid:'A TichuPay recusou a chave cadastrada.',
  unavailable:'A TichuPay não respondeu como esperado. Tente novamente em instantes.',
  connected:'A TichuPay aceitou a chave.',
};
type Connection={connection:keyof typeof connectionLabels;webhookConfigured:boolean};
const dateTime=(value:string)=>new Date(value).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'});
const localTime=(value:string)=>new Date(Date.parse(value)-3*3600_000).toISOString().slice(0,16);
async function get<T>(query='',signal?:AbortSignal):Promise<T> {
  const response=await fetch(url+query,{cache:'no-store',signal});
  const data=await response.json();
  if(!response.ok) throw new Error(data.error);
  return data;
}

function DispatchForm({order,volumes,volume,save,busy}:{
  order:Detail['order'];volumes:Volume[];volume?:Volume;save:(body:Record<string,unknown>)=>void;busy:boolean;
}) {
  const id=useRef(volume?.id??'');
  const allocated=new Map<string,number>();
  for(const shipment of volumes) if(shipment.id!==volume?.id) {
    for(const item of shipment.items) allocated.set(item.sku,(allocated.get(item.sku)??0)+item.quantity);
  }
  const available=order.items.map(item=>({...item,left:item.quantity-(allocated.get(item.sku)??0)})).filter(item=>item.left>0);
  const date=localTime(volume?.shipped_at??new Date().toISOString());
  return <form className="commerce-admin-form" onSubmit={event=>{
    const form=submitForm(event);
    const shipped=new Date(String(form.shipped_at)+':00-03:00');
    if(!Number.isFinite(+shipped)) return;
    id.current ||= crypto.randomUUID();
    save({action:'volume',orderId:order.id,id:id.current,carrier:form.carrier,carrier_code:form.carrier_code,
      shipped_at:volume&&form.shipped_at===localTime(volume.shipped_at)?volume.shipped_at:shipped.toISOString(),
      arrival_date:form.arrival_date,state:form.state,items:order.items.map(({sku})=>({sku,quantity:Number(form[sku])})).filter(line=>line.quantity>0)});
  }}>
    <div className="commerce-fields">
      <label className="shop-field">Transportadora<input name="carrier" maxLength={80} defaultValue={volume?.carrier} required/></label>
      <label className="shop-field">Código do volume<input name="carrier_code" maxLength={80} defaultValue={volume?.carrier_code} required/></label>
    </div>
    <div className="commerce-fields">
      <label className="shop-field">Despacho (Brasília)<input name="shipped_at" type="datetime-local" defaultValue={date} required/></label>
      <label className="shop-field">Previsão atual de entrega<input name="arrival_date" type="date" defaultValue={volume?.arrival_date??[date.slice(0,10),order.delivery.by].sort().at(-1)} required/></label>
    </div>
    <label className="shop-field">Status<select name="state" defaultValue={volume?.state??'shipped'}>{Object.entries(volumeStates).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
    <fieldset className="commerce-volume-lines"><legend>Embalagens neste volume</legend>{available.map(item=><label className="shop-field" key={item.sku}>
      <span>{item.name} · {item.variant}<small>Até {item.left} {item.left===1?'embalagem':'embalagens'}</small></span>
      <input name={item.sku} type="number" min="0" max={item.left} defaultValue={volume?.items.find(line=>line.sku===item.sku)?.quantity??0}/></label>)}</fieldset>
    <button className="shop-btn" disabled={busy}>{volume?'Salvar alterações':'Registrar despacho'}</button>
  </form>;
}

export function CommercialAdmin({signedIn,preview}:{signedIn:boolean;preview:boolean}) {
  const [active,setActive]=useState(signedIn);
  const [orders,setOrders]=useState<Row[]>([]);
  const [detail,setDetail]=useState<Detail|null>(null);
  const [settings,setSettings]=useState<Settings|null>(null);
  const [connection,setConnection]=useState<Connection|null>(null);
  const [trackingFallback,setTrackingFallback]=useState<{path:string;link:string}|null>(null);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [volumeForm,setVolumeForm]=useState(0);
  const [page,setPage]=useState<'orders'|'settings'>('orders');
  const [offset,setOffset]=useState(0);
  const [more,setMore]=useState(false);
  const [filter,setFilter]=useState<AdminOrderFilter>('all');
  const [query,setQuery]=useState('');
  const [reference,setReference]=useState('');
  const [loading,setLoading]=useState(true);
  const [detailLoading,setDetailLoading]=useState(false);
  const detailHeading=useRef<HTMLHeadingElement>(null);
  const detailRequest=useRef<AbortController|null>(null);
  const listQuery='?'+new URLSearchParams({offset:String(offset),filter,reference});

  async function loadList() {
    const payload=await get<{orders:Row[];more?:boolean}>(listQuery);
    setOrders(payload.orders);setMore(Boolean(payload.more));
  }
  async function show(id:string) {
    detailRequest.current?.abort();
    const controller=new AbortController();
    detailRequest.current=controller;
    setDetailLoading(true);setMessage('');
    try {
      const next=await get<Detail>('?id='+id,controller.signal);
      if(!controller.signal.aborted){setDetail(next);setVolumeForm(0);}
    } catch(error) {
      if(!controller.signal.aborted) setMessage((error as Error).message);
    } finally {
      if(!controller.signal.aborted) setDetailLoading(false);
    }
  }
  async function loadSettings() {setSettings(await get<Settings>('?settings=1'))}
  async function copyTracking(path:string) {
    const link=new URL(path,window.location.origin).href;
    try {
      await navigator.clipboard.writeText(link);
      setTrackingFallback(null);
      setMessage('Link de acompanhamento copiado.');
    } catch {
      setTrackingFallback({path,link});
      setMessage('Selecione o link de acompanhamento para copiar.');
    }
  }

  useEffect(()=>{
    if(!active||page!=='orders')return;
    const controller=new AbortController();
    let requesting=false;
    async function load() {
      if(requesting||document.visibilityState==='hidden')return;
      requesting=true;
      try {
        const payload=await get<{orders:Row[];more?:boolean}>(listQuery,controller.signal);
        if(!controller.signal.aborted){setOrders(payload.orders);setMore(Boolean(payload.more));}
      } catch(error) {
        if(!controller.signal.aborted)setMessage((error as Error).message);
      } finally {
        if(!controller.signal.aborted)setLoading(false);
        requesting=false;
      }
    }
    void load();
    const timer=setInterval(()=>void load(),30000);
    document.addEventListener('visibilitychange',load);
    return ()=>{controller.abort();clearInterval(timer);document.removeEventListener('visibilitychange',load);};
  },[active,page,listQuery]);

  const detailId=detail?.order.id;
  useEffect(()=>{
    if(detailId&&matchMedia('(max-width: 860px)').matches) detailHeading.current?.focus();
  },[detailId]);

  async function command(body:Record<string,unknown>) {
    if(busy)return;
    setBusy(true);setMessage('');
    try {
      let queueCheck:QueueCheck|undefined;
      if(preview&&['login','logout'].includes(String(body.action))) {
        await commerceRequest({type:body.action,password:body.password},'/api/demo-admin');
      } else {
        if(body.action==='check-tichupay') {
          setConnection(null);
          setConnection(await commerceRequest<Connection>(body,url));
          return;
        }
        if(body.action==='check-queue') queueCheck=await commerceRequest<QueueCheck>(body,url);
        else await commerceRequest(body,url);
      }
      if(body.action==='login') {setActive(true);return}
      if(body.action==='logout') {
        detailRequest.current?.abort();
        setActive(false);setDetail(null);setConnection(null);setOrders([]);setSettings(null);
        setOffset(0);setFilter('all');setQuery('');setReference('');setPage('orders');setLoading(true);
        return;
      }
      if(page==='settings') await loadSettings();
      else {
        await loadList();
        if(detail) {
          setDetail(await get<Detail>('?id='+detail.order.id));
          if(body.action==='volume') setVolumeForm(value=>value+1);
        }
      }
      if(queueCheck) {
        const {payments,mail,mailEnabled,manualTracking}=queueCheck;
        const pixSummary=payments
          ?'Pix consultados: '+payments.attempts+'. Falhas na consulta: '+payments.failures+'.'
          :'A consulta de Pix está indisponível. Tente novamente.';
        const mailSummary=manualTracking?'O acompanhamento é compartilhado pelo atendimento.':!mailEnabled?'E-mails aguardam a configuração do remetente.':
          mail===null?'A fila de e-mails está indisponível. Tente novamente.':'E-mails processados da fila: '+mail+'.';
        setMessage(pixSummary+' '+mailSummary);
      } else setMessage(body.action==='check-payment'?'Situação do pagamento atualizada.':'Alteração salva.');
    } catch(error) {setMessage((error as Error).message)}
    finally {setBusy(false)}
  }

  const newOrders=orders.filter(order=>order.payment_state==='paid'&&!order.admin_seen).length;
  const toShip=orders.filter(order=>order.payment_state==='paid'&&order.addressReady&&order.remaining>0).length;
  const waiting=orders.filter(order=>order.payment_state==='pending'||order.payment_state==='creating').length;
  const orderedPackages=detail?.order.items.reduce((sum,item)=>sum+item.quantity,0)??0;
  const shippedPackages=detail?.volumes.reduce((sum,volume)=>sum+volume.items.reduce((count,line)=>count+line.quantity,0),0)??0;
  return <section className="shop-wrap shop-page commerce-admin">
    <div className="shop-page-heading">
      <h1>Painel de pedidos</h1>
      <p>{active?'Acompanhe pagamentos Pix e prepare os envios.':'Entre para gerenciar pedidos e rastreamentos.'}</p>
    </div>
    {!active?<form className="shop-checkout-card commerce-admin-form" onSubmit={event=>{
      const data=submitForm(event);void command({action:'login',...data});
    }}>
      {!preview&&<label className="shop-field">E-mail<input name="email" type="email" autoComplete="username" required/></label>}
      <label className="shop-field">Senha<input name="password" type="password" autoComplete="current-password" required/></label>
      <button className="shop-btn" disabled={busy}>Entrar</button>
    </form>:<>
      <div className="commerce-admin-nav">
        <button className="shop-btn shop-btn-outline" aria-pressed={page==='orders'} onClick={()=>{setPage('orders');setMessage('')}}>Pedidos</button>
        <button className="shop-btn shop-btn-outline" aria-pressed={page==='settings'} onClick={()=>{setPage('settings');setMessage('');void loadSettings().catch(error=>setMessage(error.message))}}>Configurações</button>
        <button className="shop-quiet" onClick={()=>void command({action:'logout'})}>Sair</button>
      </div>
      {page==='settings'&&!settings&&<p role="status">Carregando configurações…</p>}
      {page==='settings'&&settings&&<div className="commerce-admin-grid">
        <section className="shop-checkout-card">
          <h2>Pix na TichuPay</h2>
          <button className="shop-btn shop-btn-outline" disabled={busy} onClick={()=>void command({action:'check-tichupay'})}>Verificar conexão</button>
          <div role="status">
            {connection&&<p>{connectionLabels[connection.connection]}</p>}
            {connection&&connection.connection!=='preview'&&<p>{connection.webhookConfigured
              ?'Segredo de assinatura cadastrado. O recebimento é registrado no painel da TichuPay.'
              :'Cadastre o segredo TICHUPAY_WEBHOOK_SECRET no servidor.'}</p>}
          </div>
        </section>
        <section className="shop-checkout-card"><h2>Configuração do checkout</h2>
          <dl className="shop-totals">{Object.entries({
            'Chave TichuPay':settings.readiness.pix,'Assinatura do webhook':settings.readiness.webhook,
            ...(!settings.readiness.manualTracking?{'Remetente de e-mail':settings.readiness.email}:{}),'Dados do vendedor':settings.readiness.seller,
          }).map(([label,ready])=><div key={label}><dt>{label}</dt><dd>{ready?'Configurado':'Pendente'}</dd></div>)}</dl>
          <p>{settings.readiness.accepting?(settings.readiness.pilot?'Checkout restrito à equipe.':'Checkout disponível.'):
            settings.readiness.closed?'Prazo da campanha encerrado.':'Aguardando a configuração de pagamento e atendimento.'}</p>
          {settings.readiness.pilot&&settings.readiness.accepting&&
            <a className="shop-btn shop-btn-outline" href="/checkout?kit=natal-classico">Abrir checkout do piloto</a>}
          <p>{purchasePromise}.</p>
          <p>Expresso nacional em até {deliveryMethods.express.days} dias corridos por R$ 15,00, grátis nos kits prontos de mais de R$ 85 até R$ 100. Em 20 e 21/12, grátis em todos os pedidos: envie pelo expresso.</p>
          {settings.readiness.manualTracking&&<p>Envio manual de rastreio pelo e-mail de atendimento.</p>}
        </section>
        <section className="shop-checkout-card"><h2>Disponibilidade por variante</h2>
          <form className="commerce-admin-form" onSubmit={event=>{
            const form=submitForm(event);void command({action:'pause',sku:form.sku,paused:form.status==='paused'});
          }}>
            <label className="shop-field">Variante<select name="sku" required>{settings.variants.map(({sku,label})=><option value={sku} key={sku}>{label}{settings.paused.includes(sku)?' (pausada)':''}</option>)}</select></label>
            <label className="shop-field">Disponibilidade<select name="status"><option value="paused">Pausar venda</option><option value="active">Liberar venda</option></select></label>
            <button className="shop-btn" disabled={busy}>Salvar disponibilidade</button>
          </form>
        </section>
      </div>}
      {page==='orders'&&<>
        <div className="commerce-order-toolbar">
          <form role="search" onSubmit={event=>{
            event.preventDefault();
            const value=query.trim();
            if(value&&!/^(?:ADS-)?\d{1,15}$/i.test(value)){
              setMessage('Digite o número do pedido, como ADS-000001.');
              return;
            }
            setMessage('');
            if(value!==reference||offset){setLoading(true);setOffset(0);setReference(value);}
          }}>
            <label className="shop-field">Número do pedido<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="ADS-000001" maxLength={19}/></label>
            <button className="shop-btn shop-btn-outline" type="submit" aria-label="Buscar pedido"><MagnifyingGlass size={19}/></button>
            {reference&&<button className="shop-quiet" type="button" onClick={()=>{setLoading(true);setQuery('');setReference('');setOffset(0);}}>Limpar</button>}
          </form>
          <label className="shop-field">Status do Pix<select value={filter} onChange={event=>{setLoading(true);setOffset(0);setFilter(event.target.value as AdminOrderFilter);}}>
            {Object.entries(adminOrderFilters).map(([value,label])=><option value={value} key={value}>{label}</option>)}
          </select></label>
          <button className="shop-btn shop-btn-outline" disabled={busy} onClick={()=>void command({action:'check-queue'})}>
            <ArrowClockwise size={18} aria-hidden="true"/> Verificar pendências
          </button>
        </div>
        {filter==='all'&&!reference&&<dl className="commerce-order-stats" aria-label="Resumo dos pedidos nesta página">
          <div><dt>Pagos não vistos</dt><dd>{loading?'—':newOrders}</dd></div>
          <div><dt>A despachar</dt><dd>{loading?'—':toShip}</dd></div>
          <div><dt>Aguardando Pix</dt><dd>{loading?'—':waiting}</dd></div>
        </dl>}
        <div className="commerce-admin-grid commerce-workspace">
          <section className="shop-checkout-card commerce-order-inbox" aria-busy={loading}>
            <h2>{reference?'Resultado da busca':'Pedidos recentes'}</h2>
            {loading?<p role="status">Carregando pedidos…</p>:orders.length===0&&<div className="commerce-order-empty">
              <Package size={25} aria-hidden="true"/>
              <p>{reference||filter!=='all'?'Nenhum pedido encontrado.':'Os primeiros pedidos aparecerão aqui.'}</p>
            </div>}
            {!loading&&<ul className="commerce-order-list">{orders.map(order=>{
              const late=order.payment_state==='paid'&&order.addressReady&&order.remaining>0&&order.deliverBy<brazilDate(new Date());
              return <li key={order.id}><button className="shop-btn shop-btn-outline" aria-pressed={detail?.order.id===order.id}
                onClick={()=>void show(order.id)}>
                <strong>{referenceFor(order.reference)} <span>{money(order.total_cents)}</span></strong>
                <small>{dateTime(order.created_at)}{order.uf&&' · '+order.uf}</small>
                <span className="commerce-order-tags"><span>{words[order.payment_state]}</span>{order.shipping&&<span>{order.shipping}</span>}</span>
                {late&&<span className="commerce-order-warning">Prazo vencido · {order.remaining} a despachar</span>}
              </button></li>;
            })}</ul>}
            <div className="commerce-order-paging">
              {offset>0&&<button className="shop-quiet" onClick={()=>{setLoading(true);setOffset(offset-25);}}>Mais recentes</button>}
              {more&&<button className="shop-quiet" onClick={()=>{setLoading(true);setOffset(offset+25);}}>Mais antigos <ArrowRight size={14}/></button>}
            </div>
          </section>
          {detailLoading&&<p role="status">Abrindo pedido…</p>}
          {!detailLoading&&detail&&<article className="shop-checkout-card commerce-order-detail">
            <h2 ref={detailHeading} tabIndex={-1}>{referenceFor(detail.order.reference)}</h2>
            <p>{words[detail.order.payment_state]}{detail.order.payment_state==='paid'&&!hasDeliveryAddress(detail.order.buyer)&&' · aguardando endereço'} · {money(detail.order.total_cents)}</p>
            {detail.order.paid_at&&<p>Pix confirmado em {dateTime(detail.order.paid_at)} (Brasília)</p>}
            {detail.trackingPath&&<div className="commerce-admin-nav">
              <button className="shop-btn shop-btn-outline" onClick={()=>void copyTracking(detail.trackingPath??'')}>Copiar link de acompanhamento</button>
              <a className="shop-quiet" href={detail.trackingPath} target="_blank" rel="noopener noreferrer">Abrir acompanhamento</a>
            </div>}
            {trackingFallback&&trackingFallback.path===detail.trackingPath&&<label className="shop-field">Link de acompanhamento
              <input readOnly value={trackingFallback.link} onFocus={event=>event.currentTarget.select()}/>
            </label>}
            {detail.trackingPath&&hasDeliveryAddress(detail.order.buyer)&&(!detail.mailEnabled||!detail.order.email_automatic)&&<p>Enviar o link pelo e-mail de atendimento para{' '}
              <a className="shop-text-link" href={'mailto:'+encodeURIComponent(detail.order.buyer.email)+'?subject='+encodeURIComponent('Acompanhamento do pedido '+referenceFor(detail.order.reference))}>{detail.order.buyer.email}</a>.
            </p>}
            {detail.pix&&<section className="commerce-payment-detail">
              <h3>Pix</h3>
              <dl className="shop-totals">
                <div><dt>Referência na TichuPay</dt><dd className="commerce-code">{detail.pix.externalId}</dd></div>
                {['pending','creating'].includes(detail.order.payment_state)&&detail.pix.expiresAt&&<div><dt>Validade do Pix</dt><dd>{dateTime(detail.pix.expiresAt)}</dd></div>}
                {detail.pix.checkedAt&&<div><dt>Última tentativa de consulta</dt><dd>{dateTime(detail.pix.checkedAt)}</dd></div>}
              </dl>
              {['pending','creating'].includes(detail.order.payment_state)&&<button className="shop-btn shop-btn-outline" disabled={busy}
                onClick={()=>void command({action:'check-payment',orderId:detail.order.id})}>Atualizar pagamento</button>}
            </section>}
            <p>{deliveryMethods[detail.order.delivery.method??'standard'].label} · {money(detail.order.delivery.shippingCents??0)} cobrado na compra
              {hasDeliveryAddress(detail.order.buyer)&&' · entrega '+deliveryLabel(detail.order.delivery)}</p>
            {!detail.order.admin_seen&&<button className="shop-quiet" disabled={busy} onClick={()=>void command({action:'seen',orderId:detail.order.id})}>Marcar como visto</button>}
            <h3>Dados de entrega</h3>
            {hasDeliveryAddress(detail.order.buyer)?<address>{detail.order.buyer.name}<br/>{detail.order.buyer.email}<br/>{detail.order.buyer.street}, {detail.order.buyer.number} {detail.order.buyer.complement}<br/>
              {detail.order.buyer.district} · {detail.order.buyer.city}/{detail.order.buyer.uf} · {detail.order.buyer.cep}</address>:
              <p>Pedido do fluxo antigo: o cliente informa o endereço após a confirmação do Pix.</p>}
            <ul className="shop-review-lines">{detail.order.items.map(item=><li key={item.sku}><span>{item.quantity} × {item.name} · {item.variant}{item.addon&&<small>Complemento</small>}</span><strong>{money(item.quantity*item.unitPrice)}</strong></li>)}</ul>
            {orderPricing(detail.order.items).discount>0&&<p className="holiday-discount">Desconto extra nos kits · − {money(orderPricing(detail.order.items).discount)}</p>}
            <form className="commerce-cep-row" key={detail.order.id+':'+detail.order.freight_cents} onSubmit={event=>{
              const form=submitForm(event);void command({action:'freight',orderId:detail.order.id,cents:Math.round(Number(form.cost)*100)});
            }}>
              <label className="shop-field">Custo de frete da loja (R$)<input name="cost" type="number" min="0" step="0.01" defaultValue={detail.order.freight_cents/100} required/></label>
              <button className="shop-btn shop-btn-outline" disabled={busy}>Salvar custo</button>
            </form>
            {detail.order.payment_state==='paid'&&hasDeliveryAddress(detail.order.buyer)&&<section className="commerce-volumes"><h3>Volumes</h3>
              <p>{shippedPackages} de {orderedPackages} {orderedPackages===1?'embalagem registrada':'embalagens registradas'} em volumes.</p>
              {detail.volumes.map((volume,index)=><details key={volume.id}><summary>Volume {index+1} · {volumeStates[volume.state]} · {volume.carrier_code}</summary>
                <DispatchForm order={detail.order} volumes={detail.volumes} volume={volume} save={command} busy={busy}/></details>)}
              {shippedPackages<orderedPackages&&<details><summary>Registrar novo volume</summary><DispatchForm key={detail.order.id+':'+volumeForm}
                order={detail.order} volumes={detail.volumes} save={command} busy={busy}/></details>}
            </section>}
            <h3>Histórico</h3>
            <ul className="commerce-timeline">{detail.history.map(event=><li key={event.id}>{dateTime(event.at)} · {event.state?volumeStates[event.state]:event.kind==='paid'?'Pix confirmado':'Revisão de pagamento'}
              {event.arrival_date&&' · previsão '+event.arrival_date.split('-').reverse().join('/')}</li>)}</ul>
            {(detail.mail.length>0||detail.mailEnabled&&detail.order.email_automatic)&&<>
              <h3>E-mails</h3>
              {!detail.mail.length&&<p>Nenhum e-mail de pedido registrado.</p>}
              <ul className="commerce-timeline">{detail.mail.map(mail=><li key={mail.id}>{mailWords[mail.kind]} · {mailWords[mail.state]}
                {mail.state==='attention'&&detail.mailEnabled&&<button className="shop-quiet" onClick={()=>void command({action:'retry-mail',orderId:detail.order.id,id:mail.id})}>Tentar de novo</button>}</li>)}</ul>
            </>}
          </article>}
        </div>
      </>}
    </>}
    <p className="shop-message" role="status">{message}</p>
  </section>;
}
