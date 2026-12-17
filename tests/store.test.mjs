
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {addPieces,adjust,initial,ornamentLimit,ornamentPosition,TREES,HEIGHTS,parseCreation} from '../src/components/builder/catalog.ts';
import {availableLightModes,composition,compositionLines,productAliases,productBySlug,removeCompositionIssue,removeCompositionItem,removeKit,selectVariant,variantBySku,products,subtotal} from '../src/lib/shop/catalog.ts';
import {quoteOrder} from '../src/lib/shop/checkout.ts';
import {marketplaceExpansion} from '../src/lib/shop/marketplace-expansion.ts';
import {marketplaceCords} from '../src/lib/shop/marketplace-cords.ts';
import {marketplaceAtelier} from '../src/lib/shop/marketplace-atelier.ts';
import {treeStage,treeWorldHeight} from '../src/components/builder/stage.ts';
import {drawSuggestions} from '../src/lib/shop/suggestions.ts';
import feedback from '../src/lib/shop/supplier-feedback.json' with {type:'json'};

const salePriceFromSource=cents=>Math.min(9900,Math.round(Math.round(cents*70/100)*30/100));

test('catalog lists verified SKUs with their own product data and local photographs',()=>{
  assert.equal(variantBySku.size,products.flatMap(product=>product.variants).length);
  assert.equal(productBySlug.has('bola-rubi'),false);
  assert.equal(variantBySku.has('pinheiro-classico-180'),false);
  const classic = productBySlug.get('pinheiro-classico');
  assert.deepEqual(classic.variants.map(variant=>[variant.sku,variant.height,variant.price]),[['pinheiro-verde-150',150,3821]]);
  assert.equal(productAliases['pinheiro-verde-150'].slug,classic.slug);
  const options = productBySlug.get('pinheiro-canadense').variants;
  assert.deepEqual(options.map(option=>[option.height,option.price]),[[150,4095],[210,9900]]);
  assert.notEqual(options[0].gallery[0].detail,options[1].gallery[0].detail);
  for(const {variant} of variantBySku.values()){
    assert.equal(variant.currency,'BRL');
    assert.ok(Number.isInteger(variant.price)&&variant.price>=100&&variant.price<=9900);
    assert.equal(variant.cover?.source,'cover',variant.sku);
    const reviews=feedback[variant.sku]?.reviews??[];
    assert.equal(new Set(reviews.map(review=>review.id)).size,reviews.length,variant.sku);
    for(const review of reviews){
      assert.match(new URL(review.sourceUrl).hostname,/^(www|produto)\.mercadolivre\.com\.br$/);
      assert.ok(review.text || review.photos.length || review.rating!==undefined);
      assert.ok(review.rating===undefined || (review.rating>=1&&review.rating<=5));
      assert.ok(review.photos.every(photo=>photo.source==='review' && photo.detail.includes(review.id)));
    }
    for(const photo of [variant.cover,...variant.gallery,...reviews.flatMap(review=>review.photos)]){
      assert.ok(existsSync(new URL('../public'+photo.thumbnail,import.meta.url)));
      assert.ok(existsSync(new URL('../public'+photo.detail,import.meta.url)));
    }
  }
});

test('suggestions draw across groups before filling spare positions',()=>{
  const groups = [['small-a','small-b'],['medium'],['large-a','large-b']];
  assert.deepEqual(drawSuggestions(groups,()=>0),['small-a','medium','large-a','small-b']);
  assert.deepEqual(drawSuggestions(groups,()=>0.99),['small-b','medium','large-b','large-a']);
  assert.deepEqual(drawSuggestions([[],['only']],()=>0),['only']);
  assert.deepEqual(drawSuggestions([],()=>0),[]);
});

