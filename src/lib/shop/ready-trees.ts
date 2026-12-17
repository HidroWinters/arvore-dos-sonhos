import {initial,type Creation} from '../../components/builder/catalog.ts';
import {composition,selectVariant,subtotal,variantBySku} from './catalog.ts';

export const readyTrees = [
  {
    slug:'natal-em-espaco-pequeno',
    name:'Natal em Espaço Pequeno',
    description:'Champanhe, laços dourados e luz quente em um pinheiro de 90 cm.',
    alt:'Pinheiro verde compacto com bolas champanhe, laços dourados e luz branco quente.',
    packages:[
      ['pinheiro-365-verde-90',1],['bolas-circus-champanhe-6',1],
      ['lacos-dourados-12',1],['fio-fada-5-branco-quente',1],
    ],
  },
  {
    slug:'natal-classico',
    name:'Natal Clássico',
    description:'Vermelho e dourado, luz amarela e estrela no pinheiro JOTH de 180 cm.',
    alt:'Pinheiro verde de 180 cm com bolas vermelhas e douradas, laços, luz amarela, estrela vermelha e base metálica de quatro pés.',
    packages:[
      ['pinheiro-verde-180',1],['bolas-vermelhas-8-6',2],['bolas-douradas-8-6',1],
      ['lacinhos-vermelhos-dourados-12',1],['fio-fada-10-amarelo',1],['estrela-vermelha-laco-18',1],
    ],
  },
  {
    slug:'noite-nevada',
    name:'Noite Nevada',
    description:'Azul-marinho, prata e luz branco frio sobre um pinheiro nevado de 150 cm.',
    alt:'Pinheiro com pontas nevadas, bolas azul-marinho e prateadas, flocos brancos, luzes e ponteira prateada.',
    packages:[
      ['pinheiro-nevado-150',1],['bolas-azul-marinho-5-12',1],['bolas-prata-6',1],
      ['flocos-brancos-75-10',1],['pisca-branco-frio-usb',1],['ponteira-estrela-prata-glitter-15',1],
    ],
  },
  {
    slug:'natal-de-mesa',
    name:'Natal de Mesa',
    description:'Bolas vermelhas e luzes multicoloridas num pinheiro de mesa.',
    alt:'Pinheiro verde de mesa com bolas vermelhas e pequenos LEDs multicoloridos.',
    packages:[
      ['pinheiro-mesa-60',1],['bolas-vermelhas-5-12',1],['fio-fada-5-multicolor',1],
    ],
  },
  {
    slug:'doce-natal',
    name:'Doce Natal',
    description:'Rosa perolado, mini presentes e luz branca num pinheiro nevado compacto.',
    alt:'Pinheiro compacto com pontas nevadas, bolas rosa, mini presentes pendentes e luz branca fria.',
    packages:[
      ['pinheiro-compacto-nevado-90',1],['bolas-global-peroladas-rosa-6-6',1],
      ['mini-presentes-art-3-12',1],['pisca-branco-frio-usb',1],
    ],
  },
  {
    slug:'dourado-de-inverno',
    name:'Dourado de Inverno',
    description:'Bolas e renas douradas, estrela com laço e luz quente.',
    alt:'Pinheiro verde com bolas e mini renas douradas, luz quente e estrela dourada.',
    packages:[
      ['pinheiro-ex-decor-verde-120',1],['bolas-classicas-6-dourado-24',1],
      ['renas-douradas-65-12',1],['estrela-dourada-laco',1],['fio-fada-5-branco-quente',1],
    ],
  },
  {
    slug:'rosa-de-inverno',
    name:'Rosa de Inverno',
    description:'Pinheiro branco com bolas rosa e rosé, estrela prateada e luzes brancas.',
    alt:'Pinheiro branco com bolas rosa peroladas e rosé vazadas, luz fria e estrela prateada.',
    packages:[
      ['pinheiro-branco-150-220',1],['bolas-global-peroladas-rosa-6-6',2],
      ['bolas-cromus-rose-vazadas-8-6',1],['pisca-branco-frio-usb',1],['ponteira-estrela-prata-glitter-15',1],
    ],
  },
  {
    slug:'vinho-e-luz-dourada',
    name:'Vinho e Luz Dourada',
    description:'Pinheiro clássico com bolas vinho, laço de 25 × 30 cm e estrela dourada aramada.',
    alt:'Pinheiro verde com bolas cor de vinho, um laço grande, luz amarela e estrela dourada aramada.',
    packages:[
      ['pinheiro-verde-150',1],['bolas-vinho-5-12',2],['laco-vinho-25x30',1],
      ['fio-fada-10-amarelo',1],['ponteira-10util-aramada-dourada-24',1],
    ],
  },
  {
    slug:'bosque-esmeralda',
    name:'Bosque Esmeralda',
    description:'Verde esmeralda, marrom aveludado e dourado no pinheiro Searchupunk.',
    alt:'Pinheiro verde denso com bolas esmeralda e marrons, pendente de madeira, contas e estrela douradas.',
    packages:[
      ['pinheiro-searchupunk-180-1000',1],['bolas-verde-esmeralda-6-24',1],['bolas-aveludadas-marrom-8-4',1],
      ['pendente-hera-madeira-8',1],['fio-fada-10-amarelo',1],['contas-secullus-dourado-5m',1],
      ['ponteira-10util-aramada-dourada-24',1],
    ],
  },
  {
    slug:'inverno-prateado',
    name:'Inverno Prateado',
    description:'Pinheiro Tippi nevado com prata, flocos brancos e saia de pelúcia.',
    alt:'Pinheiro alto com pontas nevadas, bolas e estrela prateadas, flocos brancos e saia branca de pelúcia.',
    packages:[
      ['pinheiro-tippi-nevado-210',1],['bolas-prata-6',2],['flocos-brancos-75-10',1],
      ['fio-fada-5-branco-frio',2],['ponteira-estrela-prata-glitter-15',1],['saia-pelucia-branca-90',1],
    ],
  },
  {
    slug:'grande-natal-imperial',
    name:'Grande Natal Imperial',
    description:'Pinheiro LuvinCo de copa densa com vermelho, dourado e dois cordões de luz.',
    alt:'Pinheiro alto de copa densa com bolas vermelhas e douradas, pequenos laços, contas douradas e estrela aramada.',
    packages:[
      ['pinheiro-denso-luvinco-240',1],['bolas-vermelhas-douradas-30',2],['bolas-douradas-8-6',2],
      ['lacinhos-vermelhos-dourados-12',1],['contas-secullus-dourado-5m',1],
      ['ponteira-10util-aramada-dourada-24',1],['fio-fada-10-amarelo',2],
    ],
  },
  {
    slug:'lilas-e-prata',
    name:'Lilás e Prata',
    description:'Bolas lilás peroladas, mini tambores prateados e luz branca fria em um pinheiro compacto.',
    alt:'Pinheiro verde compacto com bolas lilás, tambores prateados e pequenos pontos de luz branca.',
    packages:[
      ['pinheiro-365-verde-90',1],['bolas-global-peroladas-lilas-6-6',1],
      ['mini-tambores-prata-37-6',1],['fio-fada-5-branco-frio',1],
    ],
  },
  {
    slug:'dourado-de-mesa',
    name:'Dourado de Mesa',
    description:'Pinheiro de mesa com base de juta, bolas champanhe e pequenos sinos dourados.',
    alt:'Pinheiro verde de mesa com base de juta, bolas champanhe, sinos dourados e luz quente.',
    packages:[
      ['pinheiro-luxor-juta-60',1],['bolas-circus-champanhe-6',1],
      ['mini-sinos-dourados-12',1],['fio-fada-5-branco-quente',1],
    ],
  },
  {
    slug:'oficina-do-noel',
    name:'Oficina do Noel',
    description:'Bengalas vermelhas, mini presentes, um boneco de gengibre e luzes coloridas.',
    alt:'Pinheiro verde com bengalas vermelhas, mini presentes pendurados, boneco de gengibre e luz multicolor.',
    packages:[
      ['pinheiro-ex-decor-verde-120',1],['bengalas-vermelhas-laco-7-24',1],['mini-presentes-art-3-12',1],
      ['boneco-gengibre-15',1],['fio-fada-5-multicolor',1],
    ],
  },
  {
    slug:'cristal-nevado',
    name:'Cristal Nevado',
    description:'Vidro irisado, flores prateadas e flocos brancos em um pinheiro com pontas nevadas.',
    alt:'Pinheiro nevado com bolas transparentes irisadas, flocos brancos, flores prateadas e estrela prateada.',
    packages:[
      ['pinheiro-nevado-150',1],['bolas-vidro-irisado-3',1],['flores-natalinas-105-6',1],
      ['flocos-brancos-75-10',1],['ponteira-estrela-prata-glitter-15',1],['pisca-branco-frio-usb',1],
    ],
  },
  {
    slug:'natal-na-floresta',
    name:'Natal na Floresta',
    description:'Bolas esmeralda, pinhas e azevinho com a luz quente de 20 pequenos globos.',
    alt:'Pinheiro verde com bolas esmeralda, pinhas, azevinho, globos de luz quente e estrela dourada com laço.',
    packages:[
      ['pinheiro-verde-180',1],['bolas-verde-esmeralda-6-24',1],['pinhas-naturais-laco-5',1],
      ['galhos-azevinho-wincy-3',1],['cordao-globos-20-branco-quente-4m',1],['estrela-dourada-laco',1],
    ],
  },
  {
    slug:'noite-azul-esguia',
    name:'Noite Azul Esguia',
    description:'Azul-marinho e prata em um pinheiro de 2,10 m com copa de 65 cm.',
    alt:'Pinheiro alto de copa estreita com bolas azul-marinho e prata, tambores prateados, estrela e luz azul.',
    packages:[
      ['pinheiro-slim-210',1],['bolas-azul-marinho-5-12',1],['bolas-prata-6',1],
      ['mini-tambores-prata-37-6',1],['fio-fada-5-azul',1],['ponteira-estrela-prata-glitter-15',1],
    ],
  },
] as const;

