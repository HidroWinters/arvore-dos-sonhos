import type {SaleLine} from './catalog.ts';
import {deliveryScenarios,demoPostalCodes} from './checkout.ts';
import {supplierListings} from './supplier-listings.ts';
import type {ShippingQuote} from './shipping.ts';

type Settings = {
  token?:string;
  // Listings verified to allow this many independent one-package purchases.
  separatePurchases?:string;
  fetcher?:typeof fetch;
};
type Estimate = {price:number;date:string};

function approvedPurchases(input?:string):Record<string,unknown> {
  try {
    const values:unknown = JSON.parse(input??'{}');
    if (values && typeof values==='object' && !Array.isArray(values)) return values as Record<string,unknown>;
  } catch {}
  return {};
}

function canBuySeparately(approved:Record<string,unknown>,itemId:string,quantity:number) {
  const limit = approved[itemId];
  return typeof limit==='number' && Number.isSafeInteger(limit) && limit>=quantity;
}

function deliveryDate(value:unknown):string|null {
  if (typeof value!=='string' || !/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(value)) return null;
  const date = value.slice(0,10);
  const parsed = new Date(date);
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0,10)===date ? date : null;
}

async function estimateListing(itemId:string,cep:string,token:string,fetcher:typeof fetch,signal:AbortSignal):Promise<Estimate|null> {
  try {
    const response = await fetcher('https://api.mercadolibre.com/items/'+itemId+'/shipping_options?zip_code='+cep,{
      headers:{Authorization:'Bearer '+token,Accept:'application/json'},
      cache:'no-store',redirect:'error',signal,
    });
    if (!response.ok) return null;
    const data = await response.json();
    if (!Array.isArray(data?.options)) return null;
    const estimates:Estimate[] = [];
    for (const option of data.options) {
      if (option?.currency_id!=='BRL' || option.shipping_option_type!=='address') continue;
      // Use the price before account-specific discounts.
      const listCost = option.list_cost;
      if (typeof listCost!=='number' || listCost<0 || !Number.isSafeInteger(Math.round(listCost*100))) continue;
      const delivery = option.estimated_delivery_time;
      const date = deliveryDate(delivery?.date);
      if (!date) continue;
      const offset = deliveryDate(delivery?.offset?.date);
      estimates.push({price:Math.round(listCost*100),date:offset&&offset>date?offset:date});
    }
    return estimates.sort((a,b)=>a.price-b.price||a.date.localeCompare(b.date))[0]??null;
  } catch {
    return null;
  }
}

export async function shippingQuote(lines:SaleLine[],cep:string,{token,separatePurchases,fetcher=fetch}:Settings = {}):Promise<ShippingQuote> {
  const separate = lines.reduce((sellers,line)=>{
    const supplier = supplierListings[line.sku];
    if (supplier) sellers.add(supplier[1]);
    return sellers;
  },new Set<string>()).size>1;
  if (!token) {
    const demo = demoPostalCodes[cep as keyof typeof demoPostalCodes];
    if (!demo || demo==='unavailable') return {status:'unavailable',simulation:demo==='unavailable'};
    const {price,days} = deliveryScenarios[demo];
    return {status:'simulation',price,days,separate};
  }

  const approved = approvedPurchases(separatePurchases);
  const bySeller = new Map<string,{itemId:string;quantity:number}[]>();
  for (const {sku,quantity} of lines) {
    const listing = supplierListings[sku];
    if (!listing) continue;
    const [itemId,seller] = listing;
    const group = bySeller.get(seller)??[];
    group.push({itemId,quantity});
    bySeller.set(seller,group);
  }
  const requests = Array.from(bySeller.values()).flatMap(group=>{
    if (group.length>1 && !group.every(({itemId,quantity})=>canBuySeparately(approved,itemId,quantity))) return [];
    return group.filter(({itemId,quantity})=>quantity===1||canBuySeparately(approved,itemId,quantity));
  });
  const requested = lines.reduce((sum,line)=>sum+line.quantity,0);
  let covered = 0;
  let price = 0;
  let deliveryBy = '';
  let next = 0;
  const signal = AbortSignal.timeout(8_000);
  await Promise.all(Array.from({length:Math.min(4,requests.length)},async ()=>{
    while (next<requests.length && !signal.aborted) {
      const {itemId,quantity} = requests[next++];
      const result = await estimateListing(itemId,cep,token,fetcher,signal);
      if (!result) continue;
      covered+=quantity;
      price+=result.price*quantity;
      if (result.date>deliveryBy) deliveryBy=result.date;
    }
  }));
  if (!covered && requests.length===lines.length) return {status:'unavailable',simulation:false};
  if (covered!==requested) return {status:'partial',covered,requested,separate};
  return {status:'estimated',price,deliveryBy,separate:requested>1};
}
