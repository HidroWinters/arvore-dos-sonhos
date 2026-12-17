import type {Asset,Category,Product,ProductPhoto,ProductSpecs,Variant} from './catalog.ts';

type Offer = {
  id:string;
  seller:string;
  sku:string;
  label:string;
  cost:number;
  retailPrice?:number;
  units:number;
  asset:Asset;
  specs:ProductSpecs;
  images:number[];
  coverImage?:number;
  height?:number;
  baseDiameter?:number;
  lightBehavior?:Variant['lightBehavior'];
};

function family(slug:string,name:string,finish:string,category:Category,...offers:Offer[]):Product {
  return {slug,name,finish,category,variants:offers.map(offer=>{
    const {id,seller,sku,label,cost,retailPrice,units,asset,specs,images,coverImage,height,baseDiameter,lightBehavior}=offer;
    function photo(file:string,source:ProductPhoto['source'],alt:string):ProductPhoto {
      return {thumbnail:`/catalog-ml/${file}-card.webp`,detail:`/catalog-ml/${file}-detail.webp`,alt,source};
    }
    return {
      sku,label,price:retailPrice??Math.round(cost*130/100),units,asset,specs,currency:'BRL',height,baseDiameter,lightBehavior,
      cover:photo(coverImage?`${id}-${coverImage}`:`cover-${sku}`,'cover',name+' · '+label),
      gallery:images.map((image,index)=>({
        ...photo(`${id}-${image}`,'listing',name+' · foto '+(index+1)+' do anúncio'),
        credit:seller,
      })),
    };
  })};
}

