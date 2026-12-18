import 'server-only';
import {createHmac} from 'node:crypto';
import {rpc} from './commercial-db';
import {automaticOrderMail,manualTracking,pilotOnly,saleMode,salesUnavailableMessage,type Seller} from './commercial';
import {deliveryPhase} from './delivery-window';

export class ShopError extends Error {
  constructor(message:string, readonly status=422, readonly field?:'cep'|'uf'){super(message)}
}

export const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
export function handle(error:unknown) {
  return error instanceof ShopError?reply({error:error.message,field:error.field},error.status):reply({error:'Serviço temporariamente indisponível. Tente novamente.'},503);
}

export async function readBody(request:Request,limit=24_000) {
  if(Number(request.headers.get('content-length')??0)>limit) throw new ShopError('Dados acima do limite.',413);
  if(!request.body) throw new ShopError('Dados inválidos.',400);
  const reader=request.body.getReader();
  const parts:Uint8Array[]=[];
  let size=0;
  try {
    while(true) {
      const {done,value}=await reader.read();
      if(done) break;
      size+=value.byteLength;
      if(size>limit) {await reader.cancel();throw new ShopError('Dados acima do limite.',413)}
      parts.push(value);
    }
  } finally {reader.releaseLock()}
  return Buffer.concat(parts,size);
}

export async function jsonBody(request:Request) {
  const raw=await readBody(request);
  let value:unknown;
  try {value=JSON.parse(raw.toString('utf8'))} catch {throw new ShopError('Dados inválidos.',400)}
  if(!value||typeof value!=='object'||Array.isArray(value)) throw new ShopError('Dados inválidos.',400);
  return value as Record<string,unknown>;
}

export function requireOrigin(request:Request) {
  const url=new URL(request.url);
  const host=request.headers.get('host')??url.host;
  const expected=saleMode()==='live'?siteOrigin():url.protocol+'//'+host;
  if(request.headers.get('origin')!==expected) throw new ShopError('Origem inválida.',403);
}

export function siteOrigin() {
  const url=new URL(process.env.ARVORE_SITE_URL??'');
  if(url.protocol!=='https:'||url.username||url.password) throw new Error('Configure o domínio HTTPS da loja.');
  return url.origin;
}

export function secret() {
  const value=process.env.ARVORE_COMMERCE_SECRET;
  if(value&&value.length>=32) return value;
  if(saleMode()==='preview') return 'isolated-local-preview-not-a-production-secret';
  throw new Error('Configure o segredo da loja.');
}

export function sign(value:string) {
  return createHmac('sha256',secret()).update(value).digest('base64url');
}

export async function rate(request:Request, scope:string, limit:number) {
  const ip=process.env.NETLIFY?request.headers.get('x-nf-client-connection-ip'):
    request.headers.get('x-vercel-forwarded-for')??request.headers.get('x-real-ip');
  const allowed=await rpc<boolean>('shop_rate',{p_bucket:sign(scope+':'+(ip??'local')),p_limit:limit,p_seconds:60});
  if(!allowed) throw new ShopError('Muitas tentativas. Aguarde um minuto e tente novamente.',429);
}

export function sellerInfo():Seller|null {
  const {ARVORE_SELLER_NAME:name,ARVORE_SELLER_DOCUMENT:document,ARVORE_SELLER_ADDRESS:address,ARVORE_SUPPORT_EMAIL:email,ARVORE_RETURNS_TEXT:returns,ARVORE_PRIVACY_TEXT:privacy}=process.env;
  return name&&document&&address&&email&&returns&&privacy?{name,document,address,email,returns,privacy}:null;
}

export function supportWhatsapp() {
  const number=process.env.ARVORE_SUPPORT_WHATSAPP?.replace(/\D/g,'');
  return number&&/^55\d{10,11}$/.test(number)?number:undefined;
}

export function checkoutConfigured(allowPilot=false) {
  if(saleMode()==='preview') return true;
  if(saleMode()!=='live') return false;
  const pilot=pilotOnly();
  if(pilot&&!allowPilot) return false;
  if(!pilot&&(!sellerInfo()||!automaticOrderMail()&&!manualTracking())) return false;
  if(![process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,process.env.TICHUPAY_API_KEY,process.env.TICHUPAY_WEBHOOK_SECRET].every(Boolean)) return false;
  try {siteOrigin();secret();return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).protocol==='https:'} catch {return false}
}

export function storefront(allowPilot=false) {
  const phase=deliveryPhase();
  const closed=phase==='off';
  const accepting=!closed&&checkoutConfigured(allowPilot);
  return {accepting,closed,phase:accepting?phase:'off' as const};
}

export function requireCheckout(allowPilot:boolean) {
  if(!checkoutConfigured(allowPilot)) throw new ShopError(salesUnavailableMessage,503);
}
