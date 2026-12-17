import {sizeCapacity,treeSize,treeSizes} from './tree-capacity.ts';

export const TREES = {
  classic: { name: 'Classic Green', note: 'Full, traditional silhouette', width: 1, taper: 1.04, hue: .29, frost: false, premium: 0 },
  alpine: { name: 'Premium Alpine', note: 'Natural, open branches', width: 1.08, taper: 1.2, hue: .32, frost: false, premium: 2400 },
  snowy: { name: 'Snowy White', note: 'Snow-tipped branches', width: 1, taper: .94, hue: .29, frost: true, premium: 1800 },
  slim: { name: 'Slim Fir', note: 'Narrow profile for small rooms', width: .68, taper: 1.04, hue: .33, frost: false, premium: 0 },
  white: { name: 'Pinheiro branco', note: 'Folhagem branca em toda a copa', width: .73, taper: 1.03, hue: .29, frost: false, premium: 0 },
  burlap: { name: 'Pinheiro de mesa com juta', note: 'Copa compacta e base de juta', width: .92, taper: .92, hue: .30, frost: false, premium: 0 },
  dense: { name: 'Pinheiro alto e denso', note: 'Copa verde com galhos volumosos', width: .96, taper: 1.03, hue: .31, frost: false, premium: 0 },
  table: { name: 'Pinheiro de mesa', note: 'Copa verde compacta', width: .83, taper: 1.04, hue: .29, frost: false, premium: 0 },
  tableSnow: { name: 'Pinheiro nevado compacto', note: 'Copa compacta com pontas nevadas', width: .79, taper: 1, hue: .29, frost: true, premium: 0 },
  fir120: { name: 'Pinheiro verde EX Decor', note: 'Copa estreita de 50 cm', width: .65, taper: 1.08, hue: .32, frost: false, premium: 0 },
  tippiSnow: { name: 'Pinheiro nevado Tippi', note: 'Galhos densos com neve e base metálica', width: .77, taper: .94, hue: .29, frost: true, premium: 0 },
  compactGreen: {name:'Pinheiro compacto verde',note:'Copa leve com suporte plástico',width:.84,taper:1.06,hue:.32,frost:false,premium:0},
  fullGreen: {name:'Pinheiro verde Searchupunk',note:'Copa cheia de folhagem verde',width:1.02,taper:.97,hue:.32,frost:false,premium:0},
} as const;
export const STARS = {
  gold: {name:'Gilded Classic', color:'#d5a549', points:5, inner:.20, price:890},
  silver: {name:'Silver North Star', color:'#d4e3ef', points:4, inner:.13, price:990},
  rose: {name:'Rose Gold Starburst', color:'#dc947e', points:8, inner:.24, price:1190},
  redRibbon: {name:'Estrela vermelha com laço', color:'#a51a28', points:5, inner:.20, price:0},
  goldRibbon: {name:'Estrela dourada com laço', color:'#c5a249', points:5, inner:.20, price:0},
  silverGlitter: {name:'Estrela prateada com glitter', color:'#c9cdd2', points:5, inner:.195, price:0, size:15},
  angel: {name:'Anjo de Natal', color:'#861831', points:5, inner:.195, price:0, size:17},
  illuminated: {name:'Estrela iluminada', color:'#ddae57', points:5, inner:.195, price:0, size:24},
  wireGold: {name:'Ponteira estrela aramada', color:'#c6a253', points:5, inner:.22, price:0, size:24},
} as const;
export const ORNAMENTS = {
  ruby: {name:'Ruby Glass', color:'#a11739', price:490, shape:'glass'},
  gold: {name:'Champagne Ribbed', color:'#d9ae58', price:390, shape:'ribbed'},
  emerald: {name:'Emerald Glass', color:'#047356', price:490, shape:'glass'},
  pearl: {name:'Ivory Pearl', color:'#f5e1b9', price:450, shape:'pearl'},
  sapphire: {name:'Sapphire Finial', color:'#2155a9', price:590, shape:'finial'},
  silver: {name:'Silver Ribbed', color:'#a8bfce', price:390, shape:'ribbed'},
  blush: {name:'Blush Velvet', color:'#d396a2', price:450, shape:'pearl'},
  santa: {name:'Classic Santa', color:'#b72a36', price:790, shape:'santa'},
  winterSanta: {name:'Winter Santa', color:'#8cb8cf', price:890, shape:'santa'},
  bows: {name:'Burgundy Velvet Bow', color:'#7f1434', price:250, shape:'bow'},
  goldRibbon: {name:'Laço dourado', color:'#cfa64e', price:0, shape:'bow'},
  silverKit: {name:'Bola prateada', color:'#c9cdd3', price:0, shape:'smooth'},
  redKit: {name:'Bola vermelha', color:'#af1731', price:0, shape:'smooth'},
  goldKit: {name:'Bola dourada', color:'#cba459', price:0, shape:'smooth'},
  redSmall: {name:'Bolas vermelhas de 6 cm', color:'#b31b32', price:0, shape:'assorted', size:6},
  goldSmall: {name:'Bolas douradas de 6 cm', color:'#c9a15b', price:0, shape:'assorted', size:6},
  festiveSmall: {name:'Bolas vermelhas e douradas', color:'#b02433', price:0, shape:'assorted', size:6},
  champagnePearls: {name:'Bolas peroladas champanhe', color:'#c9ac80', price:0, shape:'assorted', size:8},
  circusGold: {name:'Bolas champanhe Circus', color:'#cda977', price:0, shape:'assorted', size:6},
  miniBell: {name:'Mini sino dourado', color:'#d8a449', price:0, shape:'bell', size:3},
  pinecone: {name:'Pinha natural com laço', color:'#765139', price:0, shape:'cone', size:7},
  wineBow: {name:'Laço vinho de 30 cm', color:'#701126', price:0, shape:'bow', size:30},
  wineBowLarge: {name:'Laço vinho de 40 cm', color:'#701126', price:0, shape:'bow', size:40},
  velvetTrimBow: {name:'Laço vermelho com dourado', color:'#a2252c', price:0, shape:'bow', size:6.5},
  whiteSnowflake: {name:'Floco de neve branco', color:'#eee9df', price:0, shape:'snowflake', size:7.5},
  silverFlower: {name:'Flor natalina prateada', color:'#bfc4c7', price:0, shape:'flower', size:10.5},
  hollyPick: {name:'Ramo de azevinho', color:'#3b573d', price:0, shape:'holly', size:23},
  plushFigures: {name:'Figuras natalinas de pelúcia', color:'#a32131', price:0, shape:'plush', size:16},
  emeraldBalls: {name:'Bolas verdes', color:'#068b52', price:0, shape:'mirror', size:6},
  navyBalls: {name:'Bolas azul-marinho', color:'#162e88', price:0, shape:'assorted', size:5},
  wineBalls: {name:'Bolas vinho', color:'#791534', price:0, shape:'assorted', size:5},
  crimsonBalls: {name:'Bolas vermelhas', color:'#a61125', price:0, shape:'assorted', size:5},
  velvetBalls: {name:'Bolas aveludadas', color:'#985225', price:0, shape:'velvet', size:8},
  irisBalls: {name:'Bolas de vidro irisado', color:'#f1edf5', price:0, shape:'iridescent', size:10, pieceSizes:[6,8,10]},
  candyCane: {name:'Bengala com laço', color:'#ad1830', price:0, shape:'candy', size:7},
  miniGift: {name:'Mini presente', color:'#a91e2e', price:0, shape:'gift', size:3},
  miniDrum: {name:'Mini tambor', color:'#c9ced2', price:0, shape:'drum', size:3.7},
  gingerbread: {name:'Boneco de gengibre', color:'#ad6e3f', price:0, shape:'gingerbread', size:15},
  reindeer: {name:'Rena pendente', color:'#d7ad56', price:0, shape:'reindeer', size:6.5},
  spiralDrop: {name:'Gota espiralada', color:'#8d2b37', price:0, shape:'drop', size:17},
  lilacMix: {name:'Bola lilás texturizada',color:'#965995',price:0,shape:'assorted',size:6},
  violetPearl: {name:'Bola perolada lilás',color:'#514096',price:0,shape:'pearlescent',size:6},
  rosePearl: {name:'Bola perolada rosa',color:'#9b5682',price:0,shape:'pearlescent',size:6},
  roseFiligree: {name:'Bola rosé vazada',color:'#ad786a',price:0,shape:'filigree',size:8},
  woodDisc: {name:'Pendente de madeira',color:'#c69764',price:0,shape:'woodDisc',size:8},
  mossHouse: {name:'Casa de fada',color:'#52603d',price:0,shape:'mossHouse',size:12},
} as const;
export const HEIGHTS = {'4 FT':7900,'6 FT':9900,'7.5 FT':14900} as const;
export const LIGHTS = {
  multicolor: {name:'Multicolor', price:1490, colors:['#ff4d55','#67df95','#6e98ff','#ffc052'], finish:'Red, green, blue and amber'},
  cool: {name:'Cool White', price:1490, colors:['#dceaff'], finish:'Crisp white LEDs'},
  ice: {name:'Ice Blue', price:1490, colors:['#68aaff'], finish:'Clear blue LEDs'},
  warm: {name:'Warm Yellow', price:1490, colors:['#ffd070'], finish:'Soft golden LEDs'},
  globes: {name:'Globos de LED', price:0, colors:['#ffe0a2'], finish:'Branco quente', bulbs:20, globe:true, wire:'#d9d5ca', length:4},
  effects: {name:'Pisca-pisca multicolorido', price:0, colors:['#ff4d55','#67df95','#6e98ff','#ffc052'], finish:'Multicolor', bulbs:100, globe:false, wire:'#d9d5ca', length:10},
  greenWire: {name:'LED branco quente com fio verde', price:0, colors:['#ffe0a2'], finish:'Branco quente', bulbs:100, globe:false, wire:'#203b2c', length:9},
} as const;
export const LIGHT_MODES = {off:'Off', steady:'Steady', twinkle:'Soft twinkle'} as const;
export type LightSku = keyof typeof LIGHTS;
export type LightMode = keyof typeof LIGHT_MODES;
export type LightSet = {sku:LightSku; mode:LightMode; variantSku?:string};
export type LightCord = LightSet & {slot:number};
export const MAX_LIGHT_CORDS = 4;
export const MAX_GARLANDS = 4;
export type Garland = {slot:number;variantSku:string};
export const TREE_SCALE = {'4 FT':.77,'6 FT':1,'7.5 FT':1.11} as const;
export const MAX_ORNAMENTS = Math.max(...Object.values(treeSizes).map(size=>sizeCapacity(size.branches)));
const LEGACY_CAPACITY = 72;
export type Ornament = keyof typeof ORNAMENTS;
export type Tree = keyof typeof TREES;
export type Star = keyof typeof STARS;
export type LegacyHeight = keyof typeof HEIGHTS;
export type Height = LegacyHeight | number;
export type Decoration = {id:number; sku:Ornament; anchor?:number; variantSku?:string; finishIndex?:number};
export type Creation = {tree:Tree; height:Height; treeSku?:string; star:Star|null; starSku?:string; baseSku?:string; lights:LightCord[]; decorations:Decoration[]; garlands?:Garland[]; snowSku?:string};
export const heightCm = (height:Height) => typeof height === 'number' ? height : {'4 FT':120,'6 FT':180,'7.5 FT':230}[height];
export const treeScale = (height:Height) => typeof height === 'number' ? height/180 : TREE_SCALE[height];
export function ornamentLimit(creation:Pick<Creation,'tree'|'height'|'treeSku'>) {
  const size=treeSize(creation.treeSku);
  return sizeCapacity(size?.tree===creation.tree&&size?.height===heightCm(creation.height)?size.branches:undefined);
}
const owns = (obj:object, key:unknown): key is string => typeof key==='string' && Object.prototype.hasOwnProperty.call(obj,key);
const validSku = (value:unknown) => value===undefined || (typeof value==='string' && /^[a-z0-9-]{1,100}$/.test(value));
const starter:Creation = {
  tree:'classic', height:'6 FT', star:'gold', lights:[{slot:0,sku:'warm',mode:'steady'}],
  decorations: Array.from({length:24},(_,id)=>({id,sku:id%4===3?'bows':id%2===0?'ruby':'gold'})),
};
export function quantity(c:Creation,sku:Ornament,variantSku?:string){
  return c.decorations.filter(item=>item.sku===sku && (variantSku===undefined || item.variantSku===variantSku)).length;
}
export function adjust(c:Creation,sku:Ornament,delta:1|-1,variantSku?:string):Creation {
  if(delta<0){const last=c.decorations.findLast(item=>item.sku===sku && (variantSku===undefined || item.variantSku===variantSku));return last?{...c,decorations:c.decorations.filter(item=>item.id!==last.id)}:c}
  return addPieces(c,sku,1,variantSku)??c;
}
export function addPieces(c:Creation,sku:Ornament,units:number,variantSku?:string):Creation|null {
  if(!Number.isInteger(units)||units<1||c.decorations.length+units>ornamentLimit(c)) return null;
  const used=new Set(c.decorations.map(item=>item.id));
  const pieces=Array.from({length:MAX_ORNAMENTS},(_,id)=>id).filter(id=>!used.has(id)).slice(0,units)
    .map((id,finishIndex):Decoration=>({id,sku,...(variantSku?{variantSku}:{}),...(units>1?{finishIndex}:{})}));
  return fitCreation({...c,decorations:[...c.decorations,...pieces]});
}
export function orderLines(c:Creation) {
  return [
    {id:'tree',name:TREES[c.tree].name+' · '+c.height,quantity:1,price:(typeof c.height==='number' ? 0 : HEIGHTS[c.height])+TREES[c.tree].premium},
    ...Object.entries(ORNAMENTS).map(([id,p])=>({id,name:p.name,quantity:quantity(c,id as Ornament),price:p.price})).filter(line=>line.quantity>0),
    ...(c.star?[{id:'star',name:STARS[c.star].name,quantity:1,price:STARS[c.star].price}]:[]),
    ...c.lights.map(cord=>({id:'lights',name:LIGHTS[cord.sku].name+' string lights',quantity:1,price:LIGHTS[cord.sku].price})),
  ];
}
export function money(cents:number){return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100)}
export function parseCreation(value:unknown):Creation|null {
  if(!value || typeof value!=='object')return null;
  const c=value as Record<string,unknown>;
  if(!owns(HEIGHTS,c.height) && !(typeof c.height==='number' && Number.isInteger(c.height) && c.height>=30 && c.height<=600))return null;
  if(!validSku(c.treeSku)||!validSku(c.starSku)||!validSku(c.baseSku)||!validSku(c.snowSku))return null;
  const entries = Array.isArray(c.lights) ? c.lights
    : c.lights===true ? [{slot:0,sku:'warm',mode:'steady',variantSku:'fio-fada-5-branco-quente'}]
    : c.lights===null||c.lights===false ? [] : [{...(c.lights as object),slot:0}];
  if(entries.length>MAX_LIGHT_CORDS)return null;
  const lights:LightCord[]=[];
  const slots=new Set<number>();
  for(const light of entries){
    if(!light||!Number.isInteger(light.slot)||light.slot<0||light.slot>=MAX_LIGHT_CORDS||slots.has(light.slot))return null;
    if(!owns(LIGHTS,light.sku)||!owns(LIGHT_MODES,light.mode)||!validSku(light.variantSku))return null;
    slots.add(light.slot);
    lights.push({slot:light.slot,sku:light.sku as LightSku,mode:light.mode as LightMode,...(typeof light.variantSku==='string'?{variantSku:light.variantSku}:{})});
  }
  if(c.garlands!==undefined){
    if(!Array.isArray(c.garlands)||c.garlands.length>MAX_GARLANDS)return null;
    const garlandSlots=new Set<number>();
    for(const garland of c.garlands){
      if(!garland||!Number.isInteger(garland.slot)||garland.slot<0||garland.slot>=MAX_GARLANDS||garlandSlots.has(garland.slot)
        ||typeof garland.variantSku!=='string'||!validSku(garland.variantSku))return null;
      garlandSlots.add(garland.slot);
    }
  }
  if(!('decorations' in c)){
    const counts=['ruby','gold','bows'] as const;
    if(typeof c.topper!=='boolean'||counts.some(sku=>!Number.isInteger(c[sku])||Number(c[sku])<0||Number(c[sku])>LEGACY_CAPACITY))return null;
    const decorations:Decoration[]=[];
    for(const sku of counts)for(let i=0;i<Number(c[sku]);i++)decorations.push({id:decorations.length,sku});
    if(decorations.length>LEGACY_CAPACITY)return null;
    return fitCreation({tree:'classic',height:c.height as Height,star:c.topper?'gold':null,lights,decorations});
  }
  if(!owns(TREES,c.tree)||!(c.star===null||owns(STARS,c.star))||!Array.isArray(c.decorations)||c.decorations.length>MAX_ORNAMENTS)return null;
  const ids=new Set<number>();
  const anchors=new Set<number>();
  for(const item of c.decorations){
    if(!item||!Number.isInteger(item.id)||item.id<0||item.id>=MAX_ORNAMENTS||ids.has(item.id)||!owns(ORNAMENTS,item.sku)||!validSku(item.variantSku))return null;
    if(item.finishIndex!==undefined&&(!Number.isInteger(item.finishIndex)||item.finishIndex<0||item.finishIndex>=MAX_ORNAMENTS))return null;
    if(item.anchor!==undefined){
      if(!Number.isInteger(item.anchor)||item.anchor<0||item.anchor>=anchorPoints(c.tree as Tree).length||anchors.has(item.anchor))return null;
      anchors.add(item.anchor);
    }
    ids.add(item.id);
  }
  return fitCreation({...c,lights} as Creation);
}
export function branchRadius(y:number,tree:Tree){
  const t=Math.min(1,Math.max(0,(y-.5)/5.5));
  return Math.pow(1-t,TREES[tree].taper)*1.83*TREES[tree].width;
}



