import assert from 'node:assert/strict';
import test from 'node:test';
import {variantBySku} from '../src/lib/shop/catalog.ts';
import {normalizeSaleLines,quoteOrder} from '../src/lib/shop/checkout.ts';
import {shippingQuote} from '../src/lib/shop/marketplace-shipping.ts';
import {readyTrees,resolveReadyTree} from '../src/lib/shop/ready-trees.ts';
import {validCep} from '../src/lib/shop/shipping.ts';
import {supplierListings} from '../src/lib/shop/supplier-listings.ts';

const imperial = resolveReadyTree(readyTrees.find(look=>look.slug==='grande-natal-imperial'));
const tree = {sku:'pinheiro-denso-luvinco-240',quantity:1};
const bulbs = {sku:'bolas-douradas-8-6',quantity:2};
const secondColor = {sku:'bolas-vermelhas-8-6',quantity:1};
const cep = '01001000';

test('validates CEP and aggregates quantities before quoting',()=>{
  assert.equal(validCep(' 01001-000 '),cep);
  for (const value of ['123','00000-000','01001.000','abc01001000',null,1001000]) assert.equal(validCep(value),null);
  assert.deepEqual(normalizeSaleLines([bulbs,{...bulbs,quantity:1}]),[{...bulbs,quantity:3}]);
  assert.ok(normalizeSaleLines([{sku:'missing',quantity:1}]).error);
  assert.ok(normalizeSaleLines([{...bulbs,quantity:0}]).error);
  assert.ok(normalizeSaleLines([{...bulbs,quantity:999},bulbs]).error);
});

test('the preview price reaches checkout and all variants have exact listing IDs',()=>{
  assert.equal(variantBySku.get(tree.sku).variant.price,9900);
  assert.equal(quoteOrder(imperial.lines,'sp').subtotal,19253);
  assert.equal(quoteOrder(imperial.lines,'sp').total,21743);
  assert.equal(Object.keys(supplierListings).length,variantBySku.size);
  for (const sku of variantBySku.keys()) assert.match(supplierListings[sku][0],/^MLB\d+$/);
});

test('preview shipping is explicitly simulated for the test CEPs only',async()=>{
  assert.deepEqual(await shippingQuote(imperial.lines,cep),{status:'simulation',price:2490,days:'5–8 dias úteis',separate:true});
  assert.deepEqual(await shippingQuote([tree],'50010000'),{status:'simulation',price:4290,days:'9–14 dias úteis',separate:false});
  assert.deepEqual(await shippingQuote([tree],'69980000'),{status:'unavailable',simulation:true});
  assert.deepEqual(await shippingQuote([tree],'20040002'),{status:'unavailable',simulation:false});
});

function supplierApi(optionsById,calls) {
  return async (url,options)=>{
    const request = new URL(url);
    assert.equal(request.origin,'https://api.mercadolibre.com');
    assert.equal(request.searchParams.get('zip_code'),cep);
    assert.equal(request.searchParams.has('quantity'),false);
    assert.equal(options.headers.Authorization,'Bearer test-only');
    const itemId = request.pathname.split('/')[2];
    calls.push(itemId);
    const optionsForId = optionsById[itemId];
    return optionsForId?Response.json({options:optionsForId}):Response.json({},{status:404});
  };
}
function address(list_cost,date='2030-12-17',extra={}) {
  return {currency_id:'BRL',shipping_option_type:'address',list_cost,cost:list_cost,
    estimated_delivery_time:{date},...extra};
}

test('requires coverage for every package and excludes discounted or unsupported rates',async()=>{
  const calls = [];
  const options = {MLB4090581659:[address(19.9,'2030-12-16',{cost:0}),address(2,'2030-12-15',{currency_id:'USD'}),address(1,'2030-12-15',{shipping_option_type:'agency'})],
    MLB5291271109:[address(10,'2030-12-20'),address(4,'2030-02-30')]};
  const config = {token:'test-only',fetcher:supplierApi(options,calls)};
  assert.deepEqual(await shippingQuote([tree,bulbs],cep,config),{status:'partial',covered:1,requested:3,separate:true});
  assert.deepEqual(calls,['MLB4090581659']);
  assert.deepEqual(await shippingQuote([tree,{...bulbs,quantity:1}],cep,config),
    {status:'estimated',price:2990,deliveryBy:'2030-12-20',separate:true});
  assert.deepEqual(await shippingQuote([tree,bulbs],cep,{...config,separatePurchases:'{"MLB5291271109":2}'}),
    {status:'estimated',price:3990,deliveryBy:'2030-12-20',separate:true});
  assert.deepEqual(await shippingQuote([tree,bulbs,secondColor],cep,config),{status:'partial',covered:1,requested:4,separate:true});
});

test('a missing seller response never becomes a free or simulated quote',async()=>{
  const calls = [];
  const config = {token:'test-only',fetcher:supplierApi({MLB4090581659:[address(0)]},calls)};
  assert.deepEqual(await shippingQuote([tree],cep,config),{status:'estimated',price:0,deliveryBy:'2030-12-17',separate:false});
  assert.deepEqual(await shippingQuote([secondColor],cep,config),{status:'unavailable',simulation:false});
  assert.deepEqual(await shippingQuote([tree,secondColor],cep,config),{status:'partial',covered:1,requested:2,separate:true});
});
