import {variantBySku} from './catalog.ts';
import {readyTrees,resolveReadyTree,type ReadyTree} from './ready-trees.ts';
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

export function readyTreeHeightLabel(height:number) {
  return height<100?height+' cm':(height/100).toFixed(2).replace('.',',')+' m';
}