test('new retail variants are priced separately and compatible sets stay intact in the builder',()=>{
  const get = sku=>variantBySku.get(sku).variant;
  const balls = productBySlug.get('bolas-classicas-6cm').variants;
  assert.deepEqual(balls.map(({price,units})=>[price,units]),[[1092,24],[1256,24]]);
  assert.notEqual(balls[0].cover.detail,balls[1].cover.detail);
  assert.equal(get('pinheiro-mesa-60').asset,'tree:table');
  assert.equal(get('pinheiro-compacto-nevado-90').asset,'tree:tableSnow');

  let creation = selectVariant({...initial,star:null,lights:[],decorations:[]},get('pinheiro-verde-150'));
  creation = selectVariant(creation,get('bolas-vermelhas-8-6'));
  assert.deepEqual(compositionLines(creation).at(-1),{sku:'bolas-vermelhas-8-6',quantity:1,onTree:6});
  creation = selectVariant(creation,get('bolas-vermelhas-8-6'));
  creation = selectVariant(creation,get('pisca-branco-frio-usb'));
  creation.lights[0].mode='twinkle';
  creation = selectVariant(creation,get('fio-fada-5-multicolor'));
  assert.equal(creation.lights[1].mode,'steady');
  assert.deepEqual(compositionLines(creation),[
    {sku:'pinheiro-verde-150',quantity:1,onTree:1},
    {sku:'bolas-vermelhas-8-6',quantity:2,onTree:12},
    {sku:'pisca-branco-frio-usb',quantity:1,onTree:1},
    {sku:'fio-fada-5-multicolor',quantity:1,onTree:1},
  ]);
  assert.equal(quoteOrder(compositionLines(creation),'sp').total,8985);
  assert.deepEqual(parseCreation(JSON.parse(JSON.stringify(creation))),creation);
});

test('supplier SKUs apply the store reduction to the previous retail price per package',()=>{
  const offers = [
    {sku:'pinheiro-verde-150',quantity:1,cost:13998,units:1},
    {sku:'pinheiro-verde-180',quantity:1,cost:10600,units:1},
    {sku:'pinheiro-slim-210',quantity:1,cost:34990,units:1},
    {sku:'lacos-dourados-12',quantity:2,cost:1479,units:12},
    {sku:'mini-sinos-dourados-12',quantity:1,cost:1900,units:12},
  ];
  for(const {sku,cost,units} of offers) {
    const {variant} = variantBySku.get(sku);
    assert.equal(variant.units,units);
    assert.equal(variant.price,salePriceFromSource(Math.round(cost*1.3)));
  }
  const quote = quoteOrder(offers.map(({sku,quantity})=>({sku,quantity,price:1})),'sp');
  assert.equal(quote.subtotal,17594);
  assert.equal(quote.total,20084);
});

test('the first four, eight and twelve balls fill all quadrants while preserving prior anchors',()=>{
  for(const tree of Object.keys(TREES)) for(const height of Object.keys(HEIGHTS)) {
    let creation = {...initial,tree,height,decorations:[]};
    const counts = [0,0,0,0];
    for(let index=0;index<12;index++) {
      const before = creation.decorations;
      creation = adjust(creation,'ruby',1);
      assert.deepEqual(creation.decorations.slice(0,-1),before);
      const {angle} = ornamentPosition(creation.decorations.at(-1),tree,height);
      const side = Math.floor(((angle - Math.PI/4 + 2*Math.PI) % (2*Math.PI)) / (Math.PI/2));
      counts[side]++;
      if(index===0) assert.equal(side,0);
      if(index%4===3) assert.deepEqual(counts,Array(4).fill((index+1)/4),tree+' '+height);
    }
  }
});

