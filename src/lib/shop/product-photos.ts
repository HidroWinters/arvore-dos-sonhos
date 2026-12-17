export type ReferencePhoto = {
  thumbnail: string;
  detail: string;
  alt: string;
};

function photo(slug: string, alt: string): ReferencePhoto {
  return {thumbnail:`/catalog-photos/${slug}-card.webp`,detail:`/catalog-photos/${slug}-detail.webp`,alt};
}

// A SKU can supply its own view when the physical variation is visible.
export const referencePhotos: Readonly<Record<string, ReferencePhoto>> = {
  'bola-rubi':photo('bola-rubi','Bola vermelha brilhante pendurada em um ramo de pinheiro'),
  'bola-perola':photo('bola-perola','Bola branca entre galhos de pinheiro'),
  'bola-esmeralda':photo('bola-esmeralda','Bola verde brilhante pendurada em um ramo de pinheiro'),
  'laco-vinho':photo('laco-vinho','Laço de veludo vermelho-escuro em uma composição de Natal'),
  'estrela-dourada':photo('estrela-dourada','Estrela dourada de cinco pontas no topo de uma árvore'),
  'papai-noel-classico':photo('papai-noel-classico','Papai Noel de roupa vermelha pendurado em uma árvore'),
  'papai-noel-invernal':photo('papai-noel-invernal','Papai Noel de roupa azul com detalhes brancos pendurado em um galho'),
  'pisca-amarelo-quente':photo('pisca-amarelo-quente','Fio de pequenas luzes douradas acesas'),
  'pisca-multicolor':photo('pisca-multicolor','Cordão com lâmpadas vermelhas, verdes, azuis e amarelas'),
};
