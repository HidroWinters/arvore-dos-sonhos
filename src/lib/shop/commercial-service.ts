import 'server-only';
import {createHash,timingSafeEqual} from 'node:crypto';
import {money,variantBySku} from './catalog';
import {campaignLimitHeading,campaignLimitInstruction,campaignLimitLabel,campaignOrderLimit} from './campaign';
import {normalizeSaleLines} from './checkout';
import {validCep} from './shipping';
import {checkDeliveryAddress} from './delivery-address';
import {brazilDate,deliveryAfterAddress,deliveryFee,deliveryPhase,deliveryWindow,pixSeconds,salesCalendar,salesEnd} from './delivery-window';
import {rpc,rows,write} from './commercial-db';
import {requireCheckout,sign,siteOrigin,ShopError} from './commercial-http';
import {cleanQr,missingPixCanExpire,readTichuNotice,recoverTichuPix,tichuRequest,type TichuNotice,type TichuPayment} from './tichupay';
import {automaticOrderMail,chargeSeconds,hasDeliveryAddress,isState,manualTracking,referenceFor,reviewSeconds,saleMode,salesClosedMessage,uuidPattern,volumeStates,type Attempt,type Buyer,type Order,type OrderEvent,type OrderItem,type Payment,type Review,type Tracking,type Volume} from './commercial';
import {readyTrees,resolveReadyTree} from './ready-trees';
import {hasFreeExpressKit,holidayOffers,kitPair,orderPricing,suggestAddon} from './promotions';

const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
export const trackingCode=(accessHash:string)=>sign('tracking:'+accessHash).slice(0,24);
const attemptFor=async(orderId:string)=>(await rows<Attempt>('shop_payments',{eq:{order_id:orderId},order:'generation',desc:true,limit:1}))[0];

function orderLimitError(total:number,canAdjustShipping=false) {
  const instruction=campaignLimitInstruction(money(total-campaignOrderLimit),canAdjustShipping);
  return new ShopError(`${campaignLimitHeading}. ${campaignLimitLabel}. Total atual ${money(total)}. ${instruction}`,422);
}

export async function availableItems(input:unknown) {
  const lines=normalizeSaleLines(input);
  if('error' in lines) throw new ShopError(lines.error);
  const blocked=await rows<{sku:string}>('shop_paused',{in:{sku:lines.map(line=>line.sku)}});
  if(blocked.length) {
    const names=blocked.map(({sku})=>variantBySku.get(sku)?.product.name??sku).join(', ');
    throw new ShopError('Remova os itens temporariamente indisponíveis: '+names+'.',409);
  }
  return lines.map(({sku,quantity}):OrderItem=>{
    const {variant,product}=variantBySku.get(sku)!;
    return {sku,quantity,name:product.name,variant:variant.label,unitPrice:variant.price,units:variant.units};
  });
}

function field(input:Record<string,unknown>, key:string, label:string, max:number, optional=false) {
  const value=typeof input[key]==='string'?input[key].trim().replace(/\s+/g,' '):'';
  if((!optional&&!value)||value.length>max) throw new ShopError('Confira '+label+'.');
  return value;
}

function address(input:unknown):Buyer {
  if(!input||typeof input!=='object') throw new ShopError('Informe os dados de entrega.');
  const raw=input as Record<string,unknown>;
  const name=field(raw,'name','o nome',120);
  const email=field(raw,'email','o e-mail',254).toLowerCase();
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ShopError('Informe um e-mail válido.');
  const issue=checkDeliveryAddress(raw.cep,raw.uf);
  if(issue) throw new ShopError(issue.message,422,issue.field);
  const cep=validCep(raw.cep)!;
  if(!isState(raw.uf)) throw new ShopError('Selecione o estado de entrega.',422,'uf');
  return {name,email,cep,city:field(raw,'city','a cidade',100),uf:raw.uf,street:field(raw,'street','a rua',160),
    number:field(raw,'number','o número',25),complement:field(raw,'complement','o complemento',100,true),
    district:field(raw,'district','o bairro',100)};
}

function makeToken(fingerprint:string) {
  const until=String(Date.now()+reviewSeconds*1000);
  return until+'.'+sign('review:'+until+':'+fingerprint);
}

