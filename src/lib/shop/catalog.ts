import {addPieces,changeTree,heightCm,LIGHTS,MAX_GARLANDS,MAX_LIGHT_CORDS,ORNAMENTS,STARS,type Creation,type LightMode,type LightSku,type Ornament,type Star,type Tree} from '../../components/builder/catalog.ts';
import {marketplaceProducts} from './marketplace-products.ts';
import {marketplaceAdditions} from './marketplace-additions.ts';
import {marketplaceExpansion} from './marketplace-expansion.ts';
import {marketplaceCords} from './marketplace-cords.ts';
import {marketplaceAtelier} from './marketplace-atelier.ts';
import {marketplaceCover} from './marketplace-covers.ts';

export const market = {country:'BR',locale:'pt-BR',currency:'BRL',measure:'cm'} as const;
export const MAX_PACKAGES = 1000;
export const packageLimitMessage = 'O limite é de 1.000 embalagens por variante.';
export const treeOnlyLabel = 'Apenas a árvore sem enfeites';
export const decorateTreeHref = (sku:string, fromBag=false) =>
  '/builder?'+new URLSearchParams({sku,modo:'enfeitar',...(fromBag?{avulso:'1'}:{})});
export const money = (cents:number) => new Intl.NumberFormat(market.locale,{style:'currency',currency:market.currency}).format(cents/100);
export const lightModes = {off:'Apagado',steady:'Contínuo',twinkle:'Pisca'} as const;
export const lightCordLimitMessage = 'A árvore comporta até quatro cordões de luz. Retire um para adicionar outro.';
export const garlandLimitMessage = 'A árvore comporta até quatro cordões decorativos. Retire um para adicionar outro.';
export const categories = [
  {id:'trees',name:'Árvores'}, {id:'baubles',name:'Bolas'}, {id:'figures',name:'Laços e enfeites'},
  {id:'stars',name:'Ponteiras'}, {id:'lights',name:'Luzes'},
] as const;
export type Category = (typeof categories)[number]['id'];
export type BaseAsset = 'base:plush'|'base:printed';
export type GarlandAsset = 'garland:tinsel'|'garland:beads';
export type Asset = `tree:${Tree}` | `ornament:${Ornament}` | `star:${Star}` | `lights:${LightSku}` | BaseAsset | GarlandAsset | 'snow:flakes';
export type ProductPhoto = {
  thumbnail:string; detail:string; alt:string; source:'cover'|'listing'|'review';
  credit?:string; illustrative?:boolean;
};
export type ProductReview = {
  id:string; sourceUrl:string; text?:string; rating?:number; date?:string;
  familyReference?:boolean; photos:ProductPhoto[];
};
export type ProductSpecs = {dimensions:string; material:string; package:string; setup:string};
export type Variant = {
  sku:string; label:string; price:number; units:number; currency:typeof market.currency;
  asset?:Asset; height?:number; baseDiameter?:number; specs:ProductSpecs; cover?:ProductPhoto;
  gallery:ProductPhoto[]; legacyMatch?:boolean; steadyOnly?:boolean;
  lightBehavior?:'flash';
  lightSpecs?:{length:number;bulbs:number;wire?:string;power?:string;bulbShape?:'capsule'};
  garlandSpecs?:{length:number;diameter:number;color:string;frost?:boolean;metallic?:boolean};
};
export type Product = {
  slug:string; name:string; finish:string; category:Category; variants:Variant[];
};
export type BuilderVariant = Variant & {asset:Asset};

const fairy5={length:5,bulbs:50,power:'USB ou pilhas AA'};
const existingLightSpecs:Record<string,NonNullable<Variant['lightSpecs']>>={
  'pisca-branco-frio-usb':{length:3.5,bulbs:50,wire:'#e0d9c9',power:'USB 5 V'},
  'fio-fada-5-branco-quente':fairy5,'fio-fada-5-branco-frio':fairy5,'fio-fada-5-azul':fairy5,'fio-fada-5-multicolor':fairy5,
  'fio-fada-10-amarelo':{length:10,bulbs:100,power:'USB ou pilhas AA'},
  'cordao-globos-20-branco-quente-4m':{length:4,bulbs:20,power:'Bivolt 127/220 V'},
  'pisca-multicolor-100-10m-127v':{length:10,bulbs:100,power:'Tomada 127 V'},
  'pisca-quente-fio-verde-100-9m-220v':{length:9,bulbs:100,power:'Tomada 220 V'},
};

