import 'server-only';
import {rpc,rows,write} from './commercial-db';
import {automaticOrderMail,saleMode,referenceFor,deliveryLabel,dateLabel,type Order,type Attempt} from './commercial';
import {reconcile,trackingCode} from './commercial-service';
import {siteOrigin} from './commercial-http';

type Mail={id:number;order_id:string;kind:'paid'|'merchant'|'forecast'|'shipment';attempts:number;first_attempt:string;payload:null|{carrier:string;code:string;arrival:string}};
const retry=(attempt:number)=>new Date(Date.now()+Math.min(60,2**attempt)*60_000).toISOString();

export async function processMail() {
  if(!automaticOrderMail()) return 0;
  const claimed=await rpc<Mail[]>('shop_claim_mail');
  await Promise.all(claimed.map(async mail=>{
    const key={id:mail.id};
    try {
      const [order]=await rows<Order>('shop_orders',{eq:{id:mail.order_id},limit:1});
      if(mail.kind!=='merchant'&&!order.buyer.email) {
        // The confirmation waits for a recipient without consuming the provider's retry window.
        await write('shop_mail',{attempts:0,first_attempt:null},'update',key);
        return;
      }
      if(mail.attempts>7||Date.now()-Date.parse(mail.first_attempt)>=23*3600_000) {
        await write('shop_mail',{state:'attention'},'update',key);
        return;
      }
      const ref=referenceFor(order.reference);
      const code=trackingCode(order.access_hash);
      const subject={paid:'Pix confirmado',merchant:'Novo pedido pago',forecast:'Previsão de entrega atualizada',shipment:'Volume despachado'}[mail.kind]+' · '+ref;
      const link=saleMode()==='preview'?'':siteOrigin()+'/ajuda/rastrear-pedido#'+code;
      const detail=mail.kind==='paid'?'Pagamento confirmado. Prazo da compra: '+deliveryLabel(order.delivery)+'.':
        mail.kind==='merchant'?(order.buyer.cep?'Abra o painel para preparar os volumes do pedido.':'Pagamento confirmado. Aguardando o endereço de entrega.'):
        'Transportadora: '+mail.payload?.carrier+'\nCódigo do volume: '+mail.payload?.code+'\nPrevisão atual: '+dateLabel(mail.payload?.arrival??'')+'.';
      const text='Árvore dos Sonhos\n\n'+subject+'\n'+detail+'\n\n'+
        (mail.kind==='merchant'?'Painel: '+(saleMode()==='preview'?'':siteOrigin())+'/admin/pedidos':
          'Seu código de acompanhamento: '+code+'\nAcompanhe na loja: '+link);
      if(saleMode()==='preview') {
        await write('shop_mail',{state:'sent',provider_id:'preview-'+mail.id},'update',key);
        return;
      }
      const to=mail.kind==='merchant'?(process.env.ARVORE_ORDER_EMAIL??process.env.ARVORE_SUPPORT_EMAIL):order.buyer.email;
      const response=await fetch('https://api.resend.com/emails',{
        method:'POST',headers:{'Authorization':'Bearer '+process.env.RESEND_API_KEY,
          'Content-Type':'application/json','Idempotency-Key':'arvore-orders/'+mail.id},
        body:JSON.stringify({from:process.env.ARVORE_MAIL_FROM,to:[to],subject,text,
          reply_to:process.env.ARVORE_SUPPORT_EMAIL}),signal:AbortSignal.timeout(8_000),redirect:'error',
      });
      if(response.status>=400&&response.status<500&&![408,409,429].includes(response.status)) {
        await write('shop_mail',{state:'attention'},'update',key);
        return;
      }
      if(!response.ok) throw new Error('Envio indisponível.');
      const data=await response.json();
      if(typeof data.id!=='string') throw new Error('Confirmação de e-mail ausente.');
      await write('shop_mail',{state:'sent',provider_id:data.id},'update',key);
    } catch {
      await write('shop_mail',{next_attempt:retry(mail.attempts)},'update',key);
    }
  }));
  return claimed.length;
}

export async function reconcilePending() {
  const attempts=await rpc<Attempt[]>('shop_open_payment_attempts');
  const results=await Promise.allSettled(attempts.map(async attempt=>{
    const [order]=await rows<Order>('shop_orders',{eq:{id:attempt.order_id},limit:1});
    if(order) await reconcile(attempt,order,true);
  }));
  return {attempts:attempts.length,failures:results.filter(result=>result.status==='rejected').length};
}

export async function resendMail(orderId:string, id:number) {
  const [mail]=await rows<{kind:Mail['kind'];event_id:number|null;payload:Mail['payload'];state:string}>('shop_mail',{eq:{id,order_id:orderId},limit:1});
  // Retry only within the provider's idempotency window. Outside it, inspect delivery in Resend.
  if(mail?.state!=='attention') return false;
  const [timing]=await rows<{first_attempt:string|null}>('shop_mail',{eq:{id},limit:1});
  if(timing.first_attempt&&Date.now()-Date.parse(timing.first_attempt)<23*3600_000) {
    await write('shop_mail',{state:'queued',attempts:0,next_attempt:new Date().toISOString()},'update',{id});
    return true;
  }
  return false;
}
