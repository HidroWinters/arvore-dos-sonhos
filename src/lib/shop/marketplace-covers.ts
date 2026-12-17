import type {ProductPhoto} from './catalog.ts';

const coverAlt:Readonly<Record<string,string>> = {
  "figuras-pelucia-vermelhas-4": "Quatro pendentes de pelúcia com roupas vermelhas",
  "galhos-azevinho-wincy-3": "Ramos de azevinho com folhas verdes, frutos vermelhos e pinhas",
  "lacinhos-vermelhos-dourados-12": "Detalhe de um laço vermelho com faixas douradas do kit de 12",
  "flocos-brancos-75-10": "Detalhe de um floco de neve branco do kit de 10",
  "flores-natalinas-105-6": "Detalhe de uma flor natalina prateada do kit de seis",
  "pinheiro-verde-150": "Pinheiro verde de 150 cm com base metálica, sem decoração",
  "pinheiro-verde-180": "Pinheiro verde de 180 cm com base metálica, sem decoração",
  "pinheiro-canadense-150": "Pinheiro canadense de 150 cm com a base de metal visível",
  "pinheiro-canadense-210": "Pinheiro canadense de 210 cm com a base de metal visível",
  "pinheiro-slim-210": "Pinheiro esguio de 210 cm, sem decoração",
  "pinheiro-nevado-150": "Pinheiro de 150 cm com pontas nevadas e base metálica",
  "bolas-vermelhas-douradas-30": "Amostra dos seis desenhos do kit de 30 bolas vermelhas e douradas",
  "bolas-prata-6": "Seis bolas prateadas de 8 cm em três acabamentos",
  "lacos-dourados-12": "Um dos pequenos laços dourados do pacote de 12",
  "mini-sinos-dourados-12": "Kit de mini sinos dourados com laços",
  "estrela-dourada-laco": "Ponteira estrela dourada de cinco pontas com laço",
  "pisca-branco-frio-usb": "Cordão de 50 LEDs apagado com receptor USB e controle remoto",
  "pinheiro-mesa-60": "Pinheiro de mesa · 60 cm · 40 galhos",
  "pinheiro-compacto-nevado-90": "Pinheiro nevado compacto · 90 cm · 70 galhos",
  "bolas-classicas-6-vermelho-24": "Quatro acabamentos vermelhos do pacote de 24 bolas de 6 cm",
  "bolas-classicas-6-dourado-24": "Quatro acabamentos dourados do pacote de 24 bolas de 6 cm",
  "bolas-vermelhas-8-6": "Bolas grandes de 8 cm · Vermelho · 8 cm",
  "bolas-douradas-8-6": "Bolas grandes de 8 cm · Dourado · 8 cm",
  "bolas-peroladas-8-9": "Bolas peroladas champanhe · Branco champanhe · 8 cm",
  "bolas-circus-champanhe-6": "Bolas champanhe Circus · Dourado champanhe · 6 cm",
  "fio-fada-5-branco-quente": "Fio de fada de 5 m · Branco quente · 5 m",
  "fio-fada-5-branco-frio": "Fio de fada de 5 m · Branco frio · 5 m",
  "fio-fada-5-azul": "Fio de fada de 5 m · Azul · 5 m",
  "fio-fada-5-multicolor": "Fio de fada de 5 m · Multicolor · 5 m",
  "fio-fada-10-amarelo": "Fio de fada de 10 m · Amarelo quente · 10 m",
  "estrela-vermelha-laco-18": "Estrela vermelha com laço · Vermelho e dourado · 18 cm",
  "pinhas-naturais-laco-5": "Pinhas naturais com laço · Laço vermelho · 5 unidades",
  "laco-vinho-25x30": "Laço vinho com glitter · 25 × 30 cm · Vinho",
  "laco-vinho-35x40": "Laço vinho com glitter · 35 × 40 cm · Vinho",
  "saia-pelucia-branca-90": "Saia de pelúcia branca · Branca · 90 cm",
};

export function marketplaceCover(sku:string):ProductPhoto|undefined {
  const alt=coverAlt[sku];
  if(!alt)return undefined;
  const file='/catalog-ml/cover-'+sku;
  return {thumbnail:file+'-card.webp',detail:file+'-detail.webp',source:'cover',alt,
    ...(sku==='pisca-branco-frio-usb'?{credit:'Cordão apagado'}:{})};
}