const TIERS = 16;
const BRANCHES = 14;
const LEGACY_ANCHORS = TIERS * BRANCHES;
export function branchTip(tree:Tree,tier:number,branch:number){
  const height=.69+tier*.311;
  const angle=branch*2*Math.PI/BRANCHES+tier*2.39996;
  const ripple=1+.085*Math.sin(branch*2.11+tier*1.61);
  const radius=branchRadius(height,tree)*ripple;
  const y=height-.139*Math.sin(branch*1.72+tier)-.044*Math.sin(branch*.71-tier*1.33);
  return {x:Math.cos(angle)*radius,y,z:Math.sin(angle)*radius,angle};
}

function legacyRadius(sku:Ornament){
  const ornament=ORNAMENTS[sku];
  if('size' in ornament) return Math.max(.1,ornament.size*.0165);
  const {shape}=ornament;
  if(shape==='bow')return .29;
  if(shape==='santa')return .30;
  return shape==='finial'?.255:.184;
}

export function ornamentSize(sku:Ornament,index:number) {
  const ornament=ORNAMENTS[sku];
  if('pieceSizes' in ornament) return ornament.pieceSizes[index%ornament.pieceSizes.length];
  return 'size' in ornament ? ornament.size : undefined;
}

function ornamentRadius(item:Decoration) {
  const size=ornamentSize(item.sku,item.finishIndex??item.id);
  return size===undefined ? legacyRadius(item.sku) : size*.0165;
}

