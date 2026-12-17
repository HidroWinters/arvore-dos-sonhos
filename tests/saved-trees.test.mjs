
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {importLegacyTree,readTrees} from '../src/lib/shop/saved.ts';

test('legacy storage is imported once and left intact',()=>{
  const legacy = JSON.stringify({height:'6 FT',ruby:2,gold:3,bows:1,lights:true,topper:false});
  const values = new Map([['christmas-creation',legacy]]);
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{
    configurable:true,
    value:{getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)},
  });
  try {
    const imported = importLegacyTree();
    assert.equal(imported.length,1);
    assert.equal(imported[0].creation.decorations.length,6);
    assert.deepEqual(imported[0].creation.lights,[{slot:0,sku:'warm',mode:'steady',variantSku:'fio-fada-5-branco-quente'}]);
    assert.equal(values.get('christmas-creation'),legacy);
    assert.deepEqual(importLegacyTree(),imported);
    assert.deepEqual(readTrees(),imported);
  } finally {
    if (originalStorage) Object.defineProperty(globalThis,'localStorage',originalStorage);
    else delete globalThis.localStorage;
  }
});