test('a saved partial kit keeps its pieces until the customer removes the partial kit',()=>{
  const get = sku=>variantBySku.get(sku).variant;
  let creation = selectVariant({...initial,star:null,lights:[],decorations:[]},get('pinheiro-verde-150'));
  for(let index=0;index<8;index++) creation = adjust(creation,'silverKit',1,'bolas-prata-6');
  creation = selectVariant(creation,get('pisca-branco-frio-usb'));
  creation.lights[0].mode='off';
  assert.deepEqual(compositionLines(creation),[
    {sku:'pinheiro-verde-150',quantity:1,onTree:1},
    {sku:'bolas-prata-6',quantity:2,onTree:8},
    {sku:'pisca-branco-frio-usb',quantity:1,onTree:1},
  ]);
  creation = selectVariant(creation,get('pinheiro-canadense-210'));
  assert.equal(creation.height,210);
  assert.equal(creation.treeSku,'pinheiro-canadense-210');
  assert.ok(creation.decorations.every(piece=>piece.variantSku==='bolas-prata-6'));
  assert.deepEqual(parseCreation(JSON.parse(JSON.stringify(creation))),creation);
  const reduced = removeKit(creation,get('bolas-prata-6'));
  assert.deepEqual(reduced.decorations,creation.decorations.slice(0,6));
  assert.equal(compositionLines(reduced).find(line=>line.sku==='bolas-prata-6').quantity,1);
  assert.equal(selectVariant(creation,get('bolas-prata-6')).decorations.length,14);
  assert.equal(compositionLines({...creation,lights:[]}).some(line=>line.sku==='pisca-branco-frio-usb'),false);
});

test('complete kits fit atomically and each SKU keeps its own pieces and positions',()=>{
  const get = sku=>variantBySku.get(sku).variant;
  const empty = selectVariant({...initial,star:null,lights:[],decorations:[]},get('pinheiro-canadense-210'));
  for(const [sku,units] of [
    ['pinhas-naturais-laco-5',5],['bolas-douradas-8-6',6],['bolas-peroladas-8-9',9],
    ['mini-sinos-dourados-12',12],['bolas-classicas-6-dourado-24',24],['bolas-vermelhas-douradas-30',30],
  ]) {
    const variant=get(sku);
    const filled=selectVariant(empty,variant);
    assert.equal(filled.decorations.length,units,sku);
    assert.deepEqual(filled.decorations.map(piece=>piece.finishIndex),Array.from({length:units},(_,index)=>index));
    assert.deepEqual(compositionLines(filled).at(-1),{sku,quantity:1,onTree:units});
    assert.deepEqual(removeKit(filled,variant),empty);
  }
  const red = selectVariant(empty,get('bolas-vermelhas-8-6'));
  const mixed = selectVariant(red,get('bolas-douradas-8-6'));
  assert.deepEqual(removeKit(mixed,get('bolas-douradas-8-6')).decorations,red.decorations);

  const large = get('bolas-vermelhas-douradas-30');
  const largeTree = selectVariant(selectVariant(selectVariant(empty,large),large),large);
  assert.equal(largeTree.decorations.length,90);

  const tight = selectVariant({...empty,decorations:[]},get('pinheiro-verde-150'));
  const bow = get('laco-vinho-35x40');
  let crowded = tight;
  while(true) {
    const next = selectVariant(crowded,bow);
    if(!next) break;
    crowded=next;
  }
  assert.ok(crowded.decorations.length>0&&crowded.decorations.length<72);
  assert.equal(selectVariant(crowded,bow),null);
});

test('red topper replaces the gold topper and the white skirt is an optional single line',()=>{
  const get = sku=>variantBySku.get(sku).variant;
  let creation = selectVariant({...initial,star:null,lights:[],decorations:[]},get('pinheiro-verde-150'));
  creation = selectVariant(creation,get('estrela-dourada-laco'));
  creation = selectVariant(creation,get('estrela-vermelha-laco-18'));
  assert.equal(creation.star,'redRibbon');
  assert.equal(compositionLines(creation).some(line=>line.sku==='estrela-dourada-laco'),false);
  assert.equal(compositionLines(creation).length,2);
  creation = selectVariant(creation,get('saia-pelucia-branca-90'));
  assert.deepEqual(compositionLines(creation).at(-1),{sku:'saia-pelucia-branca-90',quantity:1,onTree:1});
  assert.deepEqual(parseCreation(JSON.parse(JSON.stringify(creation))),creation);
  assert.equal(compositionLines(removeCompositionItem(creation,'base:plush')).length,2);
});