type Tip = ReturnType<typeof branchTip>;
const anchorCache = new Map<Tree,Tip[]>();
function anchorPoints(tree:Tree) {
  const cached=anchorCache.get(tree);
  if(cached) return cached;
  const tips=Array.from({length:LEGACY_ANCHORS},(_,i)=>branchTip(tree,Math.floor(i/BRANCHES),i%BRANCHES));
  // Append new positions so the original indices and coordinates remain stable.
  for(let tier=0;tier<48;tier++){
    const y=.67+tier*.104;
    for(const depth of [.97,.78,.57,.38]){
      const radius=branchRadius(y,tree)*depth;
      const count=Math.max(4,Math.ceil(radius*2*Math.PI/.105));
      for(let i=0;i<count;i++){
        const angle=(i+.5*(tier%2))*2*Math.PI/count+tier*2.39996+depth;
        tips.push({x:Math.cos(angle)*radius,y,z:Math.sin(angle)*radius,angle});
      }
    }
  }
  anchorCache.set(tree,tips);
  return tips;
}

function positionAt(item:Decoration,tip:Tip,scale:number,legacy:boolean){
  const radius=legacy?legacyRadius(item.sku):ornamentRadius(item);
  const offset=radius*.47/scale;
  return {x:tip.x+Math.cos(tip.angle)*offset,y:tip.y-radius*.55/scale,z:tip.z+Math.sin(tip.angle)*offset,angle:tip.angle,tip};
}

