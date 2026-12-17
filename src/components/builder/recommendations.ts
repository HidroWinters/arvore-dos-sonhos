import type {Tree} from './catalog.ts';
import {builderVariants,type Category} from '../../lib/shop/catalog.ts';

type DecorationCategory = Exclude<Category,'trees'>;
type Picks = Record<DecorationCategory,readonly string[]>;

const compact:Picks = {
  baubles:['bolas-circus-champanhe-6','bolas-vermelhas-5-12','bolas-azul-marinho-5-12'],
  figures:['mini-presentes-art-3-12','lacos-dourados-12','mini-sinos-dourados-12'],
  stars:['ponteira-estrela-prata-glitter-15'],
  lights:['pisca-branco-frio-usb','fio-fada-5-branco-quente','fio-fada-5-multicolor'],
};
const standard:Picks = {
  baubles:['bolas-vermelhas-8-6','bolas-douradas-8-6','bolas-circus-champanhe-6'],
  figures:['lacos-dourados-12','renas-douradas-65-12','lacinhos-vermelhos-dourados-12'],
  stars:['estrela-vermelha-laco-18','estrela-dourada-laco','ponteira-estrela-prata-glitter-15'],
  lights:['fio-fada-5-branco-quente','fio-fada-5-multicolor','fio-fada-10-amarelo'],
};
const frosted = new Set<Tree>(['snowy','white','tableSnow','tippiSnow']);

export function rankBuilderVariants(category:Category,height:number,tree:Tree,treeSku?:string) {
  const choices = builderVariants.filter(entry=>entry.product.category===category);
  if(category==='trees')return choices;
  let preferred = (height<=90?compact:standard)[category];
  if(frosted.has(tree)) {
    if(category==='baubles')preferred = height<=90
      ? ['bolas-azul-marinho-5-12','bolas-global-peroladas-lilas-6-6','bolas-circus-champanhe-6']
      : ['bolas-azul-marinho-5-12','bolas-global-peroladas-lilas-6-6','bolas-prata-6'];
    if(category==='figures')preferred = height<=90
      ? ['lacos-dourados-12','mini-tambores-prata-37-6','flocos-brancos-75-10']
      : ['mini-tambores-prata-37-6','flocos-brancos-75-10','flores-natalinas-105-6'];
    if(category==='stars')preferred = ['ponteira-estrela-prata-glitter-15'];
    if(category==='lights'&&height<180)preferred = ['pisca-branco-frio-usb','fio-fada-5-branco-frio','fio-fada-5-azul'];
  }
  if(category==='baubles'&&treeSku==='pinheiro-verde-180')preferred = ['bolas-vermelhas-8-6','bolas-douradas-8-6'];
  if(category==='lights'&&height>=180)preferred = ['fio-fada-10-amarelo','cordao-klizz-transparente-97-127','pisca-multicolor-100-10m-127v'];
  const recommended = new Set(preferred);
  return [
    ...choices.filter(({variant})=>recommended.has(variant.sku)).sort((a,b)=>a.variant.price-b.variant.price),
    ...choices.filter(({variant})=>!recommended.has(variant.sku)),
  ];
}
