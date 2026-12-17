
'use client';

import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {ArrowRight,Check,Copy} from '@phosphor-icons/react';
import {money,variantBySku} from '@/lib/shop/catalog';
import {deliveryScenarios,demoPostalCodes,type Destination,type Quote,type Receipt} from '@/lib/shop/checkout';
import {shippingCepStorage,validCep} from '@/lib/shop/shipping';
import {bagLines,hasBagIssues,useShop} from './ShopState';

function OrderTotals({quote}:{quote:Quote}) {
  return <dl className="shop-totals">
    <div><dt>Produtos</dt><dd>{money(quote.subtotal)}</dd></div>
    <div><dt>Frete demonstrativo</dt><dd>{money(quote.shipping)}</dd></div>
    <div><dt>Total demonstrativo</dt><dd>{money(quote.total)}</dd></div>
  </dl>;
}

function CheckoutSteps({current}:{current:number}) {
  return <ol className="shop-steps" aria-label="Etapas da compra">{['Entrega','Revisão','Confirmação'].map((label,index)=>
    <li key={label} aria-current={current===index?'step':undefined}>{index+1}. {label}</li>)}</ol>;
}

function OrderLines({lines,showPrices=false}:{lines:Quote['lines'];showPrices?:boolean}) {
  return <ul className="shop-review-lines">{lines.map(line=>{
    const entry = variantBySku.get(line.sku);
    const pieces = line.quantity*(entry?.variant.units??1);
    return <li key={line.sku}><div>{entry?entry.product.name+' · '+entry.variant.label:line.sku}
      <small>{line.quantity} {line.quantity===1?'embalagem':'embalagens'} · {pieces} {pieces===1?'peça':'peças'}</small>
    </div>{showPrices&&entry&&<strong>{money(entry.variant.price*line.quantity)}</strong>}</li>;
  })}</ul>;
}

const attemptStorage='arvore-demo-checkout-attempt';

