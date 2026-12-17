import {after} from 'next/server';
import {paymentNotice} from '@/lib/shop/commercial-service';
import {processMail} from '@/lib/shop/commercial-mail';
import {handle,readBody,reply,ShopError} from '@/lib/shop/commercial-http';
import {verifyTichuSignature} from '@/lib/shop/tichupay';
import {saleMode} from '@/lib/shop/commercial';

export async function POST(request:Request) {
  try {
    if(saleMode()!=='live') throw new ShopError('Webhook indisponível.',404);
    const secret=process.env.TICHUPAY_WEBHOOK_SECRET;
    if(!secret) throw new ShopError('Webhook temporariamente indisponível.',503);
    const raw=await readBody(request);
    if(!verifyTichuSignature(raw,request.headers.get('x-webhook-signature'),secret)) {
      throw new ShopError('Assinatura inválida.',401);
    }
    let body;
    try {body=JSON.parse(raw.toString('utf8'))} catch {throw new ShopError('Evento inválido.',400)}
    if(!body||typeof body!=='object'||Array.isArray(body)) throw new ShopError('Evento inválido.',400);
    await paymentNotice(body);
    after(async()=>{await processMail().catch(()=>null)});
    return reply({ok:true});
  } catch(error) {return handle(error)}
}
