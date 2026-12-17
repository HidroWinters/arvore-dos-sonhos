import type {Category,Product,ProductPhoto,Variant} from './catalog.ts';

type Offer = Omit<Variant,'price'|'currency'|'units'|'cover'|'gallery'> & {
  slug:string;name:string;finish:string;category:Category;id:string;seller:string;cost:number;
  images:number[];studio?:boolean;
};

function photo(file:string,source:ProductPhoto['source'],alt:string,credit?:string):ProductPhoto {
  return {thumbnail:'/catalog-ml/'+file+'-card.webp',detail:'/catalog-ml/'+file+'-detail.webp',source,alt,credit};
}

function family(offer:Offer):Product {
  const {slug,name,finish,category,id,seller,cost,images,studio,...variant}=offer;
  return {slug,name,finish,category,variants:[{
    ...variant,currency:'BRL',units:1,price:Math.round(cost*130/100),
    cover:photo('cover-'+variant.sku,'cover',name+' · '+variant.label,studio?'Composição a partir da foto do anúncio':seller),
    gallery:images.map((image,index)=>photo(id+'-'+image,'listing',name+' · foto '+(index+1)+' do anúncio',seller)),
  }]};
}

export const marketplaceCords:Product[] = [
  family({
    slug:'pinheiro-verde-ex-decor',name:'Pinheiro verde EX Decor',finish:'Copa estreita com 120 galhos',category:'trees',
    sku:'pinheiro-ex-decor-verde-120',label:'Verde · 120 cm',asset:'tree:fir120',height:120,
    id:'MLB2787895385',seller:'EX Decor',cost:3430,images:[2,3,4,5,1],
    specs:{dimensions:'120 cm de altura × 50 cm de largura máxima.',material:'Folhagem de PVC, estrutura de aço e suporte plástico.',
      package:'1 pinheiro com suporte. Enfeites e luzes vendidos separadamente.',
      setup:'Encaixe o suporte e abra os galhos de baixo para cima.'},
  }),
  family({
    slug:'pinheiro-nevado-tippi',name:'Pinheiro nevado Tippi',finish:'1.150 galhos com pontas nevadas',category:'trees',
    sku:'pinheiro-tippi-nevado-210',label:'Nevado · 210 cm',asset:'tree:tippiSnow',height:210,
    id:'MLB5652667540',seller:'Kizumba',cost:49990,images:[4,5,2,7,6],studio:true,
    specs:{dimensions:'210 cm de altura × 100 cm de largura máxima. Suporte de 55 cm.',
      material:'Galhos de PVC nevado, estrutura e suporte metálicos.',
      package:'1 pinheiro nevado com suporte metálico. Enfeites e luzes vendidos separadamente.',
      setup:'Abra o suporte em uma superfície firme, encaixe as seções e abra os galhos de baixo para cima.'},
  }),
  family({
    slug:'cordao-v8-200-leds',name:'Cordão V8 de 200 LEDs',finish:'Branco quente com fio transparente para uso interno',category:'lights',
    sku:'cordao-v8-transparente-20m-110v',label:'Branco quente · Fio transparente · 110 V',asset:'lights:warm',
    id:'MLB4249894927',seller:'LOJAS MOULON',cost:5399,images:[1,2,6,8,9],studio:true,
    steadyOnly:true,lightSpecs:{length:20,bulbs:200,wire:'#c3b6a4',power:'Tomada 110 V'},
    specs:{dimensions:'20 m de fio com 200 LEDs.',material:'LED branco quente e cabo transparente.',
      package:'1 cordão de 20 m com conector, na versão 110 V.',
      setup:'Para ambientes internos. Use somente a tensão indicada na variante e mantenha o cordão longe da umidade.'},
  }),
  family({
    slug:'festao-global-felpudo',name:'Festão felpudo Global',finish:'Ramos flexíveis verde-escuros',category:'figures',
    sku:'festao-global-verde-escuro-2m',label:'Verde-escuro F079 · 2 m',asset:'garland:tinsel',
    id:'MLB4138708820',seller:'HRBAZARIMPORTADOS',cost:1729,images:[1,3],
    garlandSpecs:{length:2,diameter:7,color:'#254333'},
    specs:{dimensions:'2 m de comprimento × 7 cm de largura.',material:'95% plástico e 5% metal.',
      package:'1 festão verde-escuro de 2 m.',
      setup:'Distribua o festão pelos galhos e apoie as pontas em ramos firmes.'},
  }),
  family({
    slug:'cordao-contas-douradas',name:'Cordão de contas douradas',finish:'Contas de 6 mm com acabamento brilhante',category:'figures',
    sku:'contas-secullus-dourado-5m',label:'Dourado · 5 m',asset:'garland:beads',
    id:'MLB4293923223',seller:"Sécullu'S Bijoux",cost:3100,images:[2,4,6,7],
    garlandSpecs:{length:5,diameter:.6,color:'#cda644',metallic:true},
    specs:{dimensions:'5 m de comprimento. Contas de 6 mm.',material:'Plástico ABS com acabamento dourado brilhante.',
      package:'1 cordão de contas de 5 m.',setup:'Passe o cordão sobre os galhos e acomode as voltas sem esticar o fio.'},
  }),
  family({
    slug:'neve-decorativa-rio-master',name:'Neve decorativa Rio Master',finish:'Flocos soltos para a base da árvore',category:'figures',
    sku:'neve-rio-master-50g',label:'Branco · 50 g',asset:'snow:flakes',
    id:'MLB2726546999',seller:'FJ Commerce',cost:2190,images:[3,1,2,4,10],studio:true,
    specs:{dimensions:'Pacote de 50 g. Embalagem de 18 × 11 × 2 cm.',material:'Flocos de plástico branco.',
      package:'1 pacote de flocos decorativos de 50 g.',setup:'Espalhe uma camada leve no chão ou sobre uma superfície seca junto à base.'},
  }),
  family({
    slug:'ponteira-estrela-aramada-dourada',name:'Ponteira estrela aramada',finish:'Fios dourados radiantes com glitter',category:'stars',
    sku:'ponteira-10util-aramada-dourada-24',label:'Dourado · 24 cm',asset:'star:wireGold',
    id:'MLB5082671604',seller:'10UTIL',cost:3098,images:[1,2,7,4],studio:true,
    specs:{dimensions:'24 cm de altura × 19 cm de largura.',material:'Plástico e metal com acabamento dourado e glitter.',
      package:'1 ponteira com encaixe em espiral.',setup:'Encaixe a espiral no ramo central do topo e alinhe a estrela.'},
  }),
];