const retouchedCovers=new Set(["pinheiro-luxor-juta-60","pinheiro-denso-luvinco-240","bolas-verde-esmeralda-6-24","bolas-azul-marinho-5-12","bolas-vinho-5-12","bolas-vermelhas-5-12","bolas-vidro-irisado-3","bengalas-vermelhas-laco-7-24","mini-presentes-art-3-12","renas-douradas-65-12","gotas-espiraladas-verde-vermelho-17-4","ponteira-estrela-prata-glitter-15","ponteira-estrela-led-colorida-24-110v","pinheiro-ex-decor-verde-120","festao-global-verde-escuro-2m","contas-secullus-dourado-5m"]);
const sourceProducts=[...marketplaceProducts,...marketplaceAdditions,...marketplaceExpansion,...marketplaceCords,...marketplaceAtelier];
export const previousVariantPrices:ReadonlyMap<string,number>=new Map(sourceProducts.flatMap(product=>
  product.variants.map(variant=>[variant.sku,Math.round(variant.price*70/100)] as const)));
export const salePrice=(previousCents:number)=>Math.min(9900,Math.round(previousCents*30/100));

export const products:Product[] = sourceProducts.map(product=>({
  ...product,
  variants:product.variants.map(variant=>{
    const entry={cover:marketplaceCover(variant.sku),lightSpecs:existingLightSpecs[variant.sku],...variant,price:salePrice(previousVariantPrices.get(variant.sku)!)};
    const cover=entry.cover;
    if(!cover)return entry;
    const file='/catalog-ml/studio/'+entry.sku;
    return {...entry,cover:{...cover,thumbnail:file+'-card.webp',detail:file+'-detail.webp',
      credit:retouchedCovers.has(entry.sku)?'Composição a partir da foto do anúncio':cover.credit}};
  }),
}));
export const productBySlug = new Map(products.map(product=>[product.slug,product]));
export const variantBySku = new Map(products.flatMap(product=>product.variants.map(variant=>[variant.sku,{product,variant}] as const)));
export const builderVariants = products.flatMap(product=>product.variants
  .filter((variant):variant is BuilderVariant=>Boolean(variant.asset))
  .map(variant=>({product,variant})));

export const productAliases:Readonly<Record<string,{slug:string;sku?:string}>> = {
  'pinheiro-verde-150':{slug:'pinheiro-classico',sku:'pinheiro-verde-150'},
  'pinheiro-slim-210':{slug:'pinheiro-esguio',sku:'pinheiro-slim-210'},
};
export const retiredProducts = [
  'pinheiro-alpino','bola-rubi','bola-champanhe','bola-esmeralda','bola-perola','pendente-safira','bola-prata',
  'bola-rosa-veludo','papai-noel-classico','papai-noel-invernal','laco-vinho','estrela-do-norte','estrela-rose',
  'pisca-multicolor','pisca-azul-gelo','pisca-amarelo-quente',
] as const;
export const coverPhoto = (variant:Variant) => variant.cover ?? variant.gallery.find(photo=>photo.source==='listing');
export const renderFor = (asset:Asset) => '/catalog-v2/'+asset.replace(':','-')+'.webp';
const treeNames:Record<Tree,string> = {
  classic:'Pinheiro clássico',alpine:'Pinheiro alpino',snowy:'Pinheiro nevado',slim:'Pinheiro esguio',
  white:'Pinheiro branco',burlap:'Pinheiro de mesa com juta',dense:'Pinheiro alto e denso',
  table:'Pinheiro de mesa',tableSnow:'Pinheiro nevado compacto',
  fir120:'Pinheiro verde EX Decor',tippiSnow:'Pinheiro nevado Tippi',
  compactGreen:'Pinheiro compacto verde',fullGreen:'Pinheiro verde Searchupunk',
};
const ornamentNames:Partial<Record<Ornament,string>> = {
  ruby:'Bola rubi',gold:'Bola champanhe',emerald:'Bola esmeralda',pearl:'Bola pérola',sapphire:'Pendente safira',
  silver:'Bola prata',blush:'Bola rosa',santa:'Papai Noel clássico',winterSanta:'Papai Noel invernal',bows:'Laço vinho',
  silverKit:'Bola prateada',redKit:'Bola vermelha',goldKit:'Bola dourada',goldRibbon:'Laço dourado',
};
function assetLabel(asset:Asset) {
  const [kind,id] = asset.split(':');
  if(kind==='tree') return treeNames[id as Tree];
  if(kind==='ornament') return ornamentNames[id as Ornament] ?? ORNAMENTS[id as Ornament].name;
  if(kind==='star') return ({gold:'Estrela dourada',silver:'Estrela do Norte',rose:'Estrela rosé'} as Partial<Record<Star,string>>)[id as Star] ?? STARS[id as Star].name;
  if(kind==='base') return id==='printed'?'Saia com estampa natalina':'Saia branca de pelúcia';
  if(kind==='garland')return id==='beads'?'Cordão de contas':'Festão';
  if(kind==='snow')return 'Neve decorativa';
  return ({multicolor:'Luzes multicolor',cool:'Luzes branco frio',ice:'Luzes azul-gelo',warm:'Luzes amarelo quente'} as Partial<Record<LightSku,string>>)[id as LightSku] ?? LIGHTS[id as LightSku].name;
}