function acceptsToken(token:unknown, fingerprint:string) {
  if(typeof token!=='string'||!/^\d{13}\.[\w-]{43}$/.test(token)) return false;
  const [until,mac]=token.split('.');
  const now=Date.now();
  return Number(until)>=now&&Number(until)<=now+reviewSeconds*1000&&
    timingSafeEqual(Buffer.from(mac),Buffer.from(sign('review:'+until+':'+fingerprint)));
}

async function draft(input:Record<string,unknown>, generation:number, order?:Order) {
  const buyer=order?.buyer??{};
  const now=new Date();
  if(salesCalendar(now).closed) throw new ShopError(salesClosedMessage,409);
  const campaign=!order;
  let lines=input.lines;
  let kits:unknown[]=Array.isArray(input.promoKits)?input.promoKits:[];
  let pair:{kit:string;treeSku:string;cents:number}|undefined;
  if(order) {
    lines=order.items;
  } else if(input.kit!==undefined) {
    const kit=readyTrees.find(item=>item.slug===input.kit);
    const offer=kit?resolveReadyTree(kit):null;
    if(!offer) throw new ShopError('Este kit está indisponível.',404);
    lines=offer.lines;
    kits=[input.kit];
    if(input.pair!==undefined) {
      const second=readyTrees.find(item=>item.slug===input.pair);
      const deal=second&&kitPair(kit!,second);
      if(!deal) throw new ShopError('Esta oferta de dois kits não está disponível.',409);
      lines=deal.lines;
      kits=[];
      pair={kit:kit!.slug,treeSku:kit!.packages[0][0],cents:deal.discount};
    }
  }
  const base=await availableItems(lines);
  const items=order?.items??base;
  // Only express still reaches Christmas in this phase, at no cost, so standard is not offered.
  const onlyExpress=campaign&&deliveryPhase(+now)==='express';
  const freeExpress=campaign&&(onlyExpress||hasFreeExpressKit(base,kits,+now));
  let addon=order?undefined:suggestAddon(base);
  if(addon&&(await rows<{sku:string}>('shop_paused',{eq:{sku:addon.sku},limit:1})).length)addon=undefined;
  if(!order)for(const {kit,treeSku,cents} of pair?[pair]:holidayOffers(base,kits,+now)){
    const tree=items.find(item=>item.sku===treeSku)!;
    tree.promotion={kit:tree.promotion?.kit??kit,cents:(tree.promotion?.cents??0)+cents};
  }
  if(input.deliveryMethod!==undefined&&input.deliveryMethod!=='standard'&&input.deliveryMethod!=='express') {
    throw new ShopError('Escolha uma modalidade de entrega válida.',422);
  }
  const method=order?order.delivery.method??'standard':onlyExpress?'express':input.deliveryMethod??(freeExpress?'express':'standard');
  const delivery=deliveryWindow(now,method,order?order.delivery.shippingCents??0:deliveryFee(method,freeExpress));
  const baseTotal=orderPricing(items).total;
  if(campaign&&baseTotal>campaignOrderLimit)throw orderLimitError(baseTotal);
  if(addon&&campaign) {
    const totalWithAddon=baseTotal+delivery.shippingCents+variantBySku.get(addon.sku)!.variant.price;
    if(totalWithAddon>campaignOrderLimit) {
      if(input.addon===addon.sku)throw orderLimitError(totalWithAddon,delivery.shippingCents>0);
      addon=undefined;
    }
  }
  if(!order&&input.addon!==undefined) {
    if(!addon||input.addon!==addon.sku)throw new ShopError('O complemento não cabe no limite deste pedido. Retire o complemento ou escolha a entrega grátis.',409);
    const entry=variantBySku.get(addon.sku)!;
    items.push({sku:addon.sku,quantity:1,name:entry.product.name,variant:entry.variant.label,
      unitPrice:entry.variant.price,units:entry.variant.units,addon:true});
  }
  // Renewing an expired Pix retains the agreed shipping option and price.
  const {subtotal,discount,total:merchandiseTotal}=orderPricing(items);
  const total=merchandiseTotal+delivery.shippingCents;
  if(!Number.isSafeInteger(total)||total<100) throw new ShopError('O total precisa ser de pelo menos R$ 1,00.');
  if(campaign&&total>campaignOrderLimit)throw orderLimitError(total,delivery.shippingCents>0);
  const deliveryOptions=order?[delivery]:[deliveryWindow(now,'standard'),deliveryWindow(now,'express',deliveryFee('express',freeExpress))]
    .filter(option=>!(onlyExpress&&option.method==='standard')&&(!campaign||merchandiseTotal+option.shippingCents<=campaignOrderLimit));
  const fingerprint=hash(JSON.stringify({buyer,items,delivery,total,generation}));
  const review:Review={items,subtotal,discount,total,delivery,deliveryOptions,token:makeToken(fingerprint),generation,addon,campaign};
  return {buyer,fingerprint,review};
}

