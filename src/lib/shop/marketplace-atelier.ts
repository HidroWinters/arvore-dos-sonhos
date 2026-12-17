import type {Product,ProductPhoto,Variant} from './catalog.ts';

type Supplier = {id:string;sku:string;images:number[];seller:string;cost:number};
type Option = Omit<Variant,'sku'|'price'|'currency'|'cover'|'gallery'>;

const offers:Record<'nebi-lilas'|'global-lilas'|'global-rosa'|'cromus-rose'|'tronco'|'casa'|'festao'|'pinheiro-180'|'pinheiro-90'|'altomex'|'klizz',Supplier>={
  "nebi-lilas": {
    "id": "MLB5800892810",
    "sku": "bolas-nebi-lilas-6-24",
    "images": [
      2,
      5,
      3,
      6
    ],
    "seller": "nebimagazine",
    "cost": 6590,

  },
  "global-lilas": {
    "id": "MLB5427846259",
    "sku": "bolas-global-peroladas-lilas-6-6",
    "images": [
      1,
      2,
      4
    ],
    "seller": "NENGYONGLU",
    "cost": 2899
  },
  "global-rosa": {
    "id": "MLB5427820267",
    "sku": "bolas-global-peroladas-rosa-6-6",
    "images": [
      1,
      2,
      4
    ],
    "seller": "NENGYONGLU",
    "cost": 2899
  },
  "cromus-rose": {
    "id": "MLB5513965463",
    "sku": "bolas-cromus-rose-vazadas-8-6",
    "images": [
      1,
      2,
      3,
      5
    ],
    "seller": "PAJORALES",
    "cost": 5999
  },
  "tronco": {
    "id": "MLB5507346656",
    "sku": "pendente-hera-madeira-8",
    "images": [
      1,
      2,
      3
    ],
    "seller": "HERA MARIA",
    "cost": 3004
  },
  "casa": {
    "id": "MLB7534160748",
    "sku": "casa-fada-verde-musgo-12",
    "images": [
      1,
      5
    ],
    "seller": "12NOVA ERA SHOP",
    "cost": 3600,

  },
  "festao": {
    "id": "MLB4291618921",
    "sku": "festao-global-nevado-8cm-2m",
    "images": [
      1,
      2,
      3,
      6
    ],
    "seller": "KVN e-Shop",
    "cost": 1900,

  },
  "pinheiro-180": {
    "id": "MLB7972070750",
    "sku": "pinheiro-searchupunk-180-1000",
    "images": [
      2,
      3,
      4,
      5,
      6
    ],
    "seller": "OFERTAONLINEMB1",
    "cost": 18900,

  },
  "pinheiro-90": {
    "id": "MLB2852826304",
    "sku": "pinheiro-365-verde-90",
    "images": [
      1,
      2
    ],
    "seller": "365 ONLINE",
    "cost": 3996,

  },
  "altomex": {
    "id": "MLB7662755776",
    "sku": "cordao-altomex-16-amarelo-110",
    "images": [
      2,
      1,
      3
    ],
    "seller": "NEXTBYTESTORE",
    "cost": 6390
  },
  "klizz": {
    "id": "MLB5153241240",
    "sku": "cordao-klizz-transparente-97-127",
    "images": [
      1,
      2,
      3,
      4
    ],
    "seller": "KLIZZ_STORE",
    "cost": 1995,

  }
};

function photo(file:string,source:ProductPhoto['source'],alt:string,credit:string):ProductPhoto {
  const base='/catalog-ml/'+file;
  return {thumbnail:base+'-card.webp',detail:base+'-detail.webp',alt,source,credit};
}

function fromOffer(key:keyof typeof offers,option:Option):Variant {
  const {id,sku,images,seller,cost}=offers[key];
  return {
    ...option,sku,currency:'BRL',price:Math.round(cost*130/100),
    cover:photo('studio/'+sku,'cover',option.label,key==='pinheiro-90'?'Composição a partir da imagem ilustrativa do fornecedor':'Composição a partir da foto do anúncio'),
    gallery:images.map((index,i)=>({...photo(id+'-atelier-'+index,'listing',option.label+' · foto '+(i+1),seller),
      illustrative:key==='pinheiro-90'||undefined})),
  };
}

const hanging='Pendure cada peça pelo encaixe superior em um galho firme.';
const pearlSpecs=(color:string)=>({dimensions:'6 cm de diâmetro por bola.',material:'Plástico com acabamento perolado.',
  package:'6 bolas '+color+'.',setup:hanging});

