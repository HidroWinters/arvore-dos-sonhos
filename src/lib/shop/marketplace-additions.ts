import type {Product,ProductPhoto} from './catalog.ts';

function listingGallery(sku:string,label:string,seller:string,images:number[]):ProductPhoto[] {
  return images.map((image,index)=>({
    thumbnail:`/catalog-ml/${sku}-${image}-card.webp`,
    detail:`/catalog-ml/${sku}-${image}-detail.webp`,
    alt:`${label} · foto ${index+1} do anúncio`,
    source:'listing',
    credit:seller,
  }));
}

export const marketplaceAdditions:Product[] = [
  {
    slug:"pinheiro-de-mesa", name:"Pinheiro de mesa",
    finish:"Verde tradicional, com 40 galhos e base plástica", category:"trees",
    variants:[
      {
        sku:"pinheiro-mesa-60", label:"60 cm · 40 galhos", price:3767, units:1, currency:'BRL',
        asset:'tree:table',height:60,
        specs:{
          dimensions:"60 cm de altura e 32 cm de largura máxima.",
          material:"Folhagem de PVC, estrutura de metal e base plástica.",
          package:"1 árvore com base. Enfeites vendidos separadamente.",
          setup:"Encaixe a base e abra os ramos de baixo para cima.",
        },
        gallery:listingGallery("pinheiro-mesa-60","60 cm · 40 galhos","NOTA10STORE",[6, 2, 1, 3, 4, 5, 7, 8]),
      },
    ],
  },
  {
    slug:"pinheiro-nevado-compacto", name:"Pinheiro nevado compacto",
    finish:"Pontas nevadas em uma copa de 70 galhos", category:"trees",
    variants:[
      {
        sku:"pinheiro-compacto-nevado-90", label:"90 cm · 70 galhos", price:6889, units:1, currency:'BRL',
        asset:'tree:tableSnow',height:90,
        specs:{
          dimensions:"90 cm de altura e 45 cm de largura máxima.",
          material:"PVC, plástico e metal. Base plástica.",
          package:"1 árvore desmontável com base. Luzes e enfeites vendidos separadamente.",
          setup:"Encaixe os pés e abra os galhos até distribuir a folhagem.",
        },
        gallery:listingGallery("pinheiro-compacto-nevado-90","90 cm · 70 galhos","ZOHAR",[3, 1, 2, 4, 5, 6, 7]),
      },
    ],
  },
  {
    slug:"bolas-classicas-6cm", name:"Bolas clássicas de 6 cm",
    finish:"Quatro acabamentos em cada pacote de 24", category:"baubles",
    variants:[
      {
        sku:"bolas-classicas-6-vermelho-24", label:"Vermelho · 6 cm", price:5199, units:24, currency:'BRL',
        asset:"ornament:redSmall",
        specs:{
          dimensions:"6 cm de diâmetro por bola.",
          material:"Plástico. Acabamentos liso brilhante, fosco, canelado e com glitter.",
          package:"24 bolas vermelhas em acabamentos variados.",
          setup:"Pendure pelos suportes nos galhos e distribua as peças entre as camadas da árvore.",
        },
        gallery:listingGallery("bolas-classicas-6-vermelho-24","Vermelho · 6 cm","JM20260817155227619",[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
      },
      {
        sku:"bolas-classicas-6-dourado-24", label:"Dourado · 6 cm", price:5979, units:24, currency:'BRL',
        asset:"ornament:goldSmall",
        specs:{
          dimensions:"6 cm de diâmetro por bola.",
          material:"Plástico. Acabamentos liso brilhante, fosco, canelado e com glitter.",
          package:"24 bolas douradas em acabamentos variados.",
          setup:"Pendure pelos suportes nos galhos e distribua as peças entre as camadas da árvore.",
        },
        gallery:listingGallery("bolas-classicas-6-dourado-24","Dourado · 6 cm","JM20260817155227619",[1, 3, 4, 5, 6, 7, 8, 9, 10]),
      },
    ],
  },
  {
    slug:"bolas-grandes-8cm", name:"Bolas grandes de 8 cm",
    finish:"Foscas, brilhantes e com glitter em um kit de seis", category:"baubles",
    variants:[
      {
        sku:"bolas-vermelhas-8-6", label:"Vermelho · 8 cm", price:4156, units:6, currency:'BRL',
        asset:"ornament:redKit",
        specs:{
          dimensions:"8 cm de diâmetro por bola.",
          material:"Polipropileno fosco, brilhante e com glitter.",
          package:"6 bolas vermelhas: 2 foscas, 2 brilhantes e 2 com glitter.",
          setup:"Pendure pelos suportes nos galhos e distribua as peças entre as camadas da árvore.",
        },
        gallery:listingGallery("bolas-vermelhas-8-6","Vermelho · 8 cm","GRALEX IMPORTAÇÃO E COMÉRCIO",[6, 1, 2, 3, 4, 5, 7, 8]),
      },
      {
        sku:"bolas-douradas-8-6", label:"Dourado · 8 cm", price:4156, units:6, currency:'BRL',
        asset:"ornament:goldKit",
        specs:{
          dimensions:"8 cm de diâmetro por bola.",
          material:"Polipropileno fosco, brilhante e com glitter.",
          package:"6 bolas douradas: 2 foscas, 2 brilhantes e 2 com glitter.",
          setup:"Pendure pelos suportes nos galhos e distribua as peças entre as camadas da árvore.",
        },
        gallery:listingGallery("bolas-douradas-8-6","Dourado · 8 cm","GRALEX IMPORTAÇÃO E COMÉRCIO",[1, 2, 3, 4, 5, 6, 7]),
      },
    ],
  },
  {
    slug:"bolas-peroladas-champanhe", name:"Bolas peroladas champanhe",
    finish:"Três desenhos com pérolas, trama e pedrarias", category:"baubles",
    variants:[
      {
        sku:"bolas-peroladas-8-9", label:"Branco champanhe · 8 cm", price:17653, units:9, currency:'BRL',
        asset:"ornament:champagnePearls",
        specs:{
          dimensions:"8 cm de diâmetro por bola.",
          material:"Poliéster e isopor com texturas e aplicações.",
          package:"9 bolas em três desenhos.",
          setup:"Pendure pelos suportes nos galhos e distribua as peças entre as camadas da árvore.",
        },
        gallery:listingGallery("bolas-peroladas-8-9","Branco champanhe · 8 cm","Tchê Online",[2, 1, 3, 4, 5, 6, 7]),
      },
    ],
  },
  {
    slug:"bolas-champanhe-circus", name:"Bolas champanhe Circus",
    finish:"Faixas claras, glitter e brilho espelhado", category:"baubles",
    variants:[
      {
        sku:"bolas-circus-champanhe-6", label:"Dourado champanhe · 6 cm", price:2824, units:6, currency:'BRL',
        asset:"ornament:circusGold",
        specs:{
          dimensions:"6 cm de diâmetro por bola.",
          material:"Acabamentos variados com faixas texturizadas, glitter e superfícies metalizadas.",
          package:"6 bolas com cordões para pendurar.",
          setup:"Pendure pelos suportes nos galhos e distribua as peças entre as camadas da árvore.",
        },
        gallery:listingGallery("bolas-circus-champanhe-6","Dourado champanhe · 6 cm","Synarkeia",[1, 2, 3, 4, 5, 6, 7]),
      },
    ],
  },
  {
    slug:"fio-de-fada-5m", name:"Fio de fada de 5 m",
    finish:"50 micro LEDs com alimentação USB ou pilhas", category:"lights",
    variants:[
      {
        sku:"fio-fada-5-branco-quente", label:"Branco quente · 5 m", price:3379, units:1, currency:'BRL',
        asset:"lights:warm", steadyOnly:true,
        specs:{
          dimensions:"5 m com 50 LEDs espaçados em cerca de 10 cm.",
          material:"Micro LEDs branco quente em fio metálico flexível.",
          package:"1 cordão com entrada USB e compartimento para pilhas. Pilhas vendidas separadamente.",
          setup:"Distribua o fio pelos galhos e alimente via USB ou com pilhas AA.",
        },
        gallery:listingGallery("fio-fada-5-branco-quente","Branco quente · 5 m","REAL FORTE",[1, 3, 4]),
      },
      {
        sku:"fio-fada-5-branco-frio", label:"Branco frio · 5 m", price:1950, units:1, currency:'BRL',
        asset:"lights:cool", steadyOnly:true,
        specs:{
          dimensions:"5 m com 50 LEDs.",
          material:"Micro LEDs branco frio em fio metálico flexível.",
          package:"1 cordão com entrada USB e compartimento para pilhas. Pilhas vendidas separadamente.",
          setup:"Distribua o fio pelos galhos e alimente via USB ou com pilhas AA.",
        },
        gallery:listingGallery("fio-fada-5-branco-frio","Branco frio · 5 m","SJVARIEDADESDML",[3, 2, 1]),
      },
      {
        sku:"fio-fada-5-azul", label:"Azul · 5 m", price:1950, units:1, currency:'BRL',
        asset:"lights:ice", steadyOnly:true,
        specs:{
          dimensions:"5 m com 50 LEDs.",
          material:"Micro LEDs azuis em fio metálico flexível.",
          package:"1 cordão com entrada USB e compartimento para pilhas. Pilhas vendidas separadamente.",
          setup:"Distribua o fio pelos galhos e alimente via USB ou com pilhas AA.",
        },
        gallery:listingGallery("fio-fada-5-azul","Azul · 5 m","SJVARIEDADESDML",[1]),
      },
      {
        sku:"fio-fada-5-multicolor", label:"Multicolor · 5 m", price:2509, units:1, currency:'BRL',
        asset:"lights:multicolor", steadyOnly:true,
        specs:{
          dimensions:"5 m com 50 LEDs.",
          material:"Micro LEDs multicolor em fio metálico flexível.",
          package:"1 cordão com entrada USB e compartimento para pilhas. Pilhas vendidas separadamente.",
          setup:"Distribua o fio pelos galhos e alimente via USB ou com pilhas AA.",
        },
        gallery:listingGallery("fio-fada-5-multicolor","Multicolor · 5 m","Henrylux",[2, 1, 3]),
      },
    ],
  },
  {
    slug:"fio-de-fada-10m", name:"Fio de fada de 10 m",
    finish:"100 micro LEDs em amarelo quente contínuo", category:"lights",
    variants:[
      {
        sku:"fio-fada-10-amarelo", label:"Amarelo quente · 10 m", price:2622, units:1, currency:'BRL',
        asset:"lights:warm", steadyOnly:true,
        specs:{
          dimensions:"10 m com 100 LEDs.",
          material:"Fio flexível com LEDs de luz quente fixa.",
          package:"1 cordão com alimentação por USB ou pilhas AA.",
          setup:"Distribua o fio pelos galhos e alimente via USB ou com pilhas AA.",
        },
        gallery:listingGallery("fio-fada-10-amarelo","Amarelo quente · 10 m","SHOPTHIS",[1, 2, 3, 4, 5, 6, 7]),
      },
    ],
  },
  {
    slug:"estrela-vermelha-com-laco", name:"Estrela vermelha com laço",
    finish:"Ponteira vazada de 18 cm com glitter", category:"stars",
    variants:[
      {
        sku:"estrela-vermelha-laco-18", label:"Vermelho e dourado · 18 cm", price:2275, units:1, currency:'BRL',
        asset:"star:redRibbon",
        specs:{
          dimensions:"18 cm de altura e 18 cm de largura.",
          material:"Plástico vermelho com glitter e laço dourado.",
          package:"1 ponteira estrela com laço.",
          setup:"Encaixe a ponteira no ramo central, no topo da árvore.",
        },
        gallery:listingGallery("estrela-vermelha-laco-18","Vermelho e dourado · 18 cm","marcelo",[1, 3, 4, 2]),
      },
    ],
  },
  {
    slug:"pinhas-naturais-com-laco", name:"Pinhas naturais com laço",
    finish:"Cinco pendentes com laço vermelho", category:"figures",
    variants:[
      {
        sku:"pinhas-naturais-laco-5", label:"Laço vermelho · 5 unidades", price:4537, units:5, currency:'BRL',
        asset:"ornament:pinecone",
        specs:{
          dimensions:"Peças naturais, com dimensões que podem variar.",
          material:"Pinha natural com laço vermelho.",
          package:"5 pinhas decorativas com laço.",
          setup:"Pendure pelos laços de fixação ou use em arranjos.",
        },
        gallery:listingGallery("pinhas-naturais-laco-5","Laço vermelho · 5 unidades","FRANCIELLYFFELIX",[1, 2]),
      },
    ],
  },
  {
    slug:"laco-vinho-com-glitter", name:"Laço vinho com glitter",
    finish:"Dois tamanhos de laço pronto com paetês", category:"figures",
    variants:[
      {
        sku:"laco-vinho-25x30", label:"25 × 30 cm · Vinho", price:5199, units:1, currency:'BRL',
        asset:"ornament:wineBow",
        specs:{
          dimensions:"25 cm de altura e 30 cm de largura.",
          material:"Material sintético com glitter e paetês.",
          package:"1 laço vinho pronto.",
          setup:"Prenda o laço a um galho firme ou use em um arranjo.",
        },
        gallery:listingGallery("laco-vinho-25x30","25 × 30 cm · Vinho","ALFABAY",[4, 1, 2, 3]),
      },
      {
        sku:"laco-vinho-35x40", label:"35 × 40 cm · Vinho", price:7149, units:1, currency:'BRL',
        asset:"ornament:wineBowLarge",
        specs:{
          dimensions:"35 cm de altura e 40 cm de largura.",
          material:"Material sintético com glitter e paetês.",
          package:"1 laço vinho pronto.",
          setup:"Prenda o laço a um galho firme ou use em um arranjo.",
        },
        gallery:listingGallery("laco-vinho-35x40","35 × 40 cm · Vinho","ALFABAY",[4, 1, 2, 3]),
      },
    ],
  },
  {
    slug:"saia-de-pelucia-branca", name:"Saia de pelúcia branca",
    finish:"Pelúcia de pelo alto com fechamento em velcro", category:"figures",
    variants:[
      {
        sku:"saia-pelucia-branca-90", label:"Branca · 90 cm", price:9329, units:1, currency:'BRL',
        asset:"base:plush",
        specs:{
          dimensions:"90 cm de diâmetro. Pelo de 5 a 6 cm de altura.",
          material:"Pelúcia branca de pelo alto com fecho de velcro.",
          package:"1 saia de árvore.",
          setup:"Abra a saia, passe-a ao redor da base e feche o velcro.",
        },
        gallery:listingGallery("saia-pelucia-branca-90","Branca · 90 cm","UT20260504153010",[1, 2, 3, 4, 5, 6]),
      },
    ],
  },
  {
    slug:"figuras-natalinas-de-pelucia", name:"Figuras natalinas de pelúcia",
    finish:"Quatro personagens com roupas vermelhas de paetês", category:"figures",
    variants:[{
      sku:"figuras-pelucia-vermelhas-4", label:"Vermelho · 16 cm", price:6743, units:4, currency:'BRL',
      asset:"ornament:plushFigures",
      specs:{
        dimensions:"16 cm de altura e cerca de 9 cm de largura por figura.",
        material:"Pelúcia e tecido com paetês.",
        package:"1 Papai Noel, 1 boneco de neve, 1 rena e 1 ursinho.",
        setup:"Pendure cada figura pelo cordão em um galho firme.",
      },
      gallery:listingGallery("figuras-pelucia-vermelhas-4","Vermelho · 16 cm","fluturestore",[5,2,3,4,1]),
    }],
  },
  {
    slug:"galhos-de-azevinho", name:"Ramos de azevinho e pinha",
    finish:"Folhas verdes, frutos vermelhos e pinha", category:"figures",
    variants:[{
      sku:"galhos-azevinho-wincy-3", label:"Verde e vermelho · 23 cm", price:4407, units:3, currency:'BRL',
      asset:"ornament:hollyPick",
      specs:{
        dimensions:"23 cm de altura e 11 cm de largura por ramo.",
        material:"Plástico, isopor, arame e pinha.",
        package:"3 ramos decorativos Wincy NTA86082.",
        setup:"Encaixe a haste entre os galhos da árvore ou use em um arranjo.",
      },
      gallery:listingGallery("galhos-azevinho-wincy-3","Verde e vermelho · 23 cm","Maravilhas da China",[1,2]),
    }],
  },
  {
    slug:"lacinhos-vermelhos-com-dourado", name:"Lacinhos vermelhos com dourado",
    finish:"Veludo vermelho com faixas douradas", category:"figures",
    variants:[{
      sku:"lacinhos-vermelhos-dourados-12", label:"Vermelho e dourado · 5 cm", price:2432, units:12, currency:'BRL',
      asset:"ornament:velvetTrimBow",
      specs:{
        dimensions:"Cerca de 5 cm de altura por laço.",
        material:"Veludo e plástico com detalhes dourados.",
        package:"12 laços vermelhos com faixas douradas.",
        setup:"Prenda os laços pelos fechos aos galhos.",
      },
      gallery:listingGallery("lacinhos-vermelhos-dourados-12","Vermelho e dourado · 5 cm","PONFER-RIO",[1,2,3,4,5]),
    }],
  },
  {
    slug:"flocos-de-neve-brancos", name:"Flocos de neve brancos",
    finish:"Pendentes brancos com glitter", category:"figures",
    variants:[{
      sku:"flocos-brancos-75-10", label:"Branco grosso · 7,5 cm", price:2729, units:10, currency:'BRL',
      asset:"ornament:whiteSnowflake",
      specs:{
        dimensions:"7,5 cm de diâmetro por floco.",
        material:"Plástico branco com glitter.",
        package:"10 flocos de neve WF1078 com cinco amarras, conforme o anúncio.",
        setup:"Passe a amarra pelo orifício da peça para pendurá-la.",
      },
      gallery:listingGallery("flocos-brancos-75-10","Branco grosso · 7,5 cm","NENGYONGLU",[4,3,2,1]),
    }],
  },
  {
    slug:"flores-natalinas-prateadas", name:"Flores natalinas prateadas",
    finish:"Pétalas vazadas com brilho prateado", category:"figures",
    variants:[{
      sku:"flores-natalinas-105-6", label:"Prateado · 10,5 cm", price:2974, units:6, currency:'BRL',
      asset:"ornament:silverFlower",
      specs:{
        dimensions:"10,5 cm de largura por flor.",
        material:"Plástico com acabamento prateado.",
        package:"6 flores natalinas prateadas.",
        setup:"Posicione as flores entre os ramos da árvore ou em guirlandas.",
      },
      gallery:listingGallery("flores-natalinas-105-6","Prateado · 10,5 cm","FLSHOP",[1]),
    }],
  },
];