export async function acceptPayment(attempt:Attempt,order:Order, checked:TichuPayment, received?:{id:string;txid:string;amount:number}):Promise<string> {
  const amount=Math.round(checked.amount*100);
  const mismatch=checked.external_id!==attempt.external_id||amount!==order.total_cents||
    (received&&(checked.id!==received.id||checked.txid!==received.txid||amount!==Math.round(received.amount*100)));
  return rpc<string>('shop_observe',{
    p_external:attempt.external_id,p_gateway:checked.id,p_txid:checked.txid,p_state:mismatch?'review':checked.status,
    p_amount:amount,p_paid_at:checked.status==='paid'?checked.paid_at??null:null,
    p_pix:typeof checked.pix_copia_cola==='string'&&checked.pix_copia_cola.length<=2048?checked.pix_copia_cola:null,
    p_qr:cleanQr(checked.qr_code_base64),p_expires:checked.expires_at,
  });
}

const tichuKey=()=>process.env.TICHUPAY_API_KEY??'';
const pixRetryMessage='Não conseguimos preparar o Pix agora. Seu pedido foi salvo. Você pode tentar novamente aqui.';
const pixCheckMessage='Não conseguimos consultar o Pix agora. Seu pedido está salvo. Tente verificar o pagamento em instantes.';

async function expireMissing(attempt:Attempt) {
  await rpc<boolean>('shop_expire_missing_pix',{p_external:attempt.external_id});
}

async function checkGateway(order:Order,attempt:Attempt,create=false) {
  const outcome=await recoverTichuPix({
    key:tichuKey(),attempt,delivery:order.delivery,
    create:create?{amount:order.total_cents/100,description:'Pedido '+referenceFor(order.reference),
      webhook_url:siteOrigin()+'/api/webhooks/tichupay'}:undefined,
  });
  if('payment' in outcome) {
    await acceptPayment(attempt,order,outcome.payment).catch((error:unknown)=>{
      const cause=error instanceof Error?error.cause:undefined;
      const code=typeof cause==='object'&&cause!==null&&'code' in cause?cause.code:undefined;
      console.error('[Pix] Falha ao registrar retorno da TichuPay.',{
        code:typeof code==='string'&&/^[A-Z0-9]{5,8}$/.test(code)?code:undefined,
      });
      throw error;
    });
  } else if('confirmedMissing' in outcome) await expireMissing(attempt);
}

async function charge(order:Order,attempt:Attempt) {
  if(attempt.state!=='creating'||order.payment_state==='review') return;
  if(saleMode()==='preview') {
    const now=new Date();
    const remaining=pixSeconds(attempt.created_at,order.delivery.paymentBy,now);
    if(!remaining) {
      if(missingPixCanExpire(attempt,order.delivery,now)) await expireMissing(attempt);
      return;
    }
    await acceptPayment(attempt,order,{
      id:attempt.external_id,txid:hash(attempt.external_id),external_id:attempt.external_id,
      amount:order.total_cents/100,status:'pending',expires_at:new Date(+now+remaining*1000).toISOString(),
      pix_copia_cola:'SIMULACAO-'+referenceFor(order.reference),
    });
    return;
  }
  await checkGateway(order,attempt,true);
}