test('legacy pieces keep their anchors and stay out of the subtotal until reviewed',()=>{
  const restored=parseCreation(JSON.parse(JSON.stringify(initial)));
  assert.deepEqual(restored.decorations,initial.decorations);
  assert.equal(composition(restored).lines.length,0);
  const rubyIssue=composition(restored).issues.find(issue=>issue.asset==='ornament:ruby');
  assert.ok(rubyIssue);
  const reviewed=removeCompositionIssue(restored,rubyIssue);
  assert.deepEqual(reviewed.decorations,restored.decorations.filter(piece=>piece.sku!=='ruby'));
  assert.ok(composition(reviewed).issues.some(issue=>issue.asset==='tree:classic'));
});

test('server quote aggregates lines, ignores input prices, and validates stock identifiers and delivery scenarios',()=>{
  const items = [{sku:'bolas-prata-6',quantity:1,price:1},{sku:'bolas-prata-6',quantity:2,currency:'USD'}];
  const quote = quoteOrder(items,'sp');
  assert.deepEqual(quote.lines,[{sku:'bolas-prata-6',quantity:3}]);
  assert.equal(quote.subtotal,4407);
  assert.equal(quote.subtotal,subtotal(quote.lines));
  assert.equal(quote.total,6897);
  assert.equal(quoteOrder(items,'pe').shipping,4290);
  for(const [lines,destination] of [[items,'unavailable'],[items,'toString'],[[],'sp'],
    [[{sku:'missing',quantity:1}],'sp'],[[{sku:'bolas-prata-6',quantity:1.5}],'sp'],
    [[{sku:'bolas-prata-6',quantity:999},...items],'sp']]) {
    assert.equal(typeof quoteOrder(lines,destination).error,'string');
  }
});

test('capacity follows the exact tree variant and full arrangements survive serialization',()=>{
  const get=sku=>variantBySku.get(sku).variant;
  const empty={...initial,star:null,lights:[],decorations:[]};
  for(const [sku,capacity] of [
    ['pinheiro-mesa-60',20],['pinheiro-compacto-nevado-90',35],['pinheiro-luxor-juta-60',200],
    ['pinheiro-verde-150',225],['pinheiro-verde-180',300],['pinheiro-denso-luvinco-240',750],
  ]){
    const creation=selectVariant(empty,get(sku));
    assert.equal(ornamentLimit(creation),capacity,sku);
    const filled=addPieces(creation,'miniGift',capacity,'mini-presentes-art-3-12');
    assert.equal(filled?.decorations.length,capacity,sku);
    assert.equal(new Set(filled.decorations.map(item=>item.anchor)).size,capacity);
    assert.deepEqual(parseCreation(JSON.parse(JSON.stringify(filled))),filled);
    assert.equal(addPieces(filled,'miniGift',1),null);
  }
  const classic=selectVariant(empty,get('pinheiro-verde-150'));
  const filled=addPieces(classic,'miniGift',220,'mini-presentes-art-3-12');
  assert.equal(selectVariant(filled,get('mini-presentes-art-3-12')),null);
  assert.equal(selectVariant(filled,get('pinheiro-mesa-60')),null);
  assert.equal(filled.decorations.length,220);
});

test('750 compatible pieces are charged as 125 complete kits in checkout',()=>{
  let creation=selectVariant({...initial,star:null,lights:[],decorations:[]},variantBySku.get('pinheiro-denso-luvinco-240').variant);
  const kit=variantBySku.get('mini-tambores-prata-37-6').variant;
  for(let i=0;i<125;i++){
    const next=selectVariant(creation,kit);
    assert.ok(next,'Kit '+(i+1));
    assert.deepEqual(next.decorations.slice(0,creation.decorations.length),creation.decorations);
    creation=next;
  }
  const lines=compositionLines(creation);
  assert.deepEqual(lines.at(-1),{sku:kit.sku,onTree:750,quantity:125});
  assert.equal(quoteOrder(lines,'sp').subtotal,subtotal(lines));
  assert.equal(selectVariant(creation,kit),null);
});

