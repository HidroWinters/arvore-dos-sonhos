import {variantBySku} from './catalog.ts';
import {readyTrees,resolveReadyTree,type ReadyTree} from './ready-trees.ts';
import type {Line} from './commercial.ts';
import {readyKitDiscount} from './promotions.ts';

export const readyTreeHeights = [
  {id:'ate-90',label:'Até 90 cm',min:1,max:90},
  {id:'91-a-150',label:'91 a 150 cm',min:91,max:150},
  {id:'acima-de-150',label:'Acima de 150 cm',min:151,max:Infinity},
] as const;
export type HeightRange = (typeof readyTreeHeights)[number];

export function fitsHeight(height:number|undefined,{min,max}:HeightRange) {
  return height!==undefined&&height>=min&&height<=max;
}

export function readyTreeCards(eligible:readonly string[]|null,kits:readonly ReadyTree[]=readyTrees) {
  return kits.map(look=>{
    const offer=!eligible||eligible.includes(look.slug)?resolveReadyTree(look):null;
    return {
      look,
      available:Boolean(offer),
      total:offer?offer.total-readyKitDiscount(look,offer.total):Infinity,
      height:variantBySku.get(look.packages[0][0])?.variant.height,
    };
  });
}

export type ReadyTreeCard = ReturnType<typeof readyTreeCards>[number];

const campaignSlugs = ['rosa-de-inverno','natal-classico','grande-natal-imperial'] as const;

export function campaignReadyTreeCards(cards:readonly ReadyTreeCard[]) {
  const available=cards.filter(card=>card.available).sort((a,b)=>a.total-b.total);
  const used=new Set<string>(campaignSlugs);
  return campaignSlugs.flatMap(slug=>{
    const preferred=cards.find(card=>card.look.slug===slug);
    if(preferred?.available)return [preferred];
    const range=readyTreeHeights.find(range=>fitsHeight(preferred?.height,range));
    if(!range)return [];
    const substitute=available.find(card=>!used.has(card.look.slug)&&fitsHeight(card.height,range));
    if(!substitute)return [];
    used.add(substitute.look.slug);
    return [substitute];
  });
}

// The six kits of the best performing ad, in the order the ad shows them.
const adSlugs = ['natal-de-mesa','doce-natal','oficina-do-noel','noite-nevada','natal-classico','grande-natal-imperial'] as const;
export const leadKitSlug = 'rosa-de-inverno';

export function showcaseOrder(cards:readonly ReadyTreeCard[]) {
  const first=[...adSlugs,leadKitSlug].flatMap(slug=>cards.find(card=>card.available&&card.look.slug===slug)??[]);
  return [...first,...cards.filter(card=>!first.includes(card)).sort((a,b)=>a.total-b.total)];
}

export function kitPieces(lines:readonly Line[]) {
  let balls=0,ornaments=0,cords=0;
  for(const {sku,quantity} of lines) {
    const {product,variant}=variantBySku.get(sku)!;
    if(product.category==='baubles')balls+=quantity*variant.units;
    if(product.category==='figures'||product.category==='stars')ornaments+=quantity*variant.units;
    if(product.category==='lights')cords+=quantity;
  }
  return [
    balls>0&&(balls===1?'1 bola':balls+' bolas'),
    ornaments>0&&(ornaments===1?'1 enfeite':ornaments+' enfeites'),
    cords>0&&(cords===1?'luzes':cords+' cordões de luz'),
  ].filter((part):part is string=>Boolean(part));
}

export function readyTreeHeightLabel(height:number) {
  return height<100?height+' cm':(height/100).toFixed(2).replace('.',',')+' m';
}
