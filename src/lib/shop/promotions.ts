import {composition,previousVariantPrices,salePrice,subtotal,variantBySku} from './catalog.ts';
import {readyTreeGroupId,readyTrees,resolveReadyTree,type ReadyTree} from './ready-trees.ts';
import {kitHasFreeExpress,salesEnd} from './delivery-window.ts';
import {campaignOrderLimit} from './campaign.ts';
import type {Creation} from '../../components/builder/catalog.ts';
import type {Line,OrderItem} from './commercial.ts';

export const holidayKits = ['natal-classico','noite-nevada'] as const;
const previousHolidayDiscount = 8000;
export const holidayDeadline = '25/12/2026 às 23h59, horário de Brasília';

export function readyKitDiscount(kit:ReadyTree,merchandiseCents:number) {
  const before=kit.packages.reduce((total,[sku,quantity])=>total+previousVariantPrices.get(sku)!*quantity,0);
  const previousKitPrice=before-(holidayKits.some(slug=>slug===kit.slug)?previousHolidayDiscount:0);
  return Math.max(0,merchandiseCents-salePrice(previousKitPrice));
}

// Two kits in one Pix: 15% off, rounded up to whole reais and capped at the gateway ceiling.
// Pairs whose capped price would cost more than maxPairDiscount are not offered, and neither are the cheapest kits.
const pairDiscount=.15, maxPairDiscount=.18, minPairKit=4000;
const kitOffer=(kit:ReadyTree)=>{const offer=resolveReadyTree(kit);return offer&&{...offer,price:offer.total-readyKitDiscount(kit,offer.total)}};

export function kitPair(first:ReadyTree,second:ReadyTree) {
  const a=kitOffer(first),b=kitOffer(second);
  if(!a||!b||Math.min(a.price,b.price)<minPairKit)return undefined;
  const separate=a.price+b.price;
  const price=Math.min(campaignOrderLimit,Math.ceil(separate*(1-pairDiscount)/100)*100);
  if(price<separate*(1-maxPairDiscount))return undefined;
  const lines=new Map<string,number>();
  for(const {sku,quantity} of [...a.lines,...b.lines])lines.set(sku,(lines.get(sku)??0)+quantity);
  return {first,second,price,savings:separate-price,discount:a.total+b.total-price,
    name:first===second?'2 kits '+first.name:first.name+' + '+second.name,
    lines:Array.from(lines,([sku,quantity])=>({sku,quantity}))};
}

export function pairsFor(kit:ReadyTree,available:readonly string[]) {
  return readyTrees.filter(other=>available.includes(other.slug)).flatMap(other=>kitPair(kit,other)??[])
    .sort((a,b)=>Number(b.second===kit)-Number(a.second===kit)||b.savings-a.savings);
}

function includesRecipe(available:Map<string,number>, recipe:readonly (readonly [string,number])[]) {
  return recipe.every(([sku,quantity])=>(available.get(sku)??0)>=quantity);
}

function quantities(lines:readonly Line[]) {
  const available=new Map<string,number>();
  for(const {sku,quantity} of lines)available.set(sku,(available.get(sku)??0)+quantity);
  return available;
}

function matchingReadyKits(lines:readonly Line[],kits:readonly unknown[],now:number) {
  if(now>=salesEnd)return [];
  const available=quantities(lines);
  return readyTrees.flatMap(kit=>{
    if(!kits.includes(kit.slug))return [];
    const recipe=kit.packages;
    if(!includesRecipe(available,recipe))return [];
    for(const [sku,quantity] of recipe)available.set(sku,available.get(sku)!-quantity);
    const total=subtotal(recipe.map(([sku,quantity])=>({sku,quantity})));
    const cents=readyKitDiscount(kit,total);
    return [{kit:kit.slug,treeSku:recipe[0][0],cents,price:total-cents}];
  });
}

export function holidayOffers(lines:readonly Line[],kits:readonly unknown[],now=Date.now()) {
  return matchingReadyKits(lines,kits,now).filter(({cents})=>cents>0).map(({kit,treeSku,cents})=>({kit,treeSku,cents}));
}

export function hasFreeExpressKit(lines:readonly Line[],kits:readonly unknown[],now=Date.now()) {
  return matchingReadyKits(lines,kits,now).some(({price})=>kitHasFreeExpress(price,now));
}

export function holidayGroup(id:string|undefined,creation:Creation):string|undefined {
  const kit=readyTrees.find(look=>readyTreeGroupId(look.slug)===id);
  if(!kit)return undefined;
  const {lines,issues}=composition(creation);
  if(!issues.length&&includesRecipe(quantities(lines),kit.packages))return kit.slug;
}

export function orderPricing(items:readonly OrderItem[]) {
  const subtotal=items.reduce((sum,item)=>sum+item.quantity*item.unitPrice,0);
  const discount=items.reduce((sum,item)=>sum+(item.promotion?.cents??0),0);
  return {subtotal,discount,total:subtotal-discount};
}

export function suggestAddon(lines:readonly Line[]) {
  const variants=lines.flatMap(({sku})=>variantBySku.get(sku)?.variant??[]);
  const trees=variants.filter(variant=>variant.asset?.startsWith('tree:'));
  if(!trees.length)return undefined;
  const options=[
    {sku:'fio-fada-5-branco-quente',reason:'Luz quente de 5 m para completar a montagem',eligible:!variants.some(variant=>variant.asset?.startsWith('lights:'))},
    {sku:'saia-pelucia-branca-90',reason:'Acabamento de pelúcia para cobrir o suporte',eligible:trees.every(tree=>(tree.height??0)>=150&&(tree.height??0)<=210)&&!variants.some(variant=>variant.asset?.startsWith('base:'))},
    {sku:'bolas-circus-champanhe-6',reason:'Seis bolas champanhe para decorar árvores compactas',eligible:trees.every(tree=>(tree.height??Infinity)<=90)},
  ];
  const option=options.find(({sku,eligible})=>eligible&&variantBySku.has(sku)&&!lines.some(line=>line.sku===sku));
  return option?{sku:option.sku,reason:option.reason}:undefined;
}
