
import {createHash} from 'node:crypto';
import {quoteOrder} from '@/lib/shop/checkout';
import {existingDemoOrder,recordDemoOrder} from '@/lib/shop/demo-orders';
import {saleMode} from '@/lib/shop/commercial';

export async function POST(request: Request) {
  if(saleMode()!=='preview')return Response.json({error:'Indisponível.'},{status:404});
  const raw = await request.text();
  if (raw.length > 16_384) return Response.json({error:'Sacola acima do limite.'},{status:413});
  let body;
  try { body = JSON.parse(raw); } catch { return Response.json({error:'Dados inválidos.'},{status:400}); }
  if (!body || !['quote','confirm'].includes(body.action)) return Response.json({error:'Ação inválida.'},{status:400});
  const confirms=body.action==='confirm';
  if (confirms && (typeof body.attempt!=='string' || !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(body.attempt))) {
    return Response.json({error:'Identificador inválido. Revise o pedido.'},{status:400});
  }
  const conflict=()=>Response.json({error:'Esta tentativa já tem outro pedido registrado. Volte à sacola para iniciar outro teste.'},{status:409});
  try {
    if(confirms && typeof body.fingerprint==='string'){
      const existing=existingDemoOrder(body.attempt,body.fingerprint);
      if(existing==='conflict')return conflict();
      if(existing)return Response.json({receipt:existing});
    }
  const quote = quoteOrder(body.lines,body.destination);
  if ('error' in quote) return Response.json(quote,{status:422});
  const fingerprint = createHash('sha256').update(JSON.stringify(quote)).digest('hex');
  if (body.action === 'quote') return Response.json({quote,fingerprint});
  if (body.fingerprint !== fingerprint) return Response.json({error:'A sacola ou o frete mudou. Revise o novo total.',quote,fingerprint},{status:409});
  const reference = 'DEMO-' + createHash('sha256').update(body.attempt+fingerprint).digest('hex').slice(0,12).toUpperCase();
  const receipt=recordDemoOrder(body.attempt,fingerprint,{...quote,reference});
  return receipt==='conflict'?conflict():Response.json({receipt});
  } catch {
    return Response.json({error:'O registro de pedidos está indisponível. Tente confirmar novamente.'},{status:503});
  }
}