export const marketplaceAtelier:Product[]=[
  {slug:'bolas-lilas-nebi',name:'Bolas lilás Nebi',finish:'Texturas e relevos em tom lilás',category:'baubles',variants:[
    fromOffer('nebi-lilas',{label:'Lilás · 6 cm',units:24,asset:'ornament:lilacMix',specs:{
      dimensions:'6 cm de diâmetro por bola.',material:'Plástico com acabamentos sortidos.',package:'24 bolas lilás.',setup:hanging,
    }}),
  ]},
  {slug:'bolas-peroladas-global',name:'Bolas peroladas Global',finish:'Superfície lisa com brilho perolado',category:'baubles',variants:[
    fromOffer('global-lilas',{label:'Lilás · 6 cm',units:6,asset:'ornament:violetPearl',specs:pearlSpecs('lilás')}),
    fromOffer('global-rosa',{label:'Rosa · 6 cm',units:6,asset:'ornament:rosePearl',specs:pearlSpecs('rosa')}),
  ]},
  {slug:'bolas-rose-vazadas-cromus',name:'Bolas rosé vazadas Cromus',finish:'Arabescos abertos com acabamento de glitter',category:'baubles',variants:[
    fromOffer('cromus-rose',{label:'Rosé · 8 cm',units:6,asset:'ornament:roseFiligree',specs:{
      dimensions:'8 cm de diâmetro por bola.',material:'Plástico com arabescos vazados e glitter.',
      package:'6 bolas rosé.',setup:hanging,
    }}),
  ]},
  {slug:'pendente-madeira-feliz-natal',name:'Pendente de madeira Feliz Natal',finish:'Disco de madeira natural com gravação',category:'figures',variants:[
    fromOffer('tronco',{label:'Madeira natural · 8 cm',units:1,asset:'ornament:woodDisc',specs:{
      dimensions:'8 cm de diâmetro × cerca de 1 cm de espessura.',material:'Madeira natural e cordão de fibra.',
      package:'1 pendente de madeira com cordão.',setup:hanging,
    }}),
  ]},
  {slug:'casa-de-fada-verde-musgo',name:'Casa de fada verde-musgo',finish:'Telhado em escamas e porta em arco',category:'figures',variants:[
    fromOffer('casa',{label:'Verde-musgo · 12 cm',units:1,asset:'ornament:mossHouse',specs:{
      dimensions:'12 cm de altura × 7 cm de largura.',material:'Plástico verde-musgo, sem iluminação integrada.',
      package:'1 enfeite pendente.',setup:'Passe o cordão por um galho firme e deixe a porta voltada para fora.',
    }}),
  ]},
  {slug:'festao-nevado-global',name:'Festão nevado Global',finish:'Verde-escuro com pontas brancas',category:'figures',variants:[
    fromOffer('festao',{label:'Verde nevado · 2 m',units:1,asset:'garland:tinsel',garlandSpecs:{length:2,diameter:8,color:'#254331',frost:true},specs:{
      dimensions:'2 m de comprimento × 8 cm de diâmetro.',material:'PVC com pontas de efeito nevado.',
      package:'1 festão nevado de 2 m.',setup:'Apoie as pontas em ramos firmes e acomode o festão ao redor da copa.',
    }}),
  ]},
  {slug:'cordao-altomex-16m',name:'Cordão Altomex de 16 m',finish:'LED amarelo e fio transparente',category:'lights',variants:[
    fromOffer('altomex',{label:'Amarelo · 16 m · 110 V',units:1,asset:'lights:warm',
      lightSpecs:{length:16,bulbs:120,wire:'#bdafa0',power:'Tomada 110 V',bulbShape:'capsule'},specs:{
      dimensions:'16 m de fio com aproximadamente 120 LEDs.',material:'LED amarelo, cabo transparente e controlador de oito funções.',
      package:'1 cordão com controlador e conector de extensão, na versão 110 V.',
      setup:'Use em local seco e protegido. Ligue na tomada indicada e selecione o efeito no controlador.',
    }}),
  ]},
  {slug:'cordao-klizz-branco-quente',name:'Cordão Klizz branco quente',finish:'100 LEDs e fio transparente',category:'lights',variants:[
    fromOffer('klizz',{label:'Branco quente · 9,7 m · 127 V',units:1,asset:'lights:warm',
      lightSpecs:{length:9.7,bulbs:100,wire:'#c7c0af',power:'Tomada 127 V',bulbShape:'capsule'},specs:{
      dimensions:'9,7 m de fio, conforme a ficha técnica, com 100 LEDs.',material:'LED branco quente e cabo plástico transparente.',
      package:'1 cordão de 127 V com controlador de oito modos.',setup:'Distribua pelos galhos e ligue em tomada de 127 V, em local seco.',
    }}),
  ]},
  {slug:'pinheiro-compacto-verde-365',name:'Pinheiro compacto verde 365',finish:'Copa leve com 90 galhos e suporte plástico',category:'trees',variants:[
    fromOffer('pinheiro-90',{label:'Verde · 90 cm · 90 galhos',units:1,asset:'tree:compactGreen',height:90,specs:{
      dimensions:'90 cm de altura, com 90 galhos.',material:'PVC e ferro, com suporte de plástico.',
      package:'1 pinheiro com suporte. Enfeites e luzes vendidos separadamente.',setup:'Encaixe o suporte e abra os ramos em torno do tronco.',
    }}),
  ]},
  {slug:'pinheiro-verde-searchupunk',name:'Pinheiro verde Searchupunk',finish:'Copa cheia com 1.000 galhos e base metálica',category:'trees',variants:[
    fromOffer('pinheiro-180',{label:'Verde · 180 cm · 1.000 galhos',units:1,asset:'tree:fullGreen',height:180,specs:{
      dimensions:'180 cm de altura, com 1.000 galhos.',material:'Folhagem em PVC e plástico, com base metálica.',
      package:'1 pinheiro desmontável com suporte. Enfeites e luzes vendidos separadamente.',
      setup:'Abra o suporte, encaixe as seções e distribua os galhos de baixo para cima.',
    }}),
  ]},
];
