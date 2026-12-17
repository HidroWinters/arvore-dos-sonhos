'use client';

import {useCallback,useEffect,useRef,useState,type FormEvent} from 'react';
import {money} from '@/lib/shop/catalog';
import type {DemoOrder,demoOrderDetail} from '@/lib/shop/demo-orders';
import {paymentActions,paymentLabels} from '@/lib/shop/demo-status';

type Detail=NonNullable<ReturnType<typeof demoOrderDetail>>;
const formatDate=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'});
const date=(value:string)=>formatDate.format(new Date(value));

export function DemoDashboard({configured,signedIn}:{configured:boolean;signedIn:boolean}) {
  const [active,setActive]=useState(signedIn);
  const [orders,setOrders]=useState<DemoOrder[]>([]);
  const [detail,setDetail]=useState<Detail|null>(null);
  const [unread,setUnread]=useState(0);
  const [ready,setReady]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const selected=useRef<number|null>(null);
  const submitting=useRef(false);
  const requestNumber=useRef(0);

  const leave=useCallback(()=>{
    requestNumber.current++;
    setActive(false);setOrders([]);setDetail(null);setUnread(0);setReady(false);
    selected.current=null;
  },[]);
  const refresh=useCallback(async ()=>{
    const requestId=++requestNumber.current;
    try {
      const response=await fetch('/api/demo-admin',{cache:'no-store'});
      if(requestId!==requestNumber.current)return;
      if(response.status===401){leave();return;}
      if(!response.ok)throw new Error();
      const data=await response.json();
      if(requestId!==requestNumber.current)return;
      setOrders(data.orders);setUnread(data.unread);setReady(true);
    } catch {if(requestId===requestNumber.current)setMessage('Não foi possível atualizar a lista de pedidos.');}
  },[leave]);
  useEffect(()=>{
    if(!active)return;
    void refresh();
    const timer=setInterval(refresh,5000);
    return ()=>{clearInterval(timer);requestNumber.current++;};
  },[active,refresh]);

  async function submit(body:Record<string,unknown>) {
    if(submitting.current)return false;
    submitting.current=true;
    setBusy(true);setMessage('');
    try {
      const response=await fetch('/api/demo-admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const data=await response.json();
      if(!response.ok){
        if(response.status===401&&body.type!=='login')leave();
        setMessage(data.error||'Não foi possível concluir a ação.');
        return false;
      }
      if(body.type==='login')setActive(true);
      else if(body.type==='logout')leave();
      else {
        if(data.order?.id===selected.current)setDetail(data.order);
        await refresh();
      }
      return true;
    } catch {setMessage('Não foi possível acessar o painel. Tente novamente.');return false;}
    finally {submitting.current=false;setBusy(false);}
  }

  function login(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password=new FormData(event.currentTarget).get('password');
    event.currentTarget.reset();
    void submit({type:'login',password});
  }
  async function open(id:number) {
    selected.current=id;
    setDetail(null);
    await submit({type:'read',id});
  }
  async function saveShipment(event:FormEvent<HTMLFormElement>,id:number,volumeId?:number) {
    event.preventDefault();
    const form=event.currentTarget;
    const fields=Object.fromEntries(new FormData(form));
    const saved=await submit({type:'shipment',id,volumeId,...fields});
    if(saved&&volumeId===undefined)form.reset();
  }

  return <section className="shop-wrap shop-page demo-dashboard">
    <div className="demo-heading">
      <div><p className="shop-eyebrow">Painel privado · Simulação</p><h1>Pedidos de teste</h1>
      <p>Acompanhe a compra, o pagamento simulado e a expedição de cada volume.</p></div>
      {active&&<button className="shop-btn shop-btn-outline" disabled={busy} onClick={()=>void submit({type:'logout'})}>Sair do painel</button>}
    </div>
    <p className="shop-message" role="status">{message}</p>
    {!active ? configured ? <form className="demo-login shop-checkout-card" onSubmit={login}>
      <label className="shop-field">Senha do painel<input name="password" type="password" autoComplete="current-password" required maxLength={128}/></label>
      <button className="shop-btn" disabled={busy}>Entrar</button>
    </form> : <p>Configure a senha do painel na prévia local para entrar.</p> : <>
      <p className="demo-notice" role="status">{unread>0?`${unread} ${unread===1?'novo pedido de teste':'novos pedidos de teste'}`:'Todos os pedidos de teste foram lidos.'}</p>
      <div className="demo-grid">
        <aside className="demo-list" aria-label="Pedidos recentes">
          {!ready ? <p>Carregando pedidos…</p> : !orders.length ? <p>Faça uma compra simulada na loja para ver o primeiro pedido aqui.</p> :
            orders.map(order=><button key={order.id} disabled={busy} aria-pressed={selected.current===order.id} onClick={()=>void open(order.id)}>
              <strong>#{order.id} · {money(order.receipt.total)}</strong><small>{date(order.created)} · {paymentLabels[order.payment]}</small>
              {!order.seen&&<span>Novo</span>}
            </button>)}
        </aside>
        {detail ? <article className="demo-detail">
          <div className="demo-order-head"><div><h2>Pedido #{detail.id}</h2><p>{detail.reference} · {date(detail.created)}</p></div>
            <span className="demo-badge">Pagamento simulado · {paymentLabels[detail.payment]}</span></div>
          <p>{detail.destination}</p>
          <ul className="demo-items">{detail.items.map(item=><li key={item.sku}><div><strong>{item.name}</strong>
            <small>{item.variant} · {item.sku}</small>
            <small>{item.packages} {item.packages===1?'embalagem':'embalagens'} · {item.packages*item.units} {item.packages*item.units===1?'peça':'peças'}</small></div>
            <strong>{money(item.packages*item.price)}</strong></li>)}</ul>
          <dl className="shop-totals"><div><dt>Produtos</dt><dd>{money(detail.receipt.subtotal)}</dd></div>
            <div><dt>Frete de teste</dt><dd>{money(detail.receipt.shipping)}</dd></div>
            <div><dt>Total de teste</dt><dd>{money(detail.receipt.total)}</dd></div></dl>
          <section className="demo-section"><h3>Pagamento</h3>
            {paymentActions[detail.payment].length>0&&<div className="demo-actions">
              {paymentActions[detail.payment].map(payment=><button className="shop-btn shop-btn-outline" key={payment} disabled={busy}
                onClick={()=>void submit({type:'payment',id:detail.id,payment})}>
                {payment==='paid'?'Simular aprovação':payment==='refused'?'Simular recusa':payment==='refunded'?'Simular reembolso':payment==='cancelled'?'Simular cancelamento':'Voltar para pendente'}
              </button>)}
            </div>}
          </section>
          <section className="demo-section"><h3>Fornecedor e envio</h3>
            <p>{detail.shipments.length===0 ? detail.payment==='paid'?'Pronto para registrar a compra no fornecedor.':'Aguardando aprovação do pagamento simulado.'
              : `${detail.shipments.length} ${detail.shipments.length===1?'volume registrado':'volumes registrados'} · ${detail.shipments.filter(volume=>volume.tracking).length} com rastreio`}</p>
            {[...detail.shipments,undefined].filter(volume=>volume||detail.payment==='paid').map((volume,index)=>
              <form className="demo-volume" key={volume?.id??'new'} onSubmit={event=>void saveShipment(event,detail.id,volume?.id)}>
                <h4>{volume?`Volume ${index+1}`:'Registrar volume'}</h4>
                <fieldset disabled={busy||detail.payment!=='paid'}>
                  <label className="shop-field">Pedido do fornecedor<input name="supplierOrder" required maxLength={80} defaultValue={volume?.supplierOrder}/></label>
                  <label className="shop-field">Transportadora<input name="carrier" maxLength={80} defaultValue={volume?.carrier}/></label>
                  <label className="shop-field">Rastreio de teste<input name="tracking" maxLength={80} defaultValue={volume?.tracking}/></label>
                  <button className="shop-btn shop-btn-outline">{volume?'Atualizar volume':'Registrar compra do fornecedor'}</button>
                </fieldset>
              </form>)}
          </section>
          <section className="demo-section"><h3>Histórico</h3>
            <ol className="demo-history">{detail.events.map((event,index)=><li key={event.at+index}><time dateTime={event.at}>{date(event.at)}</time> {event.message}</li>)}</ol>
          </section>
        </article> : <div className="demo-detail"><p>{busy?'Carregando pedido…':'Selecione um pedido para ver os itens, o pagamento e o envio.'}</p></div>}
      </div>
    </>}
  </section>;
}