export async function reconcile(attempt:Attempt,order:Order,force=false) {
  if(order.payment_state==='review'||!['creating','pending'].includes(attempt.state)) return;
  if(saleMode()==='preview') {
    if(attempt.expires_at&&Date.parse(attempt.expires_at)<=Date.now()) {
      await acceptPayment(attempt,order,{id:attempt.gateway_id!,txid:attempt.txid!,external_id:attempt.external_id,
        amount:order.total_cents/100,expires_at:attempt.expires_at,status:'expired'});
    } else if(missingPixCanExpire(attempt,order.delivery,new Date())) await expireMissing(attempt);
    return;
  }
  if(!force&&attempt.checked_at&&Date.now()-Date.parse(attempt.checked_at)<10_000) return;
  await write('shop_payments',{checked_at:new Date().toISOString()},'update',{external_id:attempt.external_id});
  await checkGateway(order,attempt);
}

async function paymentView(order:Order,payment:Attempt):Promise<Payment> {
  const state=order.payment_state==='review'?'review':payment.state;
  const deadline=Math.min(order.delivery.paymentBy?Date.parse(order.delivery.paymentBy):salesEnd,salesEnd);
  const expires=payment.expires_at?Math.min(Date.parse(payment.expires_at),deadline):0;
  const withinOffer=!!payment.expires_at&&Date.parse(payment.expires_at)<=deadline;
  const waitingDeadline=state==='creating'?Math.min(Date.parse(payment.created_at)+chargeSeconds*1000,deadline):0;
  const showPix=state==='pending'&&withinOffer&&expires>Date.now();
  const pix=showPix?payment.pix??undefined:undefined;
  let qr=showPix?payment.qr??undefined:undefined;
  if(saleMode()==='preview'&&pix&&/^SIMULACAO-ADS-\d{6,}$/.test(pix)) {
    // Render from the saved code so pending local orders also get a QR image.
    qr=await import('qrcode').then(({toDataURL})=>toDataURL(pix,{width:224,margin:4})).catch(()=>undefined);
  }
  const needsDelivery=state==='paid'&&!hasDeliveryAddress(order.buyer);
  const delivery=needsDelivery&&order.paid_at?deliveryAfterAddress(order.delivery,order.paid_at,new Date()):order.delivery;
  return {reference:referenceFor(order.reference),state,total:order.total_cents,delivery,generation:payment.generation,
    addressSaved:hasDeliveryAddress(order.buyer),
    ...(waitingDeadline?{expires:new Date(waitingDeadline).toISOString()}:{}),
    ...(state==='pending'&&expires?{expires:new Date(expires).toISOString()}:{}),
    ...(showPix?{pix,qr}:{}),
    ...(state==='paid'?{needsDelivery,...(!needsDelivery?{code:trackingCode(order.access_hash),
      emailTracking:order.email_automatic!==false&&automaticOrderMail()}:{})}:{})};
}

async function fromAccess(value:unknown) {
  if(typeof value!=='string'||!uuidPattern.test(value)) throw new ShopError('Identificador de compra inválido.',400);
  const access=hash(value.toLowerCase());
  return {access, order:(await rows<Order>('shop_orders',{eq:{access_hash:access},limit:1}))[0]};
}