export type ReadyTree = typeof readyTrees[number];
export const readyTreeGroupId = (slug:string) => 'pronta-'+slug;
export const readyTreePath = (slug:string) => '/arvores-prontas/'+slug;
export type ReadyTreeView = 'contents'|'decorated';
export function readyTreeImage(slug:string,size:'card'|'detail',view:ReadyTreeView='contents') {
  const directory=view==='contents'?'conteudo-v1':'estudio-v2';
  return '/images/arvores-prontas/'+directory+'/'+slug+'-'+size+'.webp';
}
export const readyTreeContentsAlt = (look:ReadyTree) => 'Itens do kit '+look.name+'. '+look.packages.map(([sku,packs])=>{
  const entry=variantBySku.get(sku);
  return entry?packs*entry.variant.units+' '+entry.product.name+' ('+entry.variant.label+')':sku;
}).join('; ')+'. Árvore sem decoração e acessórios apresentados separadamente.';

export function resolveReadyTree(look:ReadyTree) {
  let creation:Creation = {...initial,decorations:[],star:null,lights:[]};
  for(const [sku,quantity] of look.packages) {
    const variant = variantBySku.get(sku)?.variant;
    if(!variant)return null;
    for(let i=0;i<quantity;i++) {
      const next = selectVariant(creation,variant);
      if(!next)return null;
      creation = next;
    }
  }
  const {lines,issues} = composition(creation);
  if(issues.length||lines.length!==look.packages.length||
    look.packages.some(([sku,quantity])=>!lines.some(line=>line.sku===sku&&line.quantity===quantity)))return null;
  return {creation,lines,total:subtotal(lines)};
}