export function resolveVariant(asset:Asset,sku?:string,height?:number) {
  if(sku){
    const entry=variantBySku.get(sku);
    return entry?.variant.asset===asset && (height===undefined || entry.variant.height===height) ? entry : undefined;
  }
  const matches = builderVariants.filter(entry=>entry.variant.asset===asset && entry.variant.legacyMatch &&
    (height===undefined || entry.variant.height===height));
  return matches.length===1 ? matches[0] : undefined;
}

export function treePresentation(creation:Creation) {
  const asset = `tree:${creation.tree}` as const;
  const entry = resolveVariant(asset,creation.treeSku,heightCm(creation.height));
  const photo = entry ? coverPhoto(entry.variant) : undefined;
  return {name:entry?.product.name ?? assetLabel(asset),image:photo?.thumbnail??renderFor(asset)};
}

export function baseAsset(sku:string):BaseAsset {
  return variantBySku.get(sku)?.variant.asset==='base:printed'?'base:printed':'base:plush';
}

export function availableLightModes(variant?:Variant):LightMode[] {
  if(variant?.steadyOnly)return ['off','steady'];
  if(variant?.lightBehavior==='flash')return ['off','twinkle'];
  return ['off','steady','twinkle'];
}

function freeSlots(occupied:readonly {slot:number}[],capacity:number,units:number) {
  const free=Array.from({length:capacity},(_,slot)=>slot).filter(slot=>!occupied.some(item=>item.slot===slot));
  return free.length>=units ? free.slice(0,units) : undefined;
}

export function selectVariant(creation:Creation,variant:Variant):Creation|null {
  const {asset,sku} = variant;
  if(!asset) return null;
  const [kind,id] = asset.split(':');
  if(kind==='tree') return variant.height ? changeTree(creation,id as Tree,variant.height,sku) : null;
  if(kind==='star') return {...creation,star:id as Star,starSku:sku};
  if(kind==='base') return {...creation,baseSku:sku};
  if(kind==='snow') return {...creation,snowSku:sku};
  if(kind==='garland'){
    const garlands=creation.garlands??[];
    const slots=freeSlots(garlands,MAX_GARLANDS,variant.units);
    return slots?{...creation,garlands:[...garlands,...slots.map(slot=>({slot,variantSku:sku}))]}:null;
  }
  if(kind==='lights'){
    const slots=freeSlots(creation.lights,MAX_LIGHT_CORDS,variant.units);
    const mode=availableLightModes(variant)[1];
    return slots?{...creation,lights:[...creation.lights,...slots.map(slot=>({slot,sku:id as LightSku,variantSku:sku,mode}))]}:null;
  }
  return addPieces(creation,id as Ornament,variant.units,sku);
}

export function removeKit(creation:Creation,variant:BuilderVariant):Creation {
  const matching = creation.decorations.filter(piece=>`ornament:${piece.sku}`===variant.asset &&
    resolveVariant(variant.asset,piece.variantSku)?.variant.sku===variant.sku);
  if(!matching.length) return creation;
  const quantity = matching.length%variant.units || variant.units;
  const removed = new Set(matching.slice(-quantity).map(piece=>piece.id));
  return {...creation,decorations:creation.decorations.filter(piece=>!removed.has(piece.id))};
}