export const marketplaceExpansion:Product[] = [
  family('pinheiro-branco-rio-master','Pinheiro branco Rio Master','Copa inteiramente branca com 220 galhos','trees',{
    id:'3923005557',seller:'SEULARONLINE01',sku:'pinheiro-branco-150-220',label:'Branco · 150 cm',cost:7044,units:1,
    asset:'tree:white',height:150,images:[4,6,1,2,3,5],
    specs:{dimensions:'150 cm de altura × 70 cm de largura máxima.',material:'Folhagem de PVC e estrutura metálica.',
      package:'1 pinheiro branco com suporte. Enfeites e luzes vendidos separadamente.',setup:'Encaixe o suporte e abra os galhos da base em direção à copa.'},
  }),
  family('pinheiro-de-mesa-juta-luxor','Pinheiro de mesa Luxor','Folhagem verde com base revestida de juta','trees',{
    id:'5540182705',seller:'lmmlmm',sku:'pinheiro-luxor-juta-60',label:'Verde · 60 cm',cost:5990,units:1,
    asset:'tree:burlap',height:60,coverImage:1,images:[1,2,3,4,5,6],
    specs:{dimensions:'60 cm de altura.',material:'Folhagem artificial verde e base revestida de juta.',
      package:'1 mini pinheiro Luxor com base revestida. Enfeites e luzes vendidos separadamente.',setup:'Apoie em uma superfície firme e abra os ramos com cuidado.'},
  }),
  family('pinheiro-denso-luvinco','Pinheiro denso LuvinCo','Copa verde com 1.500 galhos e base de metal','trees',{
    id:'4090581659',seller:'LuvinCo',sku:'pinheiro-denso-luvinco-240',label:'Verde · 240 cm',cost:72488,retailPrice:59990,units:1,
    asset:'tree:dense',height:240,coverImage:1,images:[1,3,4,5,6],
    specs:{dimensions:'240 cm de altura × 145 cm de largura máxima.',material:'PVC, estrutura e base metálicas.',
      package:'1 pinheiro com base de metal e manual de montagem. Enfeites vendidos separadamente.',setup:'Monte as seções conforme o manual e abra os galhos dobráveis.'},
  }),
  family('bolas-verde-esmeralda','Bolas verde-esmeralda','Verde espelhado, com superfície lisa','baubles',{
    id:'3367121921',seller:'LIANQINGLANLIAN',sku:'bolas-verde-esmeralda-6-24',label:'Verde brilhante · 6 cm',cost:5132,units:24,
    asset:'ornament:emeraldBalls',coverImage:1,images:[1,2,3,4,5,6],
    specs:{dimensions:'6 cm de diâmetro por bola.',material:'Plástico com acabamento brilhante.',
      package:'24 bolas verdes.',setup:'Pendure pelos cordões e distribua as bolas entre os galhos.'},
  }),
  family('bolas-natalinas-5cm','Bolas natalinas de 5 cm','Acabamentos fosco, brilhante e com glitter','baubles',{
    id:'7933759346',seller:'sbsecommerce',sku:'bolas-azul-marinho-5-12',label:'Azul-marinho · 5 cm',cost:2390,units:12,
    asset:'ornament:navyBalls',coverImage:1,images:[1,2,3],
    specs:{dimensions:'5 cm de diâmetro por bola.',material:'Plástico.',
      package:'12 bolas azul-marinho: 4 foscas, 4 brilhantes e 4 com glitter.',setup:'Pendure pelas argolas superiores e intercale os acabamentos.'},
  },{
    id:'5506585069',seller:'sbsecommerce',sku:'bolas-vinho-5-12',label:'Vinho · 5 cm',cost:2390,units:12,
    asset:'ornament:wineBalls',coverImage:1,images:[1,2,3],
    specs:{dimensions:'5 cm de diâmetro por bola.',material:'Plástico.',
      package:'12 bolas vinho: 4 foscas, 4 brilhantes e 4 com glitter.',setup:'Pendure pelas argolas superiores e intercale os acabamentos.'},
  },{
    id:'5506585067',seller:'sbsecommerce',sku:'bolas-vermelhas-5-12',label:'Vermelho · 5 cm',cost:2390,units:12,
    asset:'ornament:crimsonBalls',coverImage:1,images:[1,2,3],
    specs:{dimensions:'5 cm de diâmetro por bola.',material:'Plástico.',
      package:'12 bolas vermelhas: 4 foscas, 4 brilhantes e 4 com glitter.',setup:'Pendure pelas argolas superiores e intercale os acabamentos.'},
  }),
  family('bolas-aveludadas','Bolas aveludadas','Marrom com revestimento de toque macio','baubles',{
    id:'7882218718',seller:'ALFABAY',sku:'bolas-aveludadas-marrom-8-4',label:'Marrom · 8 cm',cost:4499,units:4,
    asset:'ornament:velvetBalls',images:[3,1,2,4],
    specs:{dimensions:'8 cm de diâmetro por bola.',material:'Plástico com acabamento de camurça.',
      package:'4 bolas marrons aveludadas.',setup:'Use a alça para suspender cada peça em um galho firme.'},
  }),
  family('bolas-de-vidro-irisado','Bolas de vidro irisado','Vidro transparente com reflexos furta-cor','baubles',{
    id:'3907532293',seller:'Vaz Martins',sku:'bolas-vidro-irisado-3',label:'Irisado · 6, 8 e 10 cm',cost:5990,units:3,
    asset:'ornament:irisBalls',coverImage:1,images:[1,2,3],
    specs:{dimensions:'Uma bola de 6 cm, uma de 8 cm e uma de 10 cm.',material:'Vidro irisado.',
      package:'3 bolas, uma de cada diâmetro.',setup:'Manuseie pelo corpo e pendure em galhos firmes. Guarde as peças na proteção individual.'},
  }),
  family('bengalas-com-laco','Bengalas com laço','Listras vermelhas e brancas com laço natalino','figures',{
    id:'3782114843',seller:'LIANQINGLANLIAN',sku:'bengalas-vermelhas-laco-7-24',label:'Vermelho · 7 cm',cost:3390,units:24,
    asset:'ornament:candyCane',coverImage:1,images:[1,3,4,5,6],
    specs:{dimensions:'7 cm de altura por bengala.',material:'Plástico com detalhe de laço.',
      package:'24 bengalas decorativas.',setup:'Pendure pelo gancho e deixe os laços voltados para fora.'},
  }),
  family('mini-presentes-metalizados','Mini presentes metalizados','Caixinhas sortidas com fitas e cordões','figures',{
    id:'5407044197',seller:'JOEKIDS BRINQUEDOS',sku:'mini-presentes-art-3-12',label:'Quatro cores · 3 cm',cost:1199,units:12,
    asset:'ornament:miniGift',coverImage:1,images:[1,2,3,4,5],
    specs:{dimensions:'Aproximadamente 3 × 3 × 3 cm por caixinha.',material:'Espuma e plástico com acabamento metalizado.',
      package:'12 mini presentes em prata, verde, dourado e vermelho.',setup:'Passe os cordões pelos galhos e distribua as quatro cores pela copa.'},
  }),
  family('mini-tambores-prateados','Mini tambores prateados','Cilindros prateados com reflexos furta-cor','figures',{
    id:'2817221450',seller:'TRE_LEVE IMPORTS',sku:'mini-tambores-prata-37-6',label:'Prata · 3,7 cm',cost:1475,units:6,
    asset:'ornament:miniDrum',images:[5,1,2,3,4],
    specs:{dimensions:'3,7 × 3,7 × 3,7 cm por tambor.',material:'Plástico com acabamento metalizado.',
      package:'6 mini tambores prateados.',setup:'Pendure cada tambor pelo cordão de suspensão.'},
  }),
  family('boneco-de-gengibre','Boneco de gengibre','Crochê, roupa vermelha e bordados brancos','figures',{
    id:'7834551930',seller:'Portal12Brinquedos',sku:'boneco-gengibre-15',label:'Vermelho · 15 cm',cost:2824,units:1,
    asset:'ornament:gingerbread',images:[5,3,4,1,6],
    specs:{dimensions:'Aproximadamente 15 cm de altura × 10 cm de largura.',material:'Tecido, crochê e roupa de toque aveludado.',
      package:'1 pendente. O desenho da roupa pode variar conforme o estoque do fornecedor.',setup:'Use o laço para pendurar, deixando o rosto voltado para fora.'},
  }),
  family('renas-douradas','Renas douradas','Silhuetas de renas saltando, com acabamento dourado','figures',{
    id:'3857105883',seller:'PRESENTES LX',sku:'renas-douradas-65-12',label:'Dourado · 6,5 cm',cost:1710,units:12,
    asset:'ornament:reindeer',coverImage:1,images:[1,2,3,4],
    specs:{dimensions:'6,5 cm de altura × 6 cm de largura por rena.',material:'Plástico com acabamento dourado.',
      package:'12 renas douradas.',setup:'Pendure pelas alças nas pontas dos galhos.'},
  }),
  family('gotas-espiraladas','Gotas espiraladas','Verde e vermelho em quatro desenhos de relevo','figures',{
    id:'5517281821',seller:'AELIVS',sku:'gotas-espiraladas-verde-vermelho-17-4',label:'Verde e vermelho · 17 cm',cost:4749,units:4,
    asset:'ornament:spiralDrop',coverImage:1,images:[1,2,3,4,5,6],
    specs:{dimensions:'17 cm de altura e até 4 cm de diâmetro por peça.',material:'PLA de impressão 3D com brilho e duas cores.',
      package:'4 gotas, uma por desenho, com cordões dourados.',setup:'Use os cordões para deixar as gotas livres abaixo dos galhos.'},
  }),
  family('saia-natalina-estampada','Saia natalina estampada','Vermelho com personagens na neve e borda dourada','figures',{
    id:'5922299740',seller:'Machine Pepper',sku:'saia-natalina-familia-noel-90',label:'Família Noel · 90 cm',cost:4558,units:1,
    asset:'base:printed',baseDiameter:90,images:[1,2,3,5,6],
    specs:{dimensions:'90 cm de diâmetro e abertura central de cerca de 10 cm.',material:'Poliéster com borda dourada.',
      package:'1 saia estampada para a base da árvore.',setup:'Abra a fenda lateral, envolva o tronco e acomode a saia sobre o suporte.'},
  }),
  family('ponteira-estrela-prateada','Estrela prateada com glitter','Cinco pontas facetadas e acabamento cintilante','stars',{
    id:'3518422283',seller:'EX Decor',sku:'ponteira-estrela-prata-glitter-15',label:'Prata · 15 cm',cost:1900,units:1,
    asset:'star:silverGlitter',coverImage:1,images:[1,2,3],
    specs:{dimensions:'15 × 15 cm.',material:'Plástico com glitter prateado.',
      package:'1 estrela prateada com encaixe.',setup:'Apoie o encaixe no ramo principal do topo.'},
  }),
  family('ponteira-anjo-de-natal','Anjo de Natal','Vestido vinho e verde com asas de penas','stars',{
    id:'7861806750',seller:'variedades-sofisticadas',sku:'ponteira-anjo-vermelho-verde-17',label:'Vermelho e verde · 17 cm',cost:7565,units:1,
    asset:'star:angel',images:[2,1],
    specs:{dimensions:'17 × 10 × 10 cm.',material:'Tecido e penas.',
      package:'1 anjo para o topo da árvore.',setup:'Acomode a abertura inferior sobre o ramo do topo e ajuste o vestido.'},
  }),
  family('ponteira-estrela-led','Estrela de LED multicolorida','Ponteira translúcida com luzes coloridas intermitentes','stars',{
    id:'2929140508',seller:'nbt store',sku:'ponteira-estrela-led-colorida-24-110v',label:'Colorida · 24 cm · 110 V',cost:3649,units:1,
    asset:'star:illuminated',coverImage:3,images:[3,2,4,5],
    specs:{dimensions:'24 cm de altura.',material:'PVC, cobre e LEDs coloridos.',
      package:'1 estrela com luz e 1 apoiador.',setup:'Encaixe o apoiador no topo e use uma tomada de 110 V.'},
  }),
  family('cordao-globos-led','Cordão de globos LED','20 esferas texturizadas com luz branco quente','lights',{
    id:'7723843116',seller:'Louis Riel Acustico',sku:'cordao-globos-20-branco-quente-4m',label:'Branco quente · 4 m · Bivolt',cost:3599,units:1,
    asset:'lights:globes',lightBehavior:'flash',images:[1,2,3,4,5],
    specs:{dimensions:'4 m de fio com 20 globos.',material:'Globos texturizados, LEDs e fio transparente.',
      package:'1 cordão branco quente de 20 LEDs, bivolt 127/220 V.',setup:'Distribua o cordão nos galhos, mantendo as conexões protegidas de umidade.'},
  }),
  family('pisca-multicolor-com-efeitos','Pisca-pisca multicolor com efeitos','100 LEDs coloridos com oito funções','lights',{
    id:'1698299161',seller:'AMBIENTILAR',sku:'pisca-multicolor-100-10m-127v',label:'Colorido · 10 m · 127 V',cost:2500,units:1,
    asset:'lights:effects',images:[3],
    specs:{dimensions:'10 m de comprimento, com 100 LEDs.',material:'LEDs coloridos e fio transparente.',
      package:'1 cordão de 127 V com caixa de controle de oito funções.',setup:'Use em ambiente interno, ligue na tomada de 127 V e selecione um efeito no controlador.'},
  }),
  family('pisca-branco-quente-fio-verde','Pisca branco quente com fio verde','100 LEDs branco quente com conector para extensão','lights',{
    id:'5118330836',seller:'WEB STORE5',sku:'pisca-quente-fio-verde-100-9m-220v',label:'Branco quente · 9 m · 220 V',cost:1777,units:1,
    asset:'lights:greenWire',images:[1,2,3,4],
    specs:{dimensions:'9 m de fio com 100 LEDs.',material:'LEDs branco quente, fio verde e caixa de controle.',
      package:'1 cordão de 220 V com conector extensivo e oito funções.',setup:'Distribua o fio nos galhos e use o controlador em uma tomada de 220 V.'},
  }),
];