export async function checkout(input:Record<string,unknown>,allowPilot:boolean) {
  if(input.action==='review'||input.action==='pay') requireCheckout(allowPilot);
  const {access,order}=await fromAccess(input.access);
  const attempt=order?await attemptFor(order.id):undefined;
  if(input.action==='delivery') {
    if(!order||!attempt)throw new ShopError('Pedido não encontrado.',404);
    if(order.payment_state!=='paid'||attempt.state!=='paid'||!order.paid_at)throw new ShopError('Aguarde a confirmação do Pix para informar o endereço.',409);
    if(!hasDeliveryAddress(order.buyer)) {
      const buyer=address(input.buyer);
      const delivery=deliveryAfterAddress(order.delivery,order.paid_at,new Date());
      await write('shop_orders',{buyer,delivery},'update',{access_hash:access,payment_state:'paid',buyer:'{}'});
    }
    const [saved]=await rows<Order>('shop_orders',{eq:{access_hash:access},limit:1});
    if(saved?.payment_state!=='paid'||!hasDeliveryAddress(saved.buyer))throw new ShopError('Não foi possível salvar o endereço. Confira o pagamento e tente novamente.',409);
    if(saved.email_automatic!==false&&automaticOrderMail()) {
      await write('shop_mail',{next_attempt:new Date().toISOString()},'update',{order_id:saved.id,kind:'paid',state:'queued',attempts:0});
    }
    return {payment:await paymentView(saved,attempt)};
  }
  if(input.action==='status'||input.action==='resume'||input.action==='test-pay') {
    if(!order||!attempt) throw new ShopError('Pedido não encontrado.',404);
    let message:string|undefined;
    if(input.action==='resume'&&attempt.state==='creating') {
      await charge(order,attempt).catch(()=>{message=pixRetryMessage});
    }
    else if(input.action==='test-pay') {
      if(saleMode()!=='preview'||attempt.state!=='pending'||!attempt.expires_at||Date.parse(attempt.expires_at)<=Date.now()) throw new ShopError('Este Pix não pode ser simulado.',409);
      await acceptPayment(attempt,order,{id:attempt.gateway_id!,txid:attempt.txid!,external_id:attempt.external_id,
        amount:order.total_cents/100,status:'paid',paid_at:new Date().toISOString(),expires_at:attempt.expires_at});
    } else {
      await reconcile(attempt,order).catch(()=>{message=pixCheckMessage});
    }
    const fresh=(await rows<Order>('shop_orders',{eq:{id:order.id},limit:1}))[0];
    return {payment:await paymentView(fresh,(await attemptFor(fresh.id))!),message};
  }
  if(input.action!=='review'&&input.action!=='pay') throw new ShopError('Ação desconhecida.',400);
  if(input.flow!=='delivery-before-pix')throw new ShopError('O checkout foi atualizado. Recarregue a página para continuar.',409);
  const generation=Number(input.generation);
  if(!Number.isInteger(generation)||generation<1||generation>30) throw new ShopError('Tentativa inválida.',400);
  if(order&&attempt?.generation===generation) return {payment:await paymentView(order,attempt)};
  if(generation!==(attempt?.generation??0)+1||attempt&&!['expired','cancelled'].includes(attempt.state)) {
    throw new ShopError('Já existe uma cobrança em andamento para este pedido.',409);
  }
  const {buyer,fingerprint,review}=await draft(input,generation,order);
  if(order&&review.total!==order.total_cents) throw new ShopError('O preço mudou. Volte à sacola para iniciar outra compra.',409);
  if(input.action==='review') return {review};
  // Renewed charges keep the buyer saved in the order; new orders need the address before any Pix exists.
  const recipient=order?buyer:address(input.buyer);
  if(!acceptsToken(input.token,fingerprint)) return {review,changed:true};
  const result=await rpc<{order:Order;payment:Attempt;error?:string}>('shop_begin',{
    p_access:access,p_track:hash(trackingCode(access)),p_buyer:recipient,p_items:review.items,p_total:review.total,
    p_delivery:review.delivery,p_quote:fingerprint,p_generation:generation,
    ...(manualTracking()?{p_email_automatic:false}:{}),
  });
  if(result.error) throw new ShopError(result.error,409);
  // If the gateway times out, keep the durable attempt so retry always uses the same external_id.
  let message:string|undefined;
  await charge(result.order,result.payment).catch(()=>{message=pixRetryMessage});
  const fresh=(await rows<Order>('shop_orders',{eq:{id:result.order.id},limit:1}))[0];
  return {payment:await paymentView(fresh,(await attemptFor(fresh.id))!),message};
}

export async function paymentNotice(body:Record<string,unknown>) {
  if(saleMode()!=='live') throw new ShopError('Webhook indisponível.',404);
  let notice:TichuNotice|null;
  try {notice=readTichuNotice(body)} catch {throw new ShopError('Notificação Pix inválida.',400)}
  if(!notice) return;
  const [attempt]=await rows<Attempt>('shop_payments',{eq:{external_id:notice.externalId},limit:1});
  if(!attempt) return;
  const [order]=await rows<Order>('shop_orders',{eq:{id:attempt.order_id},limit:1});
  const result=await tichuRequest(tichuKey(),encodeURIComponent(attempt.external_id));
  if(!result||result.status!=='paid') throw new ShopError('Pagamento em conciliação.',503);
  await acceptPayment(attempt,order,result,notice);
}

