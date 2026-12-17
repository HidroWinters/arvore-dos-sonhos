import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {quoteOrder} from '../src/lib/shop/checkout.ts';
import {changeDemoOrder,demoOrderDetail,demoOrders,existingDemoOrder,recordDemoOrder} from '../src/lib/shop/demo-orders.ts';
import {createDemoSession,passwordMatches,validDemoSession} from '../src/lib/shop/demo-admin.ts';

const directory=mkdtempSync(join(tmpdir(),'arvore-demo-'));
process.env.ARVORE_DEMO_DB=join(directory,'orders.sqlite');
after(()=>{try {rmSync(directory,{recursive:true,force:true});} catch {}});

test('confirmed order is idempotent, survives another process and records separate statuses',()=>{
  const receipt={...quoteOrder([{sku:'mini-tambores-prata-37-6',quantity:125}],'sp'),reference:'DEMO-ORDER-1'};
  assert.deepEqual(recordDemoOrder('attempt-1','fingerprint',receipt),receipt);
  assert.deepEqual(recordDemoOrder('attempt-1','fingerprint',receipt),receipt);
  assert.equal(existingDemoOrder('attempt-1','other'),'conflict');
  assert.equal(demoOrders().unread,1);
  const {id}=demoOrders().orders[0];
  assert.equal(demoOrderDetail(id).items[0].packages,125);
  const shipment={supplierOrder:'TESTE-ML-01',carrier:'',tracking:''};
  assert.match(changeDemoOrder(id,{type:'shipment',shipment}),/Aprove/);
  assert.equal(changeDemoOrder(id,{type:'read'}),null);
  assert.equal(demoOrders().unread,0);
  assert.equal(changeDemoOrder(id,{type:'payment',payment:'refused'}),null);
  assert.equal(changeDemoOrder(id,{type:'payment',payment:'pending'}),null);
  assert.equal(changeDemoOrder(id,{type:'payment',payment:'paid'}),null);
  assert.equal(changeDemoOrder(id,{type:'shipment',shipment}),null);
  const [{id:volume}]=demoOrderDetail(id).shipments;
  assert.equal(changeDemoOrder(id,{type:'shipment',shipment:{...shipment,id:volume,carrier:'Transportadora teste',tracking:'TESTE001'}}),null);
  assert.equal(changeDemoOrder(id,{type:'shipment',shipment:{supplierOrder:'TESTE-ML-02',carrier:'Outra',tracking:'TESTE002'}}),null);
  assert.equal(changeDemoOrder(id,{type:'payment',payment:'refunded'}),null);
  assert.equal(demoOrderDetail(id).shipments.length,2);
  assert.match(demoOrderDetail(id).events[0].message,/Reembolsado/);
  assert.match(changeDemoOrder(id,{type:'shipment',shipment}),/Aprove/);
  const result=spawnSync(process.execPath,['--input-type=module','-e',
    "import {demoOrders} from './src/lib/shop/demo-orders.ts'; console.log(JSON.stringify(demoOrders()));"],{encoding:'utf8'});
  assert.equal(result.status,0,result.stderr);
  const persisted=JSON.parse(result.stdout);
  assert.equal(persisted.orders.length,1);
  assert.equal(persisted.orders[0].payment,'refunded');
});

test('admin session requires the configured password and a valid signature',()=>{
  process.env.ARVORE_DEMO_ADMIN_PASSWORD='password-for-isolated-test';
  assert.equal(passwordMatches('wrong'),false);
  assert.equal(passwordMatches('password-for-isolated-test'),true);
  const session=createDemoSession();
  assert.equal(validDemoSession(session),true);
  assert.equal(validDemoSession(session+'x'),false);
  delete process.env.ARVORE_DEMO_ADMIN_PASSWORD;
  assert.equal(validDemoSession(session),false);
});