export function kitLabel(count:number) {
  return count+' '+(count===1?'kit':'kits');
}

export function piecesOnTree(count:number,category:Category) {
  const noun = category==='baubles' ? (count===1?'bola':'bolas') : (count===1?'peça':'peças');
  return count+' '+noun+' na árvore';
}

export type SaleLine = {sku:string;quantity:number};
export type CompositionLine = SaleLine & {onTree:number};
export type CompositionIssue = {asset:Asset;label:string;variantSku?:string};
export function composition(creation:Creation) {
  const counts = new Map<string,number>();
  const issues = new Map<string,CompositionIssue>();
  function count(asset:Asset,variantSku?:string,height?:number) {
    const entry = resolveVariant(asset,variantSku,height);
    if(entry){
      const {sku}=entry.variant;
      counts.set(sku,(counts.get(sku)??0)+1);
      return;
    }
    const label = assetLabel(asset)+(height===undefined ? '' : ` · ${height} cm`);
    issues.set(variantSku??asset,{asset,label,variantSku});
  }
  count(`tree:${creation.tree}`,creation.treeSku,heightCm(creation.height));
  for(const piece of creation.decorations) count(`ornament:${piece.sku}`,piece.variantSku);
  if(creation.star) count(`star:${creation.star}`,creation.starSku);
  for(const cord of creation.lights)count(`lights:${cord.sku}`,cord.variantSku);
  for(const garland of creation.garlands??[]){
    const asset=variantBySku.get(garland.variantSku)?.variant.asset;
    count(asset==='garland:beads'?'garland:beads':'garland:tinsel',garland.variantSku);
  }
  if(creation.baseSku) count(baseAsset(creation.baseSku),creation.baseSku);
  if(creation.snowSku) count('snow:flakes',creation.snowSku);
  const lines:CompositionLine[] = Array.from(counts,([sku,onTree])=>({
    sku,onTree,quantity:Math.ceil(onTree/variantBySku.get(sku)!.variant.units),
  }));
  return {lines,issues:[...issues.values()]};
}
export const compositionLines = (creation:Creation) => composition(creation).lines;

export function removeCompositionItem(creation:Creation,asset:Asset,variantSku?:string):Creation {
  if(asset.startsWith('star:')) return {...creation,star:null,starSku:undefined};
  if(asset.startsWith('lights:')) return {...creation,lights:creation.lights.filter(cord=>{
    const lightAsset=`lights:${cord.sku}` as const;
    return lightAsset!==asset || (variantSku!==undefined&&resolveVariant(lightAsset,cord.variantSku)?.variant.sku!==variantSku);
  })};
  if(asset.startsWith('garland:'))return {...creation,garlands:creation.garlands?.filter(item=>
    variantSku!==undefined?item.variantSku!==variantSku:variantBySku.get(item.variantSku)?.variant.asset!==asset)};
  if(asset==='snow:flakes')return {...creation,snowSku:undefined};
  if(asset.startsWith('base:')) return {...creation,baseSku:undefined};
  return {...creation,decorations:creation.decorations.filter(piece=>
    `ornament:${piece.sku}`!==asset || (variantSku!==undefined && resolveVariant(asset,piece.variantSku)?.variant.sku!==variantSku))};
}
export function removeCompositionIssue(creation:Creation,{asset,variantSku}:CompositionIssue):Creation {
  if(asset.startsWith('lights:'))return {...creation,lights:creation.lights.filter(cord=>`lights:${cord.sku}`!==asset||cord.variantSku!==variantSku)};
  if(asset.startsWith('garland:'))return removeCompositionItem(creation,asset,variantSku);
  if(!asset.startsWith('ornament:')) return removeCompositionItem(creation,asset);
  return {...creation,decorations:creation.decorations.filter(piece=>
    `ornament:${piece.sku}`!==asset || piece.variantSku!==variantSku)};
}

export const lineTotal = (line:SaleLine) => line.quantity*variantBySku.get(line.sku)!.variant.price;
export const subtotal = (lines:SaleLine[]) => lines.reduce((sum,line)=>sum+lineTotal(line),0);
export const normalizeSearch = (value:string) => value.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();