export function ornamentPosition(item:Decoration,tree:Tree,height:Height){
  const anchor=item.anchor??0;
  return positionAt(item,anchorPoints(tree)[anchor],treeScale(height),anchor<LEGACY_ANCHORS);
}

type Occupant={x:number;y:number;z:number;radius:number};
const gap=.035;
const cellSize=.24;
function cellKey(x:number,y:number,z:number) {
  return (x+512)*1048576+(y+512)*1024+z+512;
}

export function fitCreation(creation:Creation):Creation|null {
  if(creation.decorations.length>ornamentLimit(creation)) return null;
  const result:Decoration[]=[];
  const used=new Set<number>();
  const cells=new Map<number,Occupant[]>();
  const large:Occupant[]=[];
  const scale=treeScale(creation.height);
  const tips=anchorPoints(creation.tree);
  const floor=Math.min(.27,.4*scale);
  const sides=[0,0,0,0];
  const bands=new Uint16Array(12);
  const quadrant=(angle:number)=>Math.floor(((angle-Math.PI/4+2*Math.PI)%(2*Math.PI))/(Math.PI/2));
  const band=(y:number)=>Math.min(2,Math.max(0,Math.floor((y-.6)/1.65)));
  const measure=(item:Decoration,anchor:number,radius:number):Occupant=>{
    const p=positionAt(item,tips[anchor],scale,anchor<LEGACY_ANCHORS);
    return {x:p.x*scale,y:p.y*scale,z:p.z*scale,radius};
  };
  const fits=(point:Occupant)=>{
    const {x,y,z,radius}=point;
    if(y-radius<floor||y+radius>5.72*scale)return false;
    const clear=(other:Occupant)=>(x-other.x)**2+(y-other.y)**2+(z-other.z)**2>=(radius+other.radius+gap)**2;
    if(!large.every(clear)) return false;
    const reach=radius+cellSize+gap;
    for(let i=Math.floor((x-reach)/cellSize);i<=Math.floor((x+reach)/cellSize);i++)
      for(let j=Math.floor((y-reach)/cellSize);j<=Math.floor((y+reach)/cellSize);j++)
        for(let k=Math.floor((z-reach)/cellSize);k<=Math.floor((z+reach)/cellSize);k++){
          const cell=cells.get(cellKey(i,j,k));
          if(cell&&!cell.every(clear)) return false;
        }
    return true;
  };
  const occupy=(item:Decoration,anchor:number,point:Occupant)=>{
    used.add(anchor);
    result.push({...item,anchor});
    const side=quadrant(tips[anchor].angle);
    sides[side]++;
    bands[side*3+band(tips[anchor].y)]++;
    if(point.radius>cellSize) large.push(point);
    else {
      const key=cellKey(Math.floor(point.x/cellSize),Math.floor(point.y/cellSize),Math.floor(point.z/cellSize));
      const cell=cells.get(key);
      if(cell) cell.push(point);
      else cells.set(key,[point]);
    }
  };
  for(const item of creation.decorations){
    if(item.anchor===undefined) continue;
    if(!tips[item.anchor]||used.has(item.anchor))return null;
    const point=measure(item,item.anchor,ornamentRadius(item));
    if(!fits(point))return null;
    occupy(item,item.anchor,point);
  }
  const pending=creation.decorations.filter(item=>item.anchor===undefined)
    .sort((a,b)=>ornamentRadius(b)-ornamentRadius(a)||a.id-b.id);
  if(!pending.length) return {...creation,decorations:result.sort((a,b)=>a.id-b.id)};
  const buckets=Array.from({length:12},()=>[] as number[]);
  tips.forEach((tip,index)=>buckets[quadrant(tip.angle)*3+band(tip.y)].push(index));
  const indices=buckets.map((_,index)=>index);
  const cursors=new Map<number,Uint32Array>();
  for(const item of pending){
    const radius=ornamentRadius(item);
    const cursorKey=radius*2+legacyRadius(item.sku);
    let cursor=cursors.get(cursorKey);
    if(!cursor){cursor=new Uint32Array(12);cursors.set(cursorKey,cursor);}
    indices.sort((a,b)=>sides[Math.floor(a/3)]-sides[Math.floor(b/3)]||
      bands[a]-bands[b]||Math.abs(a%3-1)-Math.abs(b%3-1)||a-b);
    let placed=false;
    for(const index of indices){
      const anchors=buckets[index];
      while(cursor[index]<anchors.length){
        const anchor=anchors[cursor[index]++];
        if(used.has(anchor))continue;
        const point=measure(item,anchor,radius);
        if(!fits(point))continue;
        occupy(item,anchor,point);
        placed=true;
        break;
      }
      if(placed)break;
    }
    if(!placed)return null;
  }
  return {...creation,decorations:result.sort((a,b)=>a.id-b.id)};
}

export function changeTree(creation:Creation,tree:Tree,height:Height,treeSku?:string){
  const next = {...creation,tree,height,decorations:creation.decorations.map(({anchor: _anchor,...piece})=>piece)};
  if(treeSku) next.treeSku=treeSku;
  else delete next.treeSku;
  return fitCreation(next);
}

export const initial=fitCreation(starter)??starter;

export function effectiveLightMode(mode:LightMode,reducedMotion:boolean):LightMode{
  return reducedMotion&&mode==='twinkle'?'steady':mode;
}



