'use client';

import {useEffect,useEffectEvent,useRef,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {ArrowRight,Copy} from '@phosphor-icons/react';
import {coverPhoto,money,subtotal,variantBySku} from '@/lib/shop/catalog';
import {campaignOrderLimit} from '@/lib/shop/campaign';
import {hasFreeExpressKit,holidayGroup,holidayOffers} from '@/lib/shop/promotions';
import {dateLabel,states,uuidPattern,type Buyer,type DeliveryMethod,type Line,type Payment,type Review} from '@/lib/shop/commercial';
import {deliveryMethods,deliveryPhase,kitHasFreeExpress} from '@/lib/shop/delivery-window';
import {formatCep,validCep} from '@/lib/shop/shipping';
import {checkDeliveryAddress,type AddressIssue} from '@/lib/shop/delivery-address';
import {readyTreeImage} from '@/lib/shop/ready-trees';
import {bagLines,hasBagIssues,useShop} from './ShopState';
import {trackPixel} from './Pixel';
import {canUseExpress,CommerceRequestError,DeliveryEstimate,OrderLimitNotice,commerceRequest,rememberCep,rememberedCep,submitForm} from './CommerceClient';

type Result={payment?:Payment;review?:Review;changed?:boolean;message?:string};
const labels={creating:'Preparando seu Pix',pending:'Aguardando pagamento',expired:'Pix vencido',cancelled:'Pix cancelado',paid:'Pagamento confirmado',review:'Pagamento em análise'};
export type CheckoutSelection={key:string;name:string;lines:Line[];total:number;href:string;kit?:string;pair?:string};

export function CommercialCheckout({preview,accepting,emailEnabled,selection,eligibleHolidayKits}:{
  preview:boolean;accepting:boolean;emailEnabled:boolean;selection?:CheckoutSelection;eligibleHolidayKits:string[];
}) {
  const {data,ready,update}=useShop();
  const [access,setAccess]=useState('');
  const [cep,setCep]=useState('');
  const [review,setReview]=useState<Review|null>(null);
  const [addonSku,setAddonSku]=useState<string>();
  const [deliveryMethod,setDeliveryMethod]=useState<DeliveryMethod>();
  const [payment,setPayment]=useState<Payment|null>(null);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [restoring,setRestoring]=useState(true);
  const [restoreFailed,setRestoreFailed]=useState(false);
  const [restoreAttempt,setRestoreAttempt]=useState(0);
  const [gatewayExpired,setGatewayExpired]=useState(false);
  const [copyNotice,setCopyNotice]=useState('');
  const [trackingCopy,setTrackingCopy]=useState({message:'',link:''});
  const [addressIssue,setAddressIssue]=useState<AddressIssue|null>(null);
  const lock=useRef(false);
  const focus=useRef<HTMLHeadingElement>(null);
  const cepField=useRef<HTMLInputElement>(null);
  const ufField=useRef<HTMLSelectElement>(null);
  const pixField=useRef<HTMLInputElement>(null);
  const cepLookup=useRef<AbortController>(null);
  const bagAtReview=useRef('');
  const hasCleared=useRef(false);
  const sessionSuffix=selection?':'+selection.key:'';
  const storage='arvore-commercial-access'+sessionSuffix;
  const snapshotStorage='arvore-commercial-cart'+sessionSuffix;
  const bag=bagLines(data);
  const lines=selection?.lines??bag.map(({sku,quantity})=>({sku,quantity}));
  const badBag=!selection&&hasBagIssues(data);
  const orderName=selection?.name??'Produtos da sacola';
  const promoKits=data.groups.flatMap(group=>{
    const kit=holidayGroup(group.id,group.creation);
    return kit&&eligibleHolidayKits.includes(kit)?[kit]:[];
  });
  const discount=holidayOffers(lines,promoKits).reduce((sum,item)=>sum+item.cents,0);
  const orderTotal=selection?.total??(subtotal(bag)-discount);
  const freeExpress=selection?.pair?deliveryPhase()==='express':selection?Boolean(selection.kit)&&kitHasFreeExpress(orderTotal):hasFreeExpressKit(lines,promoKits);
  const excess=Math.max(0,orderTotal-campaignOrderLimit);
  const addon=review?.addon?variantBySku.get(review.addon.sku):undefined;
  const addonPhoto=addon?coverPhoto(addon.variant):undefined;
  const reviewPackages=review?.items.reduce((qty,item)=>qty+item.quantity,0)??0;
  const returnHref=selection?.href??'/cart';
  const returnLabel=selection?(selection.kit?'kit':'produto'):'sacola';
  const confirmed=payment?.state==='paid';
  const needsDelivery=confirmed&&payment.needsDelivery===true;
  const needsAddress=review?.campaign===true;
  const step=review||!payment?0:confirmed?2:1;
  const trackingPath=confirmed&&payment.code?'/ajuda/rastrear-pedido#'+payment.code:'';
  const choosing=!payment&&!review&&!accepting&&!restoreFailed;
  const loadReview=useEffectEvent(()=>void send('review',{generation:1}));

  useEffect(()=>{
    if(ready&&!restoring&&!restoreFailed&&access&&accepting&&!review&&!payment&&lines.length&&!badBag&&!excess)loadReview();
  },[ready,restoring,restoreFailed,access,accepting,review,payment,lines.length,badBag,excess]);

  useEffect(()=>{
    let active=true;
    setRestoring(true);setRestoreFailed(false);
    setCep(rememberedCep());
    let key='';
    try {
      key=sessionStorage.getItem(storage)??'';
      if(key) bagAtReview.current=sessionStorage.getItem(snapshotStorage)??'';
    } catch {}
    if(!uuidPattern.test(key)) {
      setAccess(crypto.randomUUID());setRestoring(false);
      return;
    }
    setAccess(key);
    commerceRequest<Result>({action:'status',access:key}).then(result=>{
      if(active) setPayment(result.payment??null);
    }).catch(error=>{
      if(!active) return;
      if(error instanceof CommerceRequestError&&error.status===404) {
        try {sessionStorage.removeItem(storage);sessionStorage.removeItem(snapshotStorage)} catch {}
        setAccess(crypto.randomUUID());
      } else {
        setRestoreFailed(true);
      }
    }).finally(()=>{if(active)setRestoring(false)});
    return ()=>{active=false};
  },[storage,snapshotStorage,restoreAttempt]);

  useEffect(()=>{
    if(!ready||restoring||restoreFailed) return;
    focus.current?.focus({preventScroll:true});
    focus.current?.scrollIntoView({block:'start',behavior:'instant'});
  },[ready,restoring,restoreFailed,step,needsDelivery]);

  useEffect(()=>{
    if(!addressIssue) return;
    (addressIssue.field==='cep'?cepField.current:ufField.current)?.focus();
  },[addressIssue]);

  useEffect(()=>{
    if(!payment||!['pending','creating'].includes(payment.state)||!access) return;
    let active=true;
    let checking=false;
    const sync=async()=>{
      if(checking||lock.current) return;
      checking=true;
      try {
        const result=await commerceRequest<Result>({action:'status',access});
        if(active&&result.payment) setPayment(old=>old?.state==='paid'||(old?.generation??0)>result.payment!.generation?old:result.payment!);
      } catch {} finally {checking=false}
    };
    const onReturn=()=>{if(document.visibilityState==='visible') void sync()};
    const timer=setInterval(()=>{if(document.visibilityState==='visible')void sync()},8500);
    const expiration=payment.expires?setTimeout(()=>{setGatewayExpired(true);void sync()},Math.max(0,Date.parse(payment.expires)-Date.now())):null;
    document.addEventListener('visibilitychange',onReturn);
    window.addEventListener('pageshow',onReturn);
    return ()=>{
      active=false;clearInterval(timer);if(expiration)clearTimeout(expiration);
      document.removeEventListener('visibilitychange',onReturn);
      window.removeEventListener('pageshow',onReturn);
    };
  },[access,payment?.state,payment?.expires]);

  useEffect(()=>{if(review?.generation===1)trackPixel('InitiateCheckout',selection?.key??'sacola',orderTotal,true)},[review?.generation]);
  useEffect(()=>{if(payment?.state==='paid')trackPixel('Purchase',payment.reference,payment.total,true)},[payment?.state]);

  useEffect(()=>{
    if(selection||payment?.state!=='paid'||!ready||hasCleared.current||!bagAtReview.current) return;
    hasCleared.current=true;
    update(current=>JSON.stringify([current.items,current.groups])===bagAtReview.current?{...current,items:[],groups:[]}:current);
  },[selection,payment?.state,ready,update]);

  async function send(action:string, updates:Record<string,unknown>={}) {
    if(lock.current||!access) return;
    lock.current=true;setBusy(true);setMessage('');
    try {
      const result=await commerceRequest<Result>(action==='delivery'?{action,access,...updates}:
        {action,flow:'delivery-before-pix',access,lines,kit:selection?.kit,pair:selection?.pair,promoKits,addon:addonSku,deliveryMethod,...updates});
      if(result.review) {
        setReview(result.review);
        setDeliveryMethod(result.review.delivery.method);
        setAddonSku(result.review.items.find(item=>item.addon)?.sku);
        if(!selection&&result.review.generation===1)bagAtReview.current=JSON.stringify([data.items,data.groups]);
        if(result.changed) setMessage('O preço ou o prazo mudou. Confira os dados antes de gerar o Pix.');
      }
      if(result.payment) {
        if(result.payment.generation!==payment?.generation) {setGatewayExpired(false);setCopyNotice('')}
        setReview(null);setPayment(result.payment);
        if(result.message) setMessage(result.message);
        else if(action==='status'&&result.payment.state==='pending'&&!gatewayExpired)
          setMessage(preview?'O pagamento de teste ainda está pendente.':'O pagamento ainda não foi confirmado. Você pode voltar aqui depois de pagar no banco.');
      }
    } catch(error) {
      if(error instanceof CommerceRequestError&&error.field) {
        setAddressIssue({field:error.field,message:error.message});
      } else setMessage((error as Error).message||'Tente novamente.');
    }
    finally {lock.current=false;setBusy(false)}
  }

  function changeCep(value:string) {
    const digits=value.replace(/\D/g,'').slice(0,8);
    setCep(digits);setAddressIssue(null);
    cepLookup.current?.abort();
    const form=cepField.current?.form;
    if(digits.length!==8||!form)return;
    const lookup=cepLookup.current=new AbortController();
    // Optional convenience: when the lookup fails the buyer simply types the address.
    fetch('https://viacep.com.br/ws/'+digits+'/json/',{signal:AbortSignal.any([lookup.signal,AbortSignal.timeout(4000)])})
      .then(response=>response.json()).then((found:{erro?:unknown;uf?:string;localidade?:string;bairro?:string;logradouro?:string})=>{
        if(found.erro||lookup.signal.aborted)return;
        for(const [name,text] of [['uf',found.uf],['city',found.localidade],['district',found.bairro],['street',found.logradouro]] as const) {
          const input=form.elements.namedItem(name);
          if(text&&(input instanceof HTMLInputElement||input instanceof HTMLSelectElement))input.value=text;
        }
      }).catch(()=>{});
  }

  function saveAddress(event:FormEvent<HTMLFormElement>) {
    if(!needsDelivery) return;
    const form=submitForm(event);
    const next={...form,cep:validCep(cep)??cep} as Buyer;
    const issue=checkDeliveryAddress(cep,form.uf);
    setAddressIssue(issue);
    setMessage('');
    if(issue) return;
    rememberCep(next.cep);
    void send('delivery',{buyer:next});
  }

  function startPayment(event:FormEvent<HTMLFormElement>) {
    const form=submitForm(event);
    if(!review) return;
    let buyer:Buyer|undefined;
    if(needsAddress) {
      buyer={...form,cep:validCep(cep)??cep} as Buyer;
      const issue=checkDeliveryAddress(cep,form.uf);
      setAddressIssue(issue);setMessage('');
      if(issue)return;
      rememberCep(buyer.cep);
    }
    try {
      sessionStorage.setItem(storage,access);
      if(bagAtReview.current) sessionStorage.setItem(snapshotStorage,bagAtReview.current);
    } catch {setMessage('Permita o armazenamento de sessão para acompanhar o Pix.');return}
    trackPixel('AddPaymentInfo',selection?.key??'sacola',review.total);
    void send('pay',{token:review.token,generation:review.generation,buyer});
  }

  function nextOrder() {
    try {sessionStorage.removeItem(storage);sessionStorage.removeItem(snapshotStorage)} catch {}
    bagAtReview.current='';
    setAccess(crypto.randomUUID());setPayment(null);setReview(null);setMessage('');setAddonSku(undefined);
    setDeliveryMethod(undefined);
    setTrackingCopy({message:'',link:''});
    hasCleared.current=false;
  }

  async function copyPix() {
    if(!payment?.pix) return;
    try {
      await navigator.clipboard.writeText(payment.pix);
      setCopyNotice(preview?'Código de teste copiado.':'Código copiado. Cole no Pix copia e cola do seu banco.');
    } catch {
      pixField.current?.focus();
      pixField.current?.select();
      setCopyNotice('Código selecionado. Use a opção Copiar do seu aparelho.');
    }
  }

  async function copyTracking() {
    const link=new URL(trackingPath,window.location.origin).href;
    try {
      await navigator.clipboard.writeText(link);
      setTrackingCopy({message:'Link de acompanhamento copiado.',link:''});
    } catch {
      setTrackingCopy({message:'Selecione o link abaixo para copiar.',link});
    }
  }

  const addressFields=<>
    <fieldset className="commerce-address-group">
      <legend>Contato</legend>
      <div className="commerce-fields commerce-contact-fields">
        <label className="shop-field">Nome completo<input name="name" autoComplete="name" maxLength={120} required/></label>
        <label className="shop-field">{emailEnabled?'E-mail para confirmação e rastreio':'E-mail de contato'}<input name="email" type="email" autoComplete="email" maxLength={254} required/></label>
      </div>
    </fieldset>
    <fieldset className="commerce-address-group">
      <legend>Endereço de entrega</legend>
      <div className="commerce-fields commerce-fields-cep">
        <div>
          <label className="shop-field">CEP<input ref={cepField} name="cep" value={formatCep(cep)}
            onChange={event=>{changeCep(event.target.value)}}
            inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" aria-invalid={addressIssue?.field==='cep'||undefined}
            aria-describedby={addressIssue?.field==='cep'?'checkout-cep-error':undefined} required/></label>
          {addressIssue?.field==='cep'&&<p id="checkout-cep-error" role="alert" className="commerce-error commerce-field-error">{addressIssue.message}</p>}
        </div>
        <div>
        <label className="shop-field">Estado<select ref={ufField} name="uf" defaultValue=""
          autoComplete="address-level1" aria-label="Estado" aria-invalid={addressIssue?.field==='uf'||undefined}
          aria-describedby={addressIssue?.field==='uf'?'checkout-uf-error':undefined}
          onChange={()=>setAddressIssue(null)} required>
          <option value="">Selecione</option>{states.map(uf=><option key={uf}>{uf}</option>)}
        </select></label>
        {addressIssue?.field==='uf'&&<p id="checkout-uf-error" role="alert" className="commerce-error commerce-field-error">{addressIssue.message}</p>}
        </div>
      </div>
      <div className="commerce-fields commerce-fields-street">
        <label className="shop-field">Rua<input name="street" autoComplete="address-line1" maxLength={160} required/></label>
        <label className="shop-field">Número<input name="number" maxLength={25} inputMode="text" required/></label>
      </div>
      <div className="commerce-fields commerce-fields-address">
        <label className="shop-field">Bairro<input name="district" autoComplete="address-level3" maxLength={100} required/></label>
        <label className="shop-field">Cidade<input name="city" autoComplete="address-level2" maxLength={100} required/></label>
      </div>
      <label className="shop-field"><span>Complemento <span className="commerce-optional">(opcional)</span></span><input name="complement" autoComplete="address-line2" maxLength={100}/></label>
    </fieldset>
  </>;

  return <section className="shop-wrap shop-page shop-checkout">
    <div className="shop-page-heading">
      <h1 ref={focus} tabIndex={-1}>{restoreFailed?'Recupere seu pedido':choosing?'Sua seleção':step===0?'Para onde enviamos?':step===1?'Pague com Pix':needsDelivery?'Dados de envio':'Seu pedido está confirmado'}</h1>
    </div>
    {!ready||restoring?<p role="status">Carregando seu pedido…</p>:restoreFailed?
      <div className="shop-checkout-card commerce-checkout">
        <p role="alert">Não foi possível consultar seu pedido agora. Tente recuperar a compra para continuar com o mesmo Pix.</p>
        <button className="shop-btn" onClick={()=>setRestoreAttempt(attempt=>attempt+1)}>Recuperar pedido</button>
      </div>:choosing?<div className="shop-checkout-card commerce-checkout">
        {selection&&<div className="commerce-kit-summary"><strong>{selection.name}</strong><span>{money(selection.total)} · frete grátis</span></div>}
        <Link className="shop-btn" href={returnHref}>{selection?'Ver o '+returnLabel:'Ver minha sacola'} <ArrowRight size={18}/></Link>
      </div>:
      <div className="shop-checkout-card commerce-checkout">
        <ol className="shop-steps" aria-label="Etapas da compra">{['Entrega','Pix','Confirmação'].map((label,index)=><li key={label} aria-current={step===index?'step':undefined}>{label}</li>)}</ol>
        {!review&&!payment&&(excess>0?<div className="commerce-limit-actions">
          <OrderLimitNotice total={orderTotal}/>
          <Link className="shop-btn" href={returnHref}>{selection?'Voltar ao '+returnLabel:'Voltar à sacola'}</Link>
        </div>:!lines.length||badBag?<div className="shop-empty"><h2>{badBag?'Revise sua montagem':'Sua sacola está vazia'}</h2><Link className="shop-btn" href={badBag?'/cart':'/collections'}>{badBag?'Voltar à sacola':'Explorar a coleção'}</Link></div>:
          <>
            <div className="commerce-order-strip">
              <div><strong>{orderName}</strong><small>{freeExpress?'Frete expresso grátis':canUseExpress(orderTotal)?'Frete grátis ou expresso':'Frete grátis'} · pagamento por Pix</small></div>
              <strong className="commerce-order-price">{money(orderTotal)}</strong>
            </div>
            {message&&!busy?<button className="shop-btn" onClick={()=>void send('review',{generation:1})}>Tentar revisar pedido</button>:<p role="status">Calculando o total do pedido…</p>}
          </>)}
        {needsDelivery&&payment&&!review&&<>
            <h2>Pix confirmado</h2>
            <p>Pedido {payment.reference} · <strong>{money(payment.total)}</strong>. Informe o endereço para receber seu pedido.</p>
            <DeliveryEstimate delivery={payment.delivery} paid/>
            <form className="commerce-address" onSubmit={saveAddress}>
              {addressFields}
              <button className="shop-btn commerce-pay-action" disabled={busy||!access}>Salvar endereço <ArrowRight size={18}/></button>
              <p className="commerce-form-support"><Link className="shop-text-link" href="/ajuda/privacidade">Como usamos seus dados</Link></p>
            </form>
          </>}
        {review&&<form className="commerce-address" onSubmit={startPayment}>
          <div className="commerce-order-strip">{selection?.kit&&<div className="commerce-order-photos">{[selection.kit,selection.pair].map((slug,index)=>slug&&<img key={index} src={readyTreeImage(slug,'card','decorated')} width={64} height={80} alt=""/>)}</div>}<div><strong>{orderName}</strong><small>{deliveryMethods[review.delivery.method].label} · pagamento por Pix</small></div>
            <strong className="commerce-order-price">{money(review.total)}</strong></div>
          {review.deliveryOptions.length>1&&<fieldset className="commerce-delivery-options" disabled={busy}>
            <legend>Como você quer receber?</legend>
            {review.deliveryOptions.map(option=><label key={option.method}>
              <input type="radio" name="delivery-method" checked={review.delivery.method===option.method}
                onChange={()=>void send('review',{generation:review.generation,deliveryMethod:option.method})}/>
              <span><strong>{deliveryMethods[option.method].label}</strong><small>Entrega até {dateLabel(option.by)}{option.christmas?' · Antes do Natal':''}</small></span>
              <strong>{option.shippingCents?money(option.shippingCents):'Grátis'}</strong>
            </label>)}
          </fieldset>}
          <DeliveryEstimate delivery={review.delivery}/>
          {needsAddress&&addressFields}
          <details className="commerce-review-items">
            <summary>Itens do pedido <span>· {reviewPackages} {reviewPackages===1?'embalagem':'embalagens'}</span></summary>
            <ul className="shop-review-lines">{review.items.map(item=>{
              const pieces=item.units*item.quantity;
              return <li key={item.sku}><div>{item.name} · {item.variant}<small>{item.addon?'Complemento · ':''}{item.quantity} {item.quantity===1?'embalagem':'embalagens'} · {pieces} {pieces===1?'peça':'peças'}</small></div><strong>{money(item.unitPrice*item.quantity)}</strong></li>;
            })}</ul>
          </details>
          {addon&&review.addon&&<section className="commerce-addon" aria-label="Complemento opcional">
            {addonPhoto&&<img src={addonPhoto.thumbnail} width={80} height={80} alt="" loading="lazy"/>}
            <div><small>Complete sua montagem</small><h2>{addon.product.name}</h2>
              <p>{review.addon.reason}</p><p>{addon.variant.label} · {addon.variant.units} {addon.variant.units===1?'unidade':'unidades'}</p>
              <strong>{money(addon.variant.price)}</strong></div>
            <button type="button" className="shop-btn shop-btn-outline" disabled={busy}
              onClick={()=>void send('review',{generation:review.generation,addon:addonSku?undefined:addon.variant.sku})}>
              {addonSku?'Retirar':'Adicionar'}
            </button>
          </section>}
          <dl className="shop-totals"><div><dt>Produtos</dt><dd>{money(review.subtotal)}</dd></div>
            {review.discount>0&&<div className="holiday-discount"><dt>Desconto extra nos kits</dt><dd>− {money(review.discount)}</dd></div>}
            <div><dt>{deliveryMethods[review.delivery.method].label}</dt><dd>{money(review.delivery.shippingCents)}</dd></div><div><dt>Total</dt><dd>{money(review.total)}</dd></div></dl>
          <div className="commerce-review-action">
            <button className="shop-btn commerce-pay-action" disabled={busy}>Ir para o Pix <span>{money(review.total)}</span><ArrowRight size={18}/></button>
          </div>
          <p className="commerce-form-support">Devolução sem custo em até 7 dias depois de receber. <Link href="/ajuda/trocas-e-devolucoes" target="_blank">Trocas e devoluções</Link> · <Link href="/ajuda/contato" target="_blank">Quem vende e contato</Link> · <Link href="/ajuda/privacidade" target="_blank">Privacidade</Link></p>
        </form>}
        {payment&&!review&&!needsDelivery&&<>
          <h2>{labels[payment.state]}</h2>
          <p>Pedido {payment.reference} · <strong>{money(payment.total)}</strong></p>
          <DeliveryEstimate delivery={payment.delivery} paid/>
          {payment.state==='pending'&&!gatewayExpired&&<>
            <p className="commerce-return-note">{payment.addressSaved?<><strong>Endereço salvo.</strong> Depois de pagar, volte a esta aba para ver a confirmação e o link de acompanhamento.</>:<><strong>Depois de pagar, volte a esta mesma aba.</strong> Assim que o Pix for confirmado, você pode informar o endereço de envio.</>}</p>
            <div className="commerce-pix-options">
              <div className="commerce-pix-instructions">
                {!preview&&<p>O Pix é processado pela TichuPay. No app do banco, confira se o valor é <strong>{money(payment.total)}</strong> antes de confirmar.</p>}
                {payment.expires&&<p>Pix válido até {new Date(payment.expires).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'})} (Brasília).</p>}
                {payment.pix&&<>
                  <p>{preview?'Use a simulação para testar a confirmação.':'Copie o Pix ou escaneie o QR Code no app do seu banco.'}</p>
                  <button className="shop-btn commerce-pay-action" onClick={()=>void copyPix()}><Copy size={18} aria-hidden="true"/> Copiar Pix</button>
                  <label className="shop-field commerce-pix-code">Pix copia e cola<input ref={pixField} readOnly value={payment.pix} onFocus={event=>event.currentTarget.select()}/></label>
                  {!payment.qr&&<p className="commerce-copy-notice">{preview?'QR de teste indisponível. Você pode copiar o código da simulação.':
                    'QR Code indisponível para esta cobrança. Pague com Pix copia e cola.'}</p>}
                  {copyNotice&&<p className="commerce-copy-notice" role="status">{copyNotice}</p>}
                </>}
                {!payment.pix&&!payment.qr&&<p>Estamos aguardando o código. Use o botão abaixo para consultar a cobrança ou <Link href="/ajuda/contato#ajuda-pedido">fale com o atendimento</Link>.</p>}
              </div>
              {payment.qr&&<figure className="commerce-pix-figure">
                {preview&&<figcaption className="commerce-test-qr-label">QR de teste · sem valor de pagamento</figcaption>}
                <img className="commerce-qr" src={payment.qr} width={224} height={224}
                  alt={preview?'QR Code com o texto da simulação':'QR Code para pagar com Pix'}/>
                {!preview&&<figcaption>Escaneie no app do banco</figcaption>}
              </figure>}
            </div>
          </>}
          {payment.state==='pending'&&gatewayExpired&&<>
            <p>O horário do Pix passou. Estamos confirmando o status da cobrança antes de liberar outro código.</p>
            <Link className="shop-text-link" href="/ajuda/contato#ajuda-pedido">Falar com o atendimento</Link>
          </>}
          {payment.state==='pending'&&<div className="commerce-pix-actions">
            <button className="shop-btn shop-btn-outline" disabled={busy}
              onClick={()=>void send('status')}>{gatewayExpired||(!payment.pix&&!payment.qr)?'Verificar situação do Pix':'Já paguei. Verificar pagamento'}</button>
            {preview&&!gatewayExpired&&<button className="shop-quiet" disabled={busy} onClick={()=>void send('test-pay')}>Simular pagamento aprovado</button>}
          </div>}
          {payment.state==='pending'&&!gatewayExpired&&<p className="commerce-pix-help">O status é atualizado automaticamente. Se precisar, <Link className="shop-text-link" href="/ajuda/contato#ajuda-pedido">fale com o atendimento</Link>.</p>}
          {payment.state==='creating'&&<>
            <p>{gatewayExpired?'O horário deste Pix terminou. Estamos confirmando se a cobrança chegou a ser criada.':
              'Seu pedido está salvo. O código Pix ainda não ficou disponível.'}</p>
            <button className="shop-btn" disabled={busy} onClick={()=>void send(gatewayExpired?'status':'resume')}>
              {gatewayExpired?'Verificar situação do Pix':'Tentar gerar o Pix novamente'}
            </button>
            <Link className="shop-text-link" href="/ajuda/contato#ajuda-pedido">Falar com o atendimento</Link>
          </>}
          {['expired','cancelled'].includes(payment.state)&&<>
            {accepting&&<button className="shop-btn" disabled={busy} onClick={()=>void send('review',{generation:payment.generation+1})}>Revisar e gerar outro Pix</button>}
            <button className="shop-quiet" disabled={busy} onClick={nextOrder}>Voltar à compra</button>
          </>}
          {payment.state==='paid'&&<>
            <p className="commerce-delivery-saved"><strong>Endereço salvo.</strong> Seu pedido está pronto para seguir para o envio.</p>
            {trackingPath&&<div className="commerce-pix-actions">
              <Link className="shop-btn" href={trackingPath}>Acompanhar pedido</Link>
              <button className="shop-btn shop-btn-outline" onClick={()=>void copyTracking()}>
                <Copy size={18} aria-hidden="true"/> Copiar link de acompanhamento
              </button>
            </div>}
            <p>Seu código de acompanhamento é <strong className="commerce-code">{payment.code}</strong>. {payment.emailTracking
              ?'No despacho, você recebe as informações do envio por e-mail.'
              :'Guarde o link para acompanhar o despacho e a entrega do pedido.'}</p>
            {trackingCopy.message&&<p className="commerce-copy-notice" role="status">{trackingCopy.message}</p>}
            {trackingCopy.link&&<label className="shop-field">Link de acompanhamento
              <input readOnly value={trackingCopy.link} onFocus={event=>event.currentTarget.select()}/>
            </label>}
            <button className="shop-quiet" onClick={nextOrder}>Iniciar outra compra</button>
          </>}
          {payment.state==='review'&&<p>Estamos conferindo a confirmação. Informe o número acima ao <Link href="/ajuda/contato">atendimento</Link> se precisar de ajuda.</p>}
        </>}
        <p role="status" className="shop-message commerce-error">{busy?'Aguarde…':message}</p>
        {step===0&&!excess&&<Link href={returnHref} className="shop-text-link">{selection?'Voltar ao '+returnLabel:'Voltar à sacola'}</Link>}
      </div>}
  </section>;
}
