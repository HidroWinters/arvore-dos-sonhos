import {cookies} from 'next/headers';
import {NextRequest} from 'next/server';
import {createDemoSession,demoCookie,passwordMatches,sessionAge,validDemoSession} from '@/lib/shop/demo-admin';
import {changeDemoOrder,demoOrderDetail,demoOrders,type DemoAction} from '@/lib/shop/demo-orders';
import {paymentLabels} from '@/lib/shop/demo-status';
import {saleMode} from '@/lib/shop/commercial';

const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const isId=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>0;
let loginFailures=0;
let windowEnds=0;

export async function GET(request:NextRequest) {
  if(saleMode()!=='preview') return reply({error:'Indisponível.'},404);
  if(!validDemoSession((await cookies()).get(demoCookie)?.value))return reply({error:'Entre para ver os pedidos.'},401);
  const id=request.nextUrl.searchParams.get('id');
  if(!id)return reply(demoOrders());
  if(!isId(Number(id)))return reply({error:'Pedido inválido.'},400);
  const order=demoOrderDetail(Number(id));
  return order?reply({order}):reply({error:'Pedido não encontrado.'},404);
}

export async function POST(request:NextRequest) {
  if(saleMode()!=='preview') return reply({error:'Indisponível.'},404);
  const host=request.headers.get('host');
  const origin=request.headers.get('origin');
  if(!host||origin!==`${request.nextUrl.protocol}//${host}`)return reply({error:'Origem inválida.'},403);
  const raw=await request.text();
  if(raw.length>4096)return reply({error:'Dados acima do limite.'},413);
  let body;
  try { body=JSON.parse(raw); } catch { return reply({error:'Dados inválidos.'},400); }
  if(!body||typeof body!=='object')return reply({error:'Dados inválidos.'},400);
  const jar=await cookies();
  if(body.type==='login'){
    if(Date.now()>=windowEnds){loginFailures=0;windowEnds=Date.now()+60_000;}
    if(loginFailures>=8)return reply({error:'Aguarde um minuto e tente novamente.'},429);
    if(!passwordMatches(body.password)){loginFailures++;return reply({error:'Senha inválida.'},401);}
    loginFailures=0;
    jar.set(demoCookie,createDemoSession(),{httpOnly:true,sameSite:'strict',secure:request.nextUrl.protocol==='https:',path:'/',maxAge:sessionAge});
    return reply({ok:true});
  }
  if(body.type==='logout'){
    jar.delete(demoCookie);
    return reply({ok:true});
  }
  if(!validDemoSession(jar.get(demoCookie)?.value))return reply({error:'Entre para editar pedidos.'},401);
  if(!isId(body.id))return reply({error:'Pedido inválido.'},400);
  let action:DemoAction;
  if(body.type==='read')action={type:'read'};
  else if(body.type==='payment'&&typeof body.payment==='string'&&Object.hasOwn(paymentLabels,body.payment)){
    action={type:'payment',payment:body.payment as keyof typeof paymentLabels};
  } else if(body.type==='shipment'){
    const {volumeId,supplierOrder,carrier,tracking}=body;
    if((volumeId!==undefined&&!isId(volumeId))||
      typeof supplierOrder!=='string'||!supplierOrder.trim()||supplierOrder.length>80||
      typeof carrier!=='string'||carrier.length>80||typeof tracking!=='string'||tracking.length>80||
      Boolean(carrier.trim())!==Boolean(tracking.trim())){
      return reply({error:'Informe a referência do fornecedor. Preencha transportadora e rastreio juntos.'},422);
    }
    action={type:'shipment',shipment:{id:volumeId,supplierOrder:supplierOrder.trim(),carrier:carrier.trim(),tracking:tracking.trim()}};
  } else return reply({error:'Ação inválida.'},400);
  const error=changeDemoOrder(body.id,action);
  return error?reply({error},409):reply({order:demoOrderDetail(body.id)});
}
