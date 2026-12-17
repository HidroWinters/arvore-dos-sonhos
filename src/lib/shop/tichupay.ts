import {createHmac,timingSafeEqual} from 'node:crypto';
import {chargeSeconds,type Attempt,type Window} from './commercial.ts';
import {pixSeconds} from './delivery-window.ts';

export type TichuPayment={id:string; txid:string; external_id:string; amount:number; status:'pending'|'paid'|'expired'|'cancelled'; paid_at?:string|null; expires_at:string; pix_copia_cola?:string; qr_code_base64?:string};
export type TichuNotice={externalId:string;id:string;txid:string;amount:number};
const apiOrigin='https://tichupay.com';
const isIdentifier=(value:unknown):value is string=>typeof value==='string'&&value.length>0&&value.length<=128;
const isAmount=(value:unknown):value is number=>{
  if(typeof value!=='number'||value<1) return false;
  const cents=Math.round(value*100);
  return Number.isSafeInteger(cents)&&Math.abs(value*100-cents)<1e-6;
};

export async function checkTichuConnection(key:string|undefined,fetcher:typeof fetch=fetch) {
  if(!key?.trim()) return 'missing';
  try {
    const response=await fetcher(apiOrigin+'/api/wallet',{
      method:'GET',headers:{'x-api-key':key.trim()},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8_000),
    });
    if(!response.ok) return [401,403].includes(response.status)?'invalid':'unavailable';
    const result=await response.json();
    return result?.success===true&&typeof result.available==='number'?'connected':'unavailable';
  } catch {return 'unavailable'}
}

export function verifyTichuSignature(body:string|Uint8Array,header:string|null,secret:string,now=Date.now()) {
  const match=header?.match(/^t=(\d{10}),\s*v1=([a-f\d]{64})$/i);
  if(!secret||!match||Math.abs(now/1000-Number(match[1]))>300) return false;
  const expected=createHmac('sha256',secret).update(match[1]+'.').update(body).digest();
  return timingSafeEqual(expected,Buffer.from(match[2],'hex'));
}

export function isTichuPayment(value:unknown): value is TichuPayment {
  if(!value||typeof value!=='object') return false;
  const p=value as TichuPayment;
  return isIdentifier(p.id)&&isIdentifier(p.txid)&&isIdentifier(p.external_id)&&isAmount(p.amount)&&
    ['pending','paid','expired','cancelled'].includes(p.status)&&typeof p.expires_at==='string'&&Number.isFinite(Date.parse(p.expires_at))&&
    (p.status!=='paid'||typeof p.paid_at==='string'&&Number.isFinite(Date.parse(p.paid_at)));
}

export function readTichuNotice(body:Record<string,unknown>):TichuNotice|null {
  if(body.event!=='payment.confirmed'||body.external_id==null) return null;
  if(body.status!=='paid'||!isIdentifier(body.external_id)||!isIdentifier(body.transaction_id)||
    !isIdentifier(body.txid)||!isAmount(body.amount)) throw new Error('Notificação Pix inválida.');
  return {externalId:body.external_id,id:body.transaction_id,txid:body.txid,amount:body.amount};
}

export function cleanQr(value:unknown) {
  if(typeof value!=='string'||value.length>250_000) return null;
  const data=value.replace(/^data:image\/png;base64,/,'');
  return /^iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(data)?'data:image/png;base64,'+data:null;
}

export async function tichuRequest(key:string,path:string, body?:Record<string,unknown>,fetcher:typeof fetch=fetch) {
  if(!key.trim()) throw new Error('Chave da TichuPay ausente.');
  const operation=body?'criar':'consultar';
  const response=await fetcher(apiOrigin+'/api/pix/'+path,{
    method:body?'POST':'GET',headers:{'x-api-key':key.trim(),'Content-Type':'application/json'},
    body:body?JSON.stringify(body):undefined,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8_000),
  }).catch((error:unknown)=>{
    console.warn('[Pix] Falha na conexão com a TichuPay.',{
      operation,timeout:error instanceof Error&&error.name==='TimeoutError',
    });
    throw error;
  });
  if(!body&&response.status===404) return null;
  if(!response.ok) {
    const detail=response.status===400?await response.json().catch(()=>null):null;
    const validation=JSON.stringify(detail).slice(0,4000);
    const reasons={
      expiration:/expira|validade|segundos/i, amount:/amount|valor|centavo/i,
      webhook:/webhook|callback/i, externalId:/external[_ ]id|identificador|idempoten/i,
      account:/kyc|cpf|cnpj|verif|habilit|bloqu|saldo|account|conta|carteira|cadastro/i,
      limit:/limite|limit|m[íi]nimo|m[áa]ximo/i, gateway:/gateway|provedor|provider/i,
    };
    const matched=Object.entries(reasons).filter(([,pattern])=>pattern.test(validation)).map(([reason])=>reason);
    console.warn('[Pix] TichuPay recusou a requisição.',{operation,status:response.status,reasons:matched});
    throw new Error('TichuPay indisponível.');
  }
  const data=await response.json().catch(()=>null);
  const transaction=body?data?.transaction:data;
  if(!isTichuPayment(transaction)) {
    const fields=['id','txid','external_id','amount','status','expires_at','paid_at'];
    console.warn('[Pix] TichuPay retornou uma resposta inesperada.',{
      operation,fields:Object.fromEntries(fields.map(field=>[field,typeof transaction?.[field]])),
    });
    throw new Error('Resposta Pix incompleta.');
  }
  return transaction;
}

type RecoveryAttempt=Pick<Attempt,'external_id'|'created_at'|'state'|'gateway_id'|'txid'|'expires_at'>;
export type PixRecovery={payment:TichuPayment}|{confirmedMissing:true}|{waiting:true};

export function missingPixCanExpire(attempt:RecoveryAttempt,delivery:Window,now:Date) {
  const deadline=Math.min(Date.parse(attempt.created_at)+chargeSeconds*1000,
    delivery.paymentBy?Date.parse(delivery.paymentBy):Infinity);
  return attempt.state==='creating'&&!attempt.gateway_id&&!attempt.txid&&!attempt.expires_at&&+now>=deadline+60_000;
}

export async function recoverTichuPix({key,attempt,delivery,create,fetcher=fetch,clock=()=>new Date()}:{
  key:string;attempt:RecoveryAttempt;delivery:Window;create?:{amount:number;description:string;webhook_url:string};
  fetcher?:typeof fetch;clock?:()=>Date;
}):Promise<PixRecovery> {
  const payment=await tichuRequest(key,encodeURIComponent(attempt.external_id),undefined,fetcher);
  if(payment) return {payment};
  const now=clock();
  // An error or timeout never reaches this path. An issued charge needs a terminal gateway status.
  if(missingPixCanExpire(attempt,delivery,now)) return {confirmedMissing:true};
  if(!create||attempt.state!=='creating'||attempt.gateway_id||attempt.txid||attempt.expires_at) return {waiting:true};
  const remaining=pixSeconds(attempt.created_at,delivery.paymentBy,now,9);
  if(!remaining) return {waiting:true};
  const generated=await tichuRequest(key,'create',{...create,expiration:remaining,external_id:attempt.external_id},fetcher);
  return generated?{payment:generated}:{waiting:true};
}
