import {normalizeSaleLines} from '@/lib/shop/checkout';
import {shippingQuote} from '@/lib/shop/marketplace-shipping';
import {validCep} from '@/lib/shop/shipping';
import {saleMode} from '@/lib/shop/commercial';

export async function POST(request:Request) {
  const headers = {'Cache-Control':'no-store'};
  if(saleMode()!=='preview') return Response.json({error:'Indisponível.'},{status:404,headers});
  const body = await request.json().catch(()=>null);
  const cep = validCep(body?.cep);
  if (!cep) return Response.json({error:'Digite um CEP válido de 8 dígitos.'},{status:400,headers});
  const lines = normalizeSaleLines(body?.lines);
  if ('error' in lines) return Response.json(lines,{status:400,headers});
  const quote = await shippingQuote(lines,cep,{
    token:process.env.ARVORE_MELI_ACCESS_TOKEN?.trim(),
    separatePurchases:process.env.ARVORE_MELI_SEPARATE_PURCHASES,
  });
  return Response.json(quote,{headers});
}
