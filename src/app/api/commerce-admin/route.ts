import {after} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {variantBySku} from '@/lib/shop/catalog';
import {isShopAdmin} from '@/lib/shop/commercial-admin';
import {adminOrderFilters,automaticOrderMail,hasDeliveryAddress,manualTracking,pilotOnly,saleMode,uuidPattern,type Attempt,type Order,type OrderEvent,type Volume} from '@/lib/shop/commercial';
import {rows,write} from '@/lib/shop/commercial-db';
import {handle,jsonBody,rate,reply,requireOrigin,sellerInfo,ShopError,storefront} from '@/lib/shop/commercial-http';
import {processMail,reconcilePending,resendMail} from '@/lib/shop/commercial-mail';
import {reconcile,saveVolume,trackingCode} from '@/lib/shop/commercial-service';
import {checkTichuConnection} from '@/lib/shop/tichupay';

const latestPayment=(id:string)=>rows<Attempt>('shop_payments',{eq:{order_id:id},order:'generation',desc:true,limit:1})
  .then(([payment])=>payment);

export async function GET(request:Request) {
  try {
    if(!await isShopAdmin()) throw new ShopError('Entre com sua conta de administração.',401);
    const params=new URL(request.url).searchParams;
    const id=params.get('id');
    if(id) {
      if(!uuidPattern.test(id)) throw new ShopError('Pedido inválido.',400);
      const [orders,volumes,history,mail,attempt]=await Promise.all([
        rows<Order>('shop_orders',{eq:{id},limit:1}),rows<Volume>('shop_volumes',{eq:{order_id:id},order:'shipped_at'}),
        rows<OrderEvent>('shop_events',{eq:{order_id:id},order:'id'}),rows<{id:number;kind:string;state:string;attempts:number}>('shop_mail',{eq:{order_id:id},order:'id'}),
        latestPayment(id),
      ]);
      if(!orders[0]) throw new ShopError('Pedido não encontrado.',404);
      const {access_hash:_,tracking_hash:__,quote_hash:___,...order}=orders[0];
      const pix=attempt?{externalId:attempt.external_id,checkedAt:attempt.checked_at,expiresAt:attempt.expires_at}:null;
      const trackingPath=order.paid_at&&hasDeliveryAddress(order.buyer)?'/ajuda/rastrear-pedido#'+trackingCode(orders[0].access_hash):null;
      return reply({order,volumes,history,pix,trackingPath,mailEnabled:automaticOrderMail(),
        mail:mail.map(({id,kind,state,attempts})=>({id,kind,state,attempts}))});
    }
    if(params.has('settings')) {
      const paused=await rows<{sku:string}>('shop_paused');
      return reply({paused:paused.map(row=>row.sku),
        variants:Array.from(variantBySku,([sku,{product,variant}])=>({sku,label:product.name+' · '+variant.label})),
        readiness:{pix:Boolean(process.env.TICHUPAY_API_KEY),webhook:Boolean(process.env.TICHUPAY_WEBHOOK_SECRET),
          email:automaticOrderMail(),manualTracking:manualTracking(),seller:Boolean(sellerInfo()),pilot:pilotOnly(),...storefront(true)}});
    }
    const offset=Number(params.get('offset')??'0');
    if(!Number.isSafeInteger(offset)||offset<0) throw new ShopError('Página inválida.',400);
    const filter=params.get('filter')??'all';
    if(!Object.hasOwn(adminOrderFilters,filter)) throw new ShopError('Filtro inválido.',400);
    const reference=params.get('reference')??'';
    const orderNumber=Number(reference.replace(/^ADS-/i,''));
    if(reference&&(!/^(?:ADS-)?\d{1,15}$/i.test(reference)||!Number.isSafeInteger(orderNumber)||orderNumber<1)) {
      throw new ShopError('Digite o número do pedido, como ADS-000001.',400);
    }
    const eq:Record<string,number|string|boolean>={};
    if(reference) eq.reference=orderNumber;
    if(filter==='review') eq.payment_state='review';
    if(filter==='paid'||filter==='newPaid') eq.payment_state='paid';
    if(filter==='newPaid') eq.admin_seen=false;
    const records=await rows<Order>('shop_orders',{eq, in:filter==='waiting'?{payment_state:['pending']}:undefined,
      order:'reference',desc:true,limit:26,offset});
    const orders=records.slice(0,25);
    const volumes=orders.length?await rows<Volume&{order_id:string}>('shop_volumes',{in:{order_id:orders.map(order=>order.id)}}):[];
    return reply({more:records.length>25,orders:orders.map(({id,reference,created_at,paid_at,payment_state,total_cents,admin_seen,items,buyer,delivery})=>{
      const shipments=volumes.filter(volume=>volume.order_id===id);
      const count=shipments.reduce((sum,volume)=>sum+volume.items.reduce((n,line)=>n+line.quantity,0),0);
      const remaining=items.reduce((sum,line)=>sum+line.quantity,0)-count;
      const addressReady=hasDeliveryAddress(buyer);
      const shipping=payment_state!=='paid'?null:!addressReady?'Aguardando endereço':shipments.some(volume=>volume.state==='exception')?'Ocorrência na entrega':
        remaining>0?(shipments.length?'Envio parcial':'A despachar'):
        shipments.every(volume=>volume.state==='delivered')?'Entregue':'Enviado';
      return {id,reference,created_at,paid_at,payment_state,total_cents,admin_seen,uf:buyer.uf??null,deliverBy:delivery.by,addressReady,
        remaining,shipping};
    })});
  } catch(error) {return handle(error)}
}