export function Checkout() {
  const [destination,setDestination] = useState<Destination>('sp');
  const [review,setReview] = useState<{quote:Quote;fingerprint:string}|null>(null);
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const attempt = useRef<{id:string;fingerprint:string}|undefined>(undefined);
  const pending = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const {data,ready,update} = useShop();
  const router = useRouter();
  const counts=new Map<string,number>();
  for(const {sku,quantity} of bagLines(data))counts.set(sku,(counts.get(sku)??0)+quantity);
  const lines=Array.from(counts,([sku,quantity])=>({sku,quantity}));
  const needsReview = hasBagIssues(data);
  const reviewing = Boolean(review);
  const noDelivery = deliveryScenarios[destination].price===null;

  useEffect(()=>{
    try {
      const cep = validCep(sessionStorage.getItem(shippingCepStorage));
      const scenario = demoPostalCodes[cep as keyof typeof demoPostalCodes];
      if (scenario) setDestination(scenario);
    } catch {}
  },[]);

  useEffect(()=>{
    if(!ready)return;
    heading.current?.focus({preventScroll:true});
    heading.current?.scrollIntoView({block:'start',behavior:'instant'});
  },[ready,reviewing]);

  async function submit(action:'quote'|'confirm') {
    if(pending.current||needsReview) return;
    pending.current = true;
    setBusy(true);
    setMessage('');
    try {
      if(action==='confirm'&&review&&attempt.current?.fingerprint!==review.fingerprint){
        let saved;
        try {saved=JSON.parse(sessionStorage.getItem(attemptStorage)??'null');} catch {}
        attempt.current={fingerprint:review.fingerprint,id:saved?.fingerprint===review.fingerprint&&typeof saved.id==='string'?saved.id:crypto.randomUUID()};
        try {sessionStorage.setItem(attemptStorage,JSON.stringify(attempt.current));} catch {}
      }
      const response = await fetch('/api/demo-checkout',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action,lines,destination,attempt:attempt.current?.id,fingerprint:review?.fingerprint}),
      });
      const result = await response.json();
      if (result.receipt) {
        const receipt:Receipt = result.receipt;
        const submitted = JSON.stringify(data.items) + JSON.stringify(data.groups);
        if (!update(current=>JSON.stringify(current.items)+JSON.stringify(current.groups)===submitted
          ? {...current,receipt,items:[],groups:[]} : {...current,receipt})) {
          setMessage('Não foi possível salvar a confirmação neste navegador. Você pode tentar novamente.');
          return;
        }
        try {sessionStorage.removeItem(attemptStorage);} catch {}
        router.replace('/order-confirmation');
        return;
      }
      if (result.quote) setReview({quote:result.quote,fingerprint:result.fingerprint});
      if (result.error) setMessage(result.error);
    } catch { setMessage('A simulação falhou. Confira sua conexão e tente novamente.'); }
    finally { setBusy(false);pending.current=false; }
  }

  return <section className="shop-wrap shop-page shop-checkout">
    <div className="shop-page-heading"><p className="shop-eyebrow">Pedido demonstrativo</p><h1 ref={heading} tabIndex={-1}>{review?'Revise seu pedido':'Entrega'}</h1>
    <p>Use um destino de teste para simular a compra. Nenhum pagamento será cobrado.</p></div>
    {!ready ? <p role="status">Carregando a sacola…</p> : needsReview ?
      <div className="shop-empty"><h2>Revise os itens indisponíveis</h2><Link className="shop-btn" href="/cart">Voltar à sacola</Link></div> : !lines.length ?
      <div className="shop-empty"><h2>Sua sacola está vazia</h2><Link className="shop-btn" href="/collections">Explorar a coleção</Link></div>
      : <div className="shop-checkout-card">
        <CheckoutSteps current={review?1:0}/>
        {review ? <>
          <div className="shop-review-heading"><h2>Itens do pedido</h2><button className="shop-quiet" disabled={busy} onClick={()=>{setReview(null);setMessage('')}}>Editar entrega</button></div>
          <OrderLines lines={review.quote.lines} showPrices/>
          <p>{deliveryScenarios[review.quote.destination].label} · {deliveryScenarios[review.quote.destination].days}</p>
          <OrderTotals quote={review.quote}/>
          <button className="shop-btn" disabled={busy} onClick={()=>submit('confirm')}>Confirmar pedido de teste <Check size={18}/></button>
        </> : <form onSubmit={event=>{event.preventDefault();submit('quote')}}>
          <fieldset className="shop-destinations"><legend>Escolha um destino fictício</legend>
            {Object.entries(deliveryScenarios).map(([id,scenario])=><label key={id}>
              <input type="radio" name="destination" checked={destination===id} disabled={busy} onChange={()=>{setDestination(id as Destination);setMessage('')}}/>
              <span><strong>{scenario.label}</strong><small>{scenario.price===null?'Sem opção de frete':scenario.days+' · '+money(scenario.price)}</small></span>
            </label>)}
          </fieldset>
          {noDelivery&&<p className="shop-delivery-error" role="status">Entrega indisponível para este destino de teste. Escolha outra opção para avançar.</p>}
          <button className="shop-btn" disabled={busy||noDelivery}>Revisar pedido <ArrowRight size={18}/></button>
        </form>}
        <p className="shop-message" role="status">{busy?'Calculando…':message}</p>
        <Link href="/cart" className="shop-text-link">Voltar à sacola</Link>
      </div>}
  </section>;
}

export function Confirmation() {
  const {data,ready} = useShop();
  const receipt = data.receipt;
  const heading = useRef<HTMLHeadingElement>(null);
  const [copyStatus,setCopyStatus]=useState('');
  useEffect(()=>{
    if(!ready)return;
    heading.current?.focus({preventScroll:true});
    heading.current?.scrollIntoView({block:'start',behavior:'instant'});
  },[ready]);
  async function copyReference(reference:string){
    try {await navigator.clipboard.writeText(reference);setCopyStatus('Referência copiada.');}
    catch {setCopyStatus('Selecione o número acima para copiar.');}
  }
  return <section className="shop-wrap shop-page shop-checkout">
    <div className="shop-page-heading"><p className="shop-eyebrow">Pedido demonstrativo</p><h1 ref={heading} tabIndex={-1}>{receipt?'Simulação concluída':'Confirmação'}</h1></div>
    {!ready ? <p role="status">Carregando…</p> : receipt ?
      <div className="shop-checkout-card">
        <CheckoutSteps current={2}/>
        <div className="shop-reference"><Check size={23}/> <strong>{receipt.reference}</strong>
          <button className="shop-btn shop-btn-outline" onClick={()=>void copyReference(receipt.reference)}><Copy size={16}/> Copiar referência</button></div>
        <p role="status" className="shop-message">{copyStatus}</p>
        <p className="shop-confirmation-status">Pedido de teste registrado</p>
        <h2>Itens do pedido</h2>
        <OrderLines lines={receipt.lines}/>
        <OrderTotals quote={receipt}/>
        <Link href="/collections" className="shop-btn">Voltar à coleção <ArrowRight size={18}/></Link>
      </div> : <div className="shop-empty"><h2>Nenhuma simulação concluída</h2><Link href="/cart" className="shop-btn">Abrir sacola</Link></div>}
  </section>;
}

