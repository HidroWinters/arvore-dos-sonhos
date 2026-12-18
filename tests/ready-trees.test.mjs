import assert from 'node:assert/strict';
import test from 'node:test';
import {readyTrees,resolveReadyTree} from '../src/lib/shop/ready-trees.ts';
import {builderVariants,selectVariant,variantBySku} from '../src/lib/shop/catalog.ts';
import {rankBuilderVariants} from '../src/components/builder/recommendations.ts';
import {hasFreeExpressKit,holidayGroup,holidayOffers,orderPricing,readyKitDiscount,suggestAddon} from '../src/lib/shop/promotions.ts';
import {deliveryFee,kitHasFreeExpress,salesEnd} from '../src/lib/shop/delivery-window.ts';
import {kitPair,pairsFor} from '../src/lib/shop/promotions.ts';
import {arrivalPromise} from '../src/lib/shop/delivery-window.ts';
import {campaignOrderLimit} from '../src/lib/shop/campaign.ts';
import {campaignReadyTreeCards,kitPieces,readyTreeCards,showcaseOrder} from '../src/lib/shop/ready-tree-display.ts';

test('campaign highlights preserve the chosen order and replace paused kits by price in the same height range',()=>{
  const cards=readyTreeCards(null);
  const summary=selection=>campaignReadyTreeCards(selection).map(({look,total})=>[look.slug,total]);
  assert.deepEqual(summary(cards),[['rosa-de-inverno',6063],['natal-classico',4651],['grande-natal-imperial',9900]]);
  const paused=cards.map(card=>['rosa-de-inverno','natal-classico','grande-natal-imperial'].includes(card.look.slug)
    ?{...card,available:false}:card);
  assert.deepEqual(summary(paused),[['oficina-do-noel',3487],['natal-na-floresta',7674],['bosque-esmeralda',9900]]);
  assert.deepEqual(summary(cards.map(card=>({...card,available:false}))),[]);
});

test('ready trees use complete, priced kits and keep the advertised piece counts',()=>{
  const expected = [
    [2798,18,90,1],[4651,30,180,1],[4214,28,150,1],
    [1970,12,60,1],[2966,18,90,1],[3887,36,120,1],[6063,18,150,1],
    [7614,25,150,1],[9900,29,180,1],[9900,22,210,2],[9900,84,240,2],
    [2695,12,90,1],[3457,18,60,1],[3487,37,120,1],[6752,19,150,1],[7674,32,180,1],[9900,24,210,1],
  ];
  assert.equal(readyTrees.length,expected.length);
  for(const [index,look] of readyTrees.entries()) {
    const offer = resolveReadyTree(look);
    assert.ok(offer,look.slug);
    const discount=readyKitDiscount(look,offer.total);
    assert.deepEqual([offer.total-discount,offer.creation.decorations.length,offer.creation.height,offer.creation.lights.length],expected[index]);
    const priced=holidayOffers(offer.lines,[look.slug],Date.parse('2026-12-10T13:00:00Z'));
    assert.equal(priced[0]?.cents??0,discount,look.slug);
    assert.deepEqual(new Map(offer.lines.map(line=>[line.sku,line.quantity])),new Map(look.packages));
  }
  const incomplete = {...readyTrees[0],packages:[...readyTrees[0].packages,['sku-indisponivel',1]]};
  assert.equal(resolveReadyTree(incomplete),null);
});

test('the holiday offer stacks once per complete eligible recipe and stops at midnight in Brasília',()=>{
  const before=Date.parse('2026-12-25T23:59:59-03:00');
  const after=before+1000;
  const classic=resolveReadyTree(readyTrees.find(kit=>kit.slug==='natal-classico'));
  const snow=resolveReadyTree(readyTrees.find(kit=>kit.slug==='noite-nevada'));
  const discounts=holidayOffers([...classic.lines,...snow.lines],['natal-classico','natal-classico','noite-nevada'],before);
  assert.deepEqual(discounts.map(({cents})=>cents),[2402,2401]);
  assert.equal(classic.total-discounts[0].cents,4651);
  assert.equal(snow.total-discounts[1].cents,4214);
  assert.deepEqual(holidayOffers(classic.lines.slice(1),['natal-classico'],before),[]);
  assert.deepEqual(holidayOffers(classic.lines,['natal-classico'],after),[]);
  assert.equal(holidayGroup('pronta-natal-classico',classic.creation),'natal-classico');
  assert.equal(holidayGroup('pronta-natal-classico',{...classic.creation,lights:[]}),undefined);
  const classicWithSkirt=selectVariant(classic.creation,variantBySku.get('saia-pelucia-branca-90').variant);
  assert.equal(holidayGroup('pronta-natal-classico',classicWithSkirt),'natal-classico');
  const imperial=resolveReadyTree(readyTrees.find(kit=>kit.slug==='grande-natal-imperial'));
  assert.equal(holidayGroup('pronta-grande-natal-imperial',imperial.creation),'grande-natal-imperial');
  assert.equal(suggestAddon(classic.lines)?.sku,'saia-pelucia-branca-90');
  assert.equal(suggestAddon([{sku:'pinheiro-mesa-60',quantity:1}])?.sku,'fio-fada-5-branco-quente');
  assert.equal(suggestAddon([...classic.lines,{sku:'saia-pelucia-branca-90',quantity:1}]),undefined);
  assert.equal(suggestAddon([{sku:'bolas-prata-6',quantity:1}]),undefined);
  assert.deepEqual(orderPricing([{sku:'pinheiro-verde-180',quantity:1,unitPrice:13780}]),{subtotal:13780,discount:0,total:13780});
});

