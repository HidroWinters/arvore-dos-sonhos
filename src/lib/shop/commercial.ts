export const states = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'] as const;
export type State = typeof states[number];
export type Buyer = {name:string; email:string; cep:string; street:string; number:string; complement:string; district:string; city:string; uf:State};
export const hasDeliveryAddress=(buyer:Partial<Buyer>):buyer is Buyer=>Boolean(buyer.cep);
export type DeliveryMethod = 'standard'|'express';
export type Window = {from:string; by:string; christmas:boolean; paymentBy?:string; method?:DeliveryMethod; shippingCents?:number};
export type DeliveryQuote = Window & {method:DeliveryMethod; shippingCents:number};
export type Line = {sku:string; quantity:number};
export type OrderItem = Line & {name:string; variant:string; unitPrice:number; units:number; promotion?:{kit:string;cents:number}; addon?:true};
export type Review = {items:OrderItem[]; subtotal:number; discount:number; total:number; delivery:DeliveryQuote; deliveryOptions:DeliveryQuote[]; token:string; generation:number; campaign?:boolean; addon?:{sku:string;reason:string}};
export type Payment = {reference:string; state:'creating'|'pending'|'paid'|'expired'|'cancelled'|'review'; total:number; delivery:Window; generation:number; pix?:string; qr?:string; expires?:string; code?:string; emailTracking?:boolean; needsDelivery?:boolean; addressSaved?:boolean};
export type Order = {id:string; reference:number; access_hash:string; tracking_hash:string; buyer:Partial<Buyer>; items:OrderItem[]; total_cents:number; freight_cents:number; delivery:Window; quote_hash:string; payment_state:Payment['state']; paid_at:string|null; created_at:string; admin_seen:boolean; email_automatic:boolean};
export type Attempt = {external_id:string; order_id:string; generation:number; gateway_id:string|null; txid:string|null; state:Payment['state']; pix:string|null; qr:string|null; created_at:string; expires_at:string|null; checked_at:string|null};
export const volumeStates = {shipped:'Despachado', in_transit:'Em trânsito', delivered:'Entregue', exception:'Ocorrência na entrega'} as const;
export const adminOrderFilters = {
  all:'Todos',
  waiting:'Aguardando Pix',
  paid:'Pagos',
  newPaid:'Pagos não vistos',
  review:'Em análise',
} as const;
export type AdminOrderFilter = keyof typeof adminOrderFilters;
export type Volume = {id:string; carrier:string; carrier_code:string; shipped_at:string; arrival_date:string; state:keyof typeof volumeStates; items:Line[]};
export type OrderEvent = {id:number; kind:string; at:string; volume_id:string|null; state:Volume['state']|null; arrival_date:string|null};
export type Tracking = {reference:string; delivery:Window; paidAt:string; preparing:OrderItem[]; volumes:(Volume & {contents:OrderItem[]})[]; history:OrderEvent[]};
export type Seller = {name:string; document:string; address:string; email:string; returns:string; privacy:string};
export const shippingPromise='Frete grátis para todo o Brasil';
export const salesClosedMessage='O prazo para concluir este pedido terminou.';
export const salesUnavailableMessage='Não foi possível iniciar o pagamento. Sua seleção continua salva.';
export const chargeSeconds=30*60;
export const reviewSeconds=10*60;
export const referenceFor=(id:number)=>'ADS-'+String(id).padStart(6,'0');
export const dateLabel=(date:string)=>date.split('-').reverse().join('/');
export const deliveryLabel=(value:Window)=>value.from===value.by?'até '+dateLabel(value.by):dateLabel(value.from)+' a '+dateLabel(value.by);
export const uuidPattern=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
export const isState=(value:unknown):value is State=>typeof value==='string'&&(states as readonly string[]).includes(value);

export function saleMode(): 'off'|'preview'|'live' {
  if(process.env.ARVORE_COMMERCE_MODE==='live') return 'live';
  if(process.env.ARVORE_COMMERCE_MODE==='preview'&&!process.env.VERCEL&&!process.env.NETLIFY) return 'preview';
  return 'off';
}

export const pilotOnly=()=>saleMode()==='live'&&process.env.ARVORE_COMMERCE_PILOT==='1';
export const mailConfigured=()=>Boolean(process.env.RESEND_API_KEY&&process.env.ARVORE_MAIL_FROM);
export const manualTracking=()=>process.env.ARVORE_TRACKING_DELIVERY==='manual';
export const automaticOrderMail=()=>!manualTracking()&&(saleMode()==='preview'||saleMode()==='live'&&mailConfigured());