export async function POST(request:Request) {
  try {
    requireOrigin(request);
    const body=await jsonBody(request);
    if(body.action==='login') {
      if(saleMode()!=='live') throw new ShopError('O painel precisa da configuração do Supabase para receber acessos.',400);
      await rate(request,'staff-login',8);
      const client=await createClient();
      if(!client||typeof body.email!=='string'||typeof body.password!=='string') throw new ShopError('Acesso inválido.',401);
      const {error}=await client.auth.signInWithPassword({email:body.email,password:body.password});
      if(error||!await isShopAdmin()) {await client.auth.signOut();throw new ShopError('Acesso inválido.',401)}
      return reply({ok:true});
    }
    if(!await isShopAdmin()) throw new ShopError('Entre com sua conta de administração.',401);
    if(body.action==='check-queue') {
      await rate(request,'staff-check-queue',4);
      const payments=await reconcilePending().catch(()=>null);
      const mailEnabled=automaticOrderMail();
      const mail=mailEnabled?await processMail().catch(()=>null):null;
      return reply({payments,mail,mailEnabled,manualTracking:manualTracking()});
    }
    if(body.action==='check-tichupay') {
      if(saleMode()==='preview') return reply({connection:'preview',webhookConfigured:false});
      await rate(request,'staff-check-tichupay',6);
      return reply({connection:await checkTichuConnection(process.env.TICHUPAY_API_KEY),
        webhookConfigured:Boolean(process.env.TICHUPAY_WEBHOOK_SECRET)});
    }
    if(body.action==='logout') {
      await (await createClient())?.auth.signOut();
    } else if(body.action==='pause') {
      const {sku,paused}=body;
      if(typeof sku!=='string'||!variantBySku.has(sku)||typeof paused!=='boolean') throw new ShopError('Variante inválida.');
      await write('shop_paused',{sku},paused?'upsert':'delete',{sku});
    } else {
      const id=body.orderId;
      if(typeof id!=='string'||!uuidPattern.test(id)) throw new ShopError('Pedido inválido.');
      if(body.action==='volume') await saveVolume(body,id);
      else if(body.action==='check-payment') {
        await rate(request,'staff-check-payment',10);
        const [[order],attempt]=await Promise.all([rows<Order>('shop_orders',{eq:{id},limit:1}),latestPayment(id)]);
        if(!order||!attempt) throw new ShopError('Pagamento não encontrado.',404);
        await reconcile(attempt,order,true);
      }
      else if(body.action==='seen') await write('shop_orders',{admin_seen:true},'update',{id});
      else if(body.action==='freight') {
        if(typeof body.cents!=='number'||!Number.isSafeInteger(body.cents)||body.cents<0||body.cents>100_000_000) throw new ShopError('Informe um custo válido.');
        await write('shop_orders',{freight_cents:body.cents},'update',{id});
      } else if(body.action==='retry-mail') {
        if(!automaticOrderMail()) throw new ShopError('Envio automático indisponível. Compartilhe o link pelo atendimento.',409);
        if(typeof body.id!=='number'||!Number.isSafeInteger(body.id)||!await resendMail(id,body.id)) throw new ShopError('Confira a entrega no painel do Resend antes de reenviar.');
      } else throw new ShopError('Ação desconhecida.',400);
    }
    if(['volume','retry-mail','check-payment'].includes(String(body.action))) after(async()=>{await processMail().catch(()=>null)});
    return reply({ok:true});
  } catch(error) {return handle(error)}
}