test('all 20 new families can be tried in 3D and purchase a complete variant',()=>{

  assert.equal(marketplaceExpansion.length,20);
  assert.deepEqual(Object.fromEntries(['trees','baubles','figures','stars','lights'].map(category=>
    [category,marketplaceExpansion.filter(product=>product.category===category).length])),
    {trees:3,baubles:4,figures:7,stars:3,lights:3});
  const empty={...initial,tree:'classic',height:150,treeSku:'pinheiro-verde-150',decorations:[],star:null,lights:[]};
  for(const {variants} of marketplaceExpansion) for(const variant of variants){
    assert.ok(variant.asset,variant.sku);
    const creation=selectVariant(empty,variant);
    assert.ok(creation,variant.sku);
    assert.deepEqual(parseCreation(JSON.parse(JSON.stringify(creation))),creation,variant.sku);
    assert.deepEqual(compositionLines(creation).find(line=>line.sku===variant.sku),{
      sku:variant.sku,quantity:1,onTree:variant.units,
    });
    assert.equal(quoteOrder([{sku:variant.sku,quantity:1}],'sp').subtotal,salePriceFromSource(variant.price));
    if(variant.asset.startsWith('ornament:')) assert.deepEqual(removeKit(creation,variant),empty);
  }
});

test('new tree, printed skirt, lights and topper round-trip with independent selections',()=>{
  const pick=sku=>variantBySku.get(sku).variant;
  let creation={...initial,tree:'classic',height:150,treeSku:'pinheiro-verde-150',decorations:[],star:null,lights:[]};
  for(const sku of ['pinheiro-denso-luvinco-240','gotas-espiraladas-verde-vermelho-17-4',
    'saia-pelucia-branca-90','saia-natalina-familia-noel-90','ponteira-estrela-prata-glitter-15',
    'ponteira-anjo-vermelho-verde-17','pisca-multicolor-100-10m-127v','cordao-globos-20-branco-quente-4m']){
    creation=selectVariant(creation,pick(sku));
    assert.ok(creation,sku);
  }
  assert.deepEqual(creation.lights.map(cord=>cord.mode),['steady','twinkle']);
  assert.deepEqual(compositionLines(creation).map(line=>line.sku),['pinheiro-denso-luvinco-240',
    'gotas-espiraladas-verde-vermelho-17-4','ponteira-anjo-vermelho-verde-17',
    'pisca-multicolor-100-10m-127v','cordao-globos-20-branco-quente-4m','saia-natalina-familia-noel-90']);
  assert.deepEqual(parseCreation(JSON.parse(JSON.stringify(creation))),creation);
  assert.equal(removeCompositionItem(creation,'base:printed').baseSku,undefined);
  const small=selectVariant({...creation,decorations:[]},pick('pinheiro-luxor-juta-60'));
  assert.equal(small.height,60);
  const navy=selectVariant(small,pick('bolas-azul-marinho-5-12'));
  assert.equal(navy.decorations.length,12);
  const wine=selectVariant(navy,pick('bolas-vinho-5-12'));
  assert.equal(wine.decorations.length,24);
  assert.deepEqual(removeKit(wine,pick('bolas-vinho-5-12')),navy);
});

test('four light cords occupy stable slots and every selected cord is charged even when off',()=>{
  const get=sku=>variantBySku.get(sku).variant;
  const warm=get('fio-fada-5-branco-quente');
  const long=get('cordao-v8-transparente-20m-110v');
  const blue=get('fio-fada-5-azul');
  const empty={...initial,tree:'classic',height:150,treeSku:'pinheiro-verde-150',decorations:[],star:null,lights:[]};
  let creation=empty;
  for(const variant of [warm,warm,long,blue])creation=selectVariant(creation,variant);
  creation.lights[0].mode='off';
  creation.lights[3].mode='twinkle';
  assert.equal(selectVariant(creation,warm),null);
  assert.deepEqual(availableLightModes(long),['off','steady']);
  const lines=compositionLines(creation);
  assert.deepEqual(lines.slice(1),[
    {sku:warm.sku,quantity:2,onTree:2},{sku:long.sku,quantity:1,onTree:1},{sku:blue.sku,quantity:1,onTree:1},
  ]);
  assert.equal(quoteOrder(lines,'sp').subtotal,3821+warm.price*2+long.price+blue.price);
  assert.deepEqual(parseCreation(JSON.parse(JSON.stringify(creation))),creation);
  const fewer=removeCompositionItem(creation,'lights:warm',warm.sku);
  assert.deepEqual(fewer.lights,creation.lights.slice(2));
  const added=selectVariant(fewer,warm);
  assert.deepEqual(added.lights.slice(0,2),fewer.lights);
  assert.equal(added.lights.at(-1).slot,0);
  assert.equal(parseCreation({...creation,lights:[creation.lights[0],creation.lights[0]]}),null);
});