test('the JOTH leads with the two entry kits without dropping expensive or searchable variants',()=>{
  const ranked = rankBuilderVariants('baubles',180,'classic','pinheiro-verde-180');
  assert.deepEqual(ranked.slice(0,2).map(({variant})=>variant.sku),['bolas-vermelhas-8-6','bolas-douradas-8-6']);
  assert.deepEqual(new Set(ranked.map(({variant})=>variant.sku)),
    new Set(builderVariants.filter(({product})=>product.category==='baubles').map(({variant})=>variant.sku)));
  assert.equal(rankBuilderVariants('baubles',90,'compactGreen')[0].variant.sku,'bolas-circus-champanhe-6');
});

test('free express applies to complete eligible kits over R$85 within the R$100 cap',()=>{
  const now=salesEnd-1;
  assert.equal(kitHasFreeExpress(8500,now),false);
  assert.equal(kitHasFreeExpress(8501,now),true);
  assert.equal(kitHasFreeExpress(10000,now),true);
  assert.equal(kitHasFreeExpress(10001,now),false);
  assert.equal(deliveryFee('express',false,now),1500);
  assert.equal(deliveryFee('express',true,now),0);

  const eligible=readyTrees.filter(kit=>hasFreeExpressKit(resolveReadyTree(kit).lines,[kit.slug],now));
  assert.deepEqual(eligible.map(kit=>kit.slug),['bosque-esmeralda','inverno-prateado','grande-natal-imperial','noite-azul-esguia']);
  const imperial=eligible.find(kit=>kit.slug==='grande-natal-imperial');
  const {lines}=resolveReadyTree(imperial);
  assert.equal(hasFreeExpressKit(lines,[],now),false);
  assert.equal(hasFreeExpressKit(lines.slice(1),[imperial.slug],now),false);
  assert.equal(hasFreeExpressKit(lines,[imperial.slug],salesEnd),false);
});

test('pairs cost what the store announces, fit one Pix and leave cheap or large kits out',()=>{
  const kit=slug=>readyTrees.find(look=>look.slug===slug);
  const price=(a,b)=>kitPair(kit(a),kit(b))?.price;
  assert.equal(price('rosa-de-inverno','rosa-de-inverno'),10000);
  assert.equal(price('natal-classico','natal-classico'),8000);
  assert.equal(price('rosa-de-inverno','natal-classico'),9200);
  assert.equal(price('rosa-de-inverno','natal-de-mesa'),undefined);
  assert.equal(price('grande-natal-imperial','rosa-de-inverno'),undefined);
  const all=readyTrees.map(look=>look.slug);
  for(const look of readyTrees)for(const pair of pairsFor(look,all)) {
    assert.ok(pair.price<=campaignOrderLimit);
    const merchandise=pair.lines.reduce((sum,{sku,quantity})=>sum+quantity*variantBySku.get(sku).variant.price,0);
    assert.equal(merchandise-pair.discount,pair.price);
    assert.ok(pair.savings/(pair.savings+pair.price)<=.18);
  }
  assert.equal(pairsFor(kit('rosa-de-inverno'),['natal-classico']).length,1);
});

test('the showcase lists every kit once and starts with the campaign kit',()=>{
  const cards=readyTreeCards(null);
  const shown=showcaseOrder(cards).map(card=>card.look.slug);
  assert.deepEqual(shown.slice(0,7),['natal-de-mesa','doce-natal','oficina-do-noel','noite-nevada','natal-classico','grande-natal-imperial','rosa-de-inverno']);
  assert.equal(new Set(shown).size,cards.length);
  assert.equal(shown.length,cards.length);
});

test('kit pieces count what is delivered',()=>{
  const look=readyTrees.find(kit=>kit.slug==='rosa-de-inverno');
  assert.deepEqual(kitPieces(resolveReadyTree(look).lines),['18 bolas','1 enfeite','luzes']);
});

test('free shipping reaches Christmas through December 21 by upgrading to express',()=>{
  const at=value=>new Date(value+'-03:00');
  const full=value=>arrivalPromise(at(value)).full;
  assert.match(full('2026-12-18T10:00:00'),/23\/12, antes do Natal/);
  assert.match(full('2026-12-19T23:59:00'),/24\/12, antes do Natal/);
  assert.match(full('2026-12-20T00:01:00'),/23\/12, antes do Natal/);
  assert.match(full('2026-12-21T23:59:00'),/24\/12, antes do Natal/);
  assert.equal(full('2026-12-22T00:01:00'),'Pague hoje e receba até 27/12');
  const fee=value=>deliveryFee('express',false,+at(value));
  assert.deepEqual(['2026-12-19T23:59:59','2026-12-20T00:00:00','2026-12-21T23:59:59','2026-12-22T00:00:00'].map(fee),[1500,0,0,1500]);
});
