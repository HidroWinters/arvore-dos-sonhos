import {after} from 'next/server';
import {checkout,tracking} from '@/lib/shop/commercial-service';
import {processMail} from '@/lib/shop/commercial-mail';
import {isShopAdmin} from '@/lib/shop/commercial-admin';
import {handle,jsonBody,rate,reply,requireOrigin,ShopError} from '@/lib/shop/commercial-http';
import {pilotOnly,saleMode} from '@/lib/shop/commercial';

export async function POST(request:Request) {
  try {
    if(saleMode()==='off') throw new ShopError('A loja está preparando o recebimento de pedidos.',503);
    requireOrigin(request);
    const body=await jsonBody(request);
    if(body.action==='track') {
      await rate(request,'track',15);
      return reply({tracking:await tracking(body.code)});
    }
    const pilot=pilotOnly();
    if(pilot&&['review','pay','resume'].includes(String(body.action))&&!await isShopAdmin()) {
      throw new ShopError('A compra está disponível para a equipe da loja durante o piloto.',403);
    }
    await rate(request,'checkout',40);
    const result=await checkout(body,pilot);
    if(result.payment?.state==='paid') after(async()=>{await processMail().catch(()=>null)});
    return reply(result);
  } catch(error) {return handle(error)}
}