test('new supplier products keep their commercial data and decoration across tree sizes',()=>{
  const get=sku=>variantBySku.get(sku).variant;
  const empty={...initial,tree:'classic',height:150,treeSku:'pinheiro-verde-150',decorations:[],star:null,lights:[]};
  for(const {variants} of marketplaceCords)for(const variant of variants){
    assert.ok(variant.asset);
    assert.ok(feedback[variant.sku]?.rating?.count>0);
    const creation=selectVariant(empty,variant);
    assert.ok(creation,variant.sku);
    assert.deepEqual(parseCreation(JSON.parse(JSON.stringify(creation))),creation,variant.sku);
    assert.equal(compositionLines(creation).find(line=>line.sku===variant.sku)?.quantity,1);
    assert.equal(quoteOrder([{sku:variant.sku,quantity:1}],'sp').subtotal,salePriceFromSource(variant.price));
  }
  const small=get('pinheiro-ex-decor-verde-120');
  const tall=get('pinheiro-tippi-nevado-210');
  const tinsel=get('festao-global-verde-escuro-2m');
  const beads=get('contas-secullus-dourado-5m');
  const snow=get('neve-rio-master-50g');
  const skirt=get('saia-pelucia-branca-90');
  let creation=selectVariant(empty,small);
  assert.equal(ornamentLimit(creation),60);
  for(const variant of [skirt,snow,tinsel,beads,tinsel,tinsel])creation=selectVariant(creation,variant);
  assert.equal(selectVariant(creation,beads),null);
  assert.deepEqual(compositionLines(creation).find(line=>line.sku===tinsel.sku),{sku:tinsel.sku,quantity:3,onTree:3});
  const enlarged=selectVariant(creation,tall);
  assert.equal(ornamentLimit(enlarged),575);
  assert.deepEqual(enlarged.garlands,creation.garlands);
  assert.equal(removeCompositionItem(enlarged,'snow:flakes').baseSku,skirt.sku);
  assert.equal(removeCompositionItem(enlarged,'base:plush').snowSku,snow.sku);
  assert.deepEqual(removeCompositionItem(enlarged,'garland:tinsel',tinsel.sku).garlands,[{slot:1,variantSku:beads.sku}]);
});

test('atelier offers remain distinct and can be added as whole packages',()=>{
  assert.equal(marketplaceAtelier.length,10);
  assert.equal(marketplaceAtelier.flatMap(product=>product.variants).length,11);
  assert.ok(Math.abs(treeWorldHeight(90)/treeWorldHeight(60)-1.5)<.0001);
  assert.ok(treeWorldHeight(240)+24*.032<treeStage.floor*treeStage.verticalSpan);
  const empty={...initial,tree:'classic',height:150,treeSku:'pinheiro-verde-150',star:null,lights:[],decorations:[]};
  for(const {variants} of marketplaceAtelier)for(const variant of variants){
    const creation=selectVariant(empty,variant);
    assert.ok(creation,variant.sku);
    assert.deepEqual(parseCreation(JSON.parse(JSON.stringify(creation))),creation);
    assert.deepEqual(compositionLines(creation).find(line=>line.sku===variant.sku),
      {sku:variant.sku,quantity:1,onTree:variant.units});
    assert.equal(quoteOrder([{sku:variant.sku,quantity:1}],'sp').subtotal,salePriceFromSource(variant.price));
  }
});