export async function tracking(input:unknown):Promise<Tracking> {
  if(saleMode()==='off') throw new ShopError('O rastreio comercial ainda está em preparação.',503);
  const code=typeof input==='string'?input.trim():'';
  if(!/^[\w-]{24}$/.test(code)) throw new ShopError('Confira o código de acompanhamento do pedido.',404);
  const [order]=await rows<Order>('shop_orders',{eq:{tracking_hash:hash(code)},limit:1});
  if(!order?.paid_at||!hasDeliveryAddress(order.buyer)) throw new ShopError('Confira o código de acompanhamento do pedido.',404);
  const [volumes,events]=await Promise.all([
    rows<Volume>('shop_volumes',{eq:{order_id:order.id},order:'shipped_at'}),
    rows<OrderEvent>('shop_events',{eq:{order_id:order.id},order:'id'}),
  ]);
  const assigned=new Map<string,number>();
  for(const volume of volumes) for(const line of volume.items) assigned.set(line.sku,(assigned.get(line.sku)??0)+line.quantity);
  const preparing=order.items.map(item=>({...item,quantity:item.quantity-(assigned.get(item.sku)??0)})).filter(item=>item.quantity>0);
  return {reference:referenceFor(order.reference),delivery:order.delivery,paidAt:order.paid_at,
    preparing:preparing.map(publicItem),volumes:volumes.map(volume=>({
      id:volume.id,carrier:volume.carrier,carrier_code:volume.carrier_code,shipped_at:volume.shipped_at,
      arrival_date:volume.arrival_date,state:volume.state,items:volume.items,
      contents:volume.items.map(line=>publicItem({...order.items.find(item=>item.sku===line.sku)!,quantity:line.quantity})),
    })),history:events.filter(event=>event.volume_id).map(({id,kind,at,volume_id,state,arrival_date})=>({id,kind,at,volume_id,state,arrival_date})),
  };
}

function publicItem({sku,quantity,name,variant,units}:OrderItem):OrderItem {
  return {sku,quantity,name,variant,units,unitPrice:0};
}

export async function saveVolume(input:Record<string,unknown>,orderId:string) {
  const [order]=await rows<Order>('shop_orders',{eq:{id:orderId},limit:1});
  if(!order||order.payment_state!=='paid')throw new ShopError('Registre volumes apenas em pedidos pagos.',409);
  if(!hasDeliveryAddress(order.buyer))throw new ShopError('Aguarde o endereço de entrega antes de registrar o despacho.',409);
  const id=input.id;
  const state=input.state;
  const arrival=field(input,'arrival_date','a previsão',10);
  const shipped=field(input,'shipped_at','a data de despacho',40);
  if(typeof id!=='string'||!uuidPattern.test(id)||typeof state!=='string'||!Object.hasOwn(volumeStates,state)||
    !/^\d{4}-\d{2}-\d{2}$/.test(arrival)||!Number.isFinite(Date.parse(arrival))||
    new Date(arrival).toISOString().slice(0,10)!==arrival||!Number.isFinite(Date.parse(shipped))||
    arrival<brazilDate(new Date(shipped))) throw new ShopError('Confira o status e as datas do volume.');
  const raw=input.items;
  if(!Array.isArray(raw)||!raw.length||raw.length>128) throw new ShopError('Informe as embalagens do volume.');
  const items=new Map<string,number>();
  for(const row of raw) {
    if(typeof row?.sku!=='string'||!Number.isInteger(row.quantity)||row.quantity<1||row.quantity>1000) throw new ShopError('Confira as quantidades.');
    items.set(row.sku,(items.get(row.sku)??0)+row.quantity);
  }
  const error=await rpc<string|null>('shop_save_volume',{
    p_order:orderId,p_volume:id,p_carrier:field(input,'carrier','a transportadora',80),p_code:field(input,'carrier_code','o código do volume',80),
    p_shipped:shipped,p_arrival:arrival,p_state:state,p_items:Array.from(items,([sku,quantity])=>({sku,quantity})),
  });
  if(error) throw new ShopError(error,409);
}
