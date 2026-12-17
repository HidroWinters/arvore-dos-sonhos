import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHmac,randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {christmasShippingCondition,deliveryAfterAddress,deliveryPhase,deliveryWindow,pixSeconds,salesCalendar} from '../src/lib/shop/delivery-window.ts';
import {checkDeliveryAddress} from '../src/lib/shop/delivery-address.ts';
import {checkTichuConnection,readTichuNotice,recoverTichuPix,verifyTichuSignature,tichuRequest} from '../src/lib/shop/tichupay.ts';
import {automaticOrderMail,mailConfigured,manualTracking,pilotOnly,saleMode} from '../src/lib/shop/commercial.ts';

test('the commercial pilot is distinct from local previews and hosted demos', t=>{
  const keys=['ARVORE_COMMERCE_MODE','ARVORE_COMMERCE_PILOT','ARVORE_TRACKING_DELIVERY','NETLIFY','VERCEL','RESEND_API_KEY','ARVORE_MAIL_FROM'];
  const original=keys.map(key=>process.env[key]);
  t.after(()=>keys.forEach((key,index)=>{
    if(original[index]===undefined) delete process.env[key];
    else process.env[key]=original[index];
  }));
  keys.forEach(key=>delete process.env[key]);
  process.env.ARVORE_COMMERCE_MODE='preview';
  process.env.ARVORE_COMMERCE_PILOT='1';
  assert.equal(saleMode(),'preview');
  assert.equal(pilotOnly(),false);
  process.env.NETLIFY='true';
  assert.equal(saleMode(),'off');
  process.env.ARVORE_COMMERCE_MODE='live';
  assert.equal(pilotOnly(),true);
  assert.equal(mailConfigured(),false);
  process.env.RESEND_API_KEY='test-key';
  process.env.ARVORE_MAIL_FROM='test@example.com';
  assert.equal(mailConfigured(),true);
  assert.equal(automaticOrderMail(),true);
  process.env.ARVORE_TRACKING_DELIVERY='manual';
  assert.equal(manualTracking(),true);
  assert.equal(automaticOrderMail(),false);
  delete process.env.ARVORE_COMMERCE_PILOT;
  assert.equal(pilotOnly(),false);
});

test('manual address checks known CEP ranges and separated ranges without a lookup service',()=>{
  assert.deepEqual(checkDeliveryAddress('01001-000','AM'),{
    field:'cep',message:'Este CEP pertence a SP, mas o estado selecionado é AM. Confira o CEP e o estado.',
  });
  for(const [cep,uf] of [['01001-000','SP'],['69005-010','AM'],['69400-000','AM'],['69301-010','RR'],
    ['72000-000','DF'],['73000-000','DF'],['72800-000','GO'],['73700-000','GO'],['76900-000','RO']]) {
    assert.equal(checkDeliveryAddress(cep,uf),null);
  }
  assert.equal(checkDeliveryAddress('00000000','SP').field,'cep');
  assert.equal(checkDeliveryAddress('01001000','').field,'uf');
});

test('Christmas claim and Pix validity follow the Brasília calendar through both cutoffs',()=>{
  const lastChristmas=new Date('2026-12-20T02:59:35Z');
  const promised=deliveryWindow(lastChristmas);
  assert.equal(promised.by,'2026-12-24');
  assert.equal(promised.christmas,true);
  assert.equal(pixSeconds(lastChristmas.toISOString(),promised.paymentBy,lastChristmas,9),16);
  const afterChristmas=new Date('2026-12-20T03:00:00Z');
  assert.equal(deliveryWindow(afterChristmas).christmas,false);
  assert.equal(deliveryWindow(afterChristmas).by,'2026-12-25');
  assert.equal(pixSeconds(lastChristmas.toISOString(),promised.paymentBy,afterChristmas),0);
  const lastSale=new Date('2026-12-26T02:50:00Z');
  const lastOffer=deliveryWindow(lastSale);
  assert.equal(lastOffer.by,'2026-12-30');
  assert.equal(salesCalendar(lastSale).closed,false);
  assert.equal(pixSeconds(lastSale.toISOString(),lastOffer.paymentBy,lastSale),600);
  const closed=new Date('2026-12-26T03:00:00Z');
  assert.equal(salesCalendar(closed).closed,true);
  assert.equal(pixSeconds(lastSale.toISOString(),undefined,closed),0);
  assert.equal(deliveryWindow(new Date('2026-12-11T16:00:00Z')).by,'2026-12-16');
  assert.match(christmasShippingCondition('standard'),/19\/12 às 23h59/);
});

test('nationwide express charges R$15 once and extends the Christmas cutoff by two days',()=>{
  const now=new Date('2026-12-20T03:00:00Z');
  const standard=deliveryWindow(now,'standard');
  const express=deliveryWindow(now,'express');
  assert.equal(deliveryPhase(+now),'express');
  assert.equal(standard.shippingCents,0);
  assert.equal(standard.by,'2026-12-25');
  assert.equal(standard.christmas,false);
  assert.equal(express.shippingCents,1500);
  assert.equal(express.by,'2026-12-23');
  assert.equal(express.christmas,true);
  const last=new Date('2026-12-22T02:59:59Z');
  assert.equal(deliveryPhase(+last),'express');
  assert.equal(deliveryWindow(last,'express').by,'2026-12-24');
  assert.equal(deliveryWindow(last,'express').christmas,true);
  const next=new Date(+last+1000);
  assert.equal(deliveryPhase(+next),'regular');
  assert.equal(deliveryWindow(next,'express').christmas,false);
  assert.equal(pixSeconds(last.toISOString(),deliveryWindow(last,'express').paymentBy,next),0);
  assert.equal(deliveryPhase(Date.parse('2026-12-26T03:00:00Z')),'off');
  assert.match(christmasShippingCondition('express',0),/Expresso grátis.*21\/12 às 23h59/);
});

test('a paid order preserves its date on the same Brasília day and updates only delivery after midnight',()=>{
  const paidAt='2026-12-22T02:45:00Z';
  const quote=deliveryWindow(new Date(paidAt),'express',0);
  assert.deepEqual(deliveryAfterAddress(quote,paidAt,new Date('2026-12-22T02:59:59Z')),quote);
  assert.deepEqual(deliveryAfterAddress(quote,paidAt,new Date('2026-12-22T03:00:00Z')),
    {...quote,from:'2026-12-25',by:'2026-12-25',christmas:false});
  assert.equal(deliveryAfterAddress(quote,paidAt,new Date('2026-12-27T15:00:00Z')).by,'2026-12-30');
});

test('TichuPay validates raw bytes and keeps the same external reference on retry',async()=>{
  const raw=Buffer.from('{ "event": "payment.confirmed" }');
  const epoch=1780000000;
  const secret='local-fixture';
  const mac=createHmac('sha256',secret).update(epoch+'.').update(raw).digest('hex');
  const header='t='+epoch+',v1='+mac;
  assert.equal(verifyTichuSignature(raw,header,secret,epoch*1000),true);
  assert.equal(verifyTichuSignature(Buffer.from('{"event":"payment.confirmed"}'),header,secret,epoch*1000),false);
  assert.equal(verifyTichuSignature(raw,header,secret,(epoch+301)*1000),false);
  assert.equal(verifyTichuSignature(raw,header.replace(mac,'aa'),secret,epoch*1000),false);
  const ids=[];
  const create=(url,options)=>{
    assert.equal(url,'https://tichupay.com/api/pix/create');
    assert.equal(options.headers['x-api-key'],'test-key');
    const {external_id}=JSON.parse(options.body);
    ids.push(external_id);
    return Promise.resolve(Response.json({transaction:{id:'1',txid:'abc',external_id,amount:50,status:'pending',expires_at:'2026-12-24T10:00:00Z'}}));
  };
  const shortError=async()=>new Response('',{status:503});
  await assert.rejects(()=>tichuRequest('test-key','create',{external_id:'ADS-1'},shortError));
  await tichuRequest('test-key','create',{external_id:'ADS-1'},create);
  await tichuRequest('test-key','create',{external_id:'ADS-1'},create);
  assert.deepEqual(ids,['ADS-1','ADS-1']);
});

test('TichuPay connection probe only reads and returns no wallet or credential data',async()=>{
  assert.equal(await checkTichuConnection(undefined,()=>assert.fail('No request without a key')),'missing');
  const check=(response)=>checkTichuConnection('merchant-test-key',async(url,options)=>{
    assert.equal(url,'https://tichupay.com/api/wallet');
    assert.equal(options.method,'GET');
    assert.equal(options.redirect,'error');
    assert.equal(options.headers['x-api-key'],'merchant-test-key');
    assert.equal(options.body,undefined);
    return response;
  });
  assert.equal(await check(Response.json({success:true,available:999.22})),'connected');
  assert.equal(await check(new Response(null,{status:401})),'invalid');
  assert.equal(await check(new Response(null,{status:503})),'unavailable');
  assert.equal(await check(Response.json({success:false})),'unavailable');
});

test('only documented Pix confirmation payloads can enter order reconciliation',()=>{
  const body={event:'payment.confirmed',status:'paid',external_id:'ADS-order-1',transaction_id:'gateway-1',
    txid:'tx-1',amount:335.77,payer_name:'Private payer'};
  assert.deepEqual(readTichuNotice(body),{externalId:'ADS-order-1',id:'gateway-1',txid:'tx-1',amount:335.77});
  assert.equal(readTichuNotice({...body,external_id:null}),null);
  assert.equal(readTichuNotice({...body,event:'withdrawal.completed'}),null);
  for(const invalid of [{status:'pending'},{transaction_id:''},{txid:undefined},{amount:335.771},{amount:'335.77'}]) {
    assert.throws(()=>readTichuNotice({...body,...invalid}),/inválida/);
  }
});

test('Pix recovery reuses its external reference and waits for verified expiration before reissue',async()=>{
  const external_id='order-1';
  const attempt={external_id,created_at:'2026-12-08T15:00:00Z',state:'creating',gateway_id:null,txid:null,expires_at:null};
  const payment={external_id,id:'gateway-1',txid:'tx-1',amount:50,status:'pending',expires_at:'2026-12-08T15:30:00Z'};
  const options={key:'test-key',attempt,delivery:deliveryWindow(new Date(attempt.created_at)),
    create:{amount:50,description:'Pedido',webhook_url:'https://example.test/pix'}};
  const clock=(time)=>()=>new Date('2026-12-08T'+time+'Z');
  const missing=async()=>new Response('',{status:404});
  assert.deepEqual(await recoverTichuPix({...options,clock:clock('15:05:00'),fetcher:async(url,request)=>{
    assert.equal(request.headers['x-api-key'],'test-key');
    if(request.method==='GET') {
      assert.equal(url,'https://tichupay.com/api/pix/'+external_id);
      return missing();
    }
    assert.equal(request.method,'POST');
    assert.equal(JSON.parse(request.body).external_id,external_id);
    return Response.json({transaction:payment});
  }}),{payment});
  assert.deepEqual(await recoverTichuPix({...options,clock:clock('15:32:00'),fetcher:async(_,request)=>{
    assert.equal(request.method,'GET');
    return Response.json(payment);
  }}),{payment});
  assert.deepEqual(await recoverTichuPix({...options,clock:clock('15:32:00'),fetcher:async()=>
    Response.json({...payment,status:'expired'})}),{payment:{...payment,status:'expired'}});
  assert.deepEqual(await recoverTichuPix({...options,clock:clock('15:30:30'),fetcher:missing}),{waiting:true});
  assert.deepEqual(await recoverTichuPix({...options,clock:clock('15:31:01'),fetcher:missing}),{confirmedMissing:true});
  assert.deepEqual(await recoverTichuPix({...options,attempt:{...attempt,gateway_id:'gateway-1'},clock:clock('15:31:01'),fetcher:missing}),{waiting:true});
  await assert.rejects(recoverTichuPix({...options,clock:clock('15:31:01'),fetcher:async()=>new Response('',{status:503})}));
});

test('commercial migration makes attempts and mail idempotent and rejects private access',async()=>{
  const db=new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create role service_role;');
    await db.exec(await readFile(new URL('../supabase/migrations/202612080001_commercial.sql',import.meta.url),'utf8'));
    await db.exec(await readFile(new URL('../supabase/migrations/202612080002_pix_recovery.sql',import.meta.url),'utf8'));
    await db.exec(await readFile(new URL('../supabase/migrations/202612080003_pix_reconciliation.sql',import.meta.url),'utf8'));
    await db.exec(await readFile(new URL('../supabase/migrations/202612090001_manual_tracking.sql',import.meta.url),'utf8'));
    await db.exec('set role anon');
    await assert.rejects(db.query('select * from public.shop_orders'));
    await assert.rejects(db.query('select public.shop_rate($1,$2,$3)',['x',1,60]));
    await assert.rejects(db.query('select public.shop_expire_missing_pix($1)',['x']));
    await assert.rejects(db.query('select * from public.shop_open_payment_attempts()'));
    await db.exec('reset role');
    const status=(sql,args)=>db.query(sql,args).then(({rows})=>rows[0]?.result);
    const create=(generation,access='secret-access',track='secret-tracking')=>status(
      'select public.shop_begin($1,$2,$3,$4,$5,$6,$7,$8) result',
      [access,track,{name:'Comprador'},[{sku:'tree',quantity:2}],5000,{by:'2026-12-18'},'offer-'+generation,generation]);
    const first=await create(1);
    assert.equal((await create(1)).payment.external_id,first.payment.external_id);
    assert.match((await create(2)).error,/em andamento/);
    const observe=(external,state,amount=5000)=>status('select public.shop_observe($1,$2,$3,$4,$5,$6,$7,$8,$9) result',
      [external,'t-'+external,'tx-'+external,state,amount,state==='paid'?'2024-12-08T15:00:00Z':null,null,null,'2024-12-08T15:30:00Z']);
    assert.equal(await observe(first.payment.external_id,'expired'),'expired');
    const second=await create(2);
    assert.notEqual(second.payment.external_id,first.payment.external_id);
    assert.equal(await observe(second.payment.external_id,'paid'),'paid');
    assert.equal(await observe(second.payment.external_id,'paid'),'paid');
    assert.equal((await db.query('select id from public.shop_mail')).rows.length,2);
    const save=(quantity)=>status('select public.shop_save_volume($1,$2,$3,$4,$5,$6,$7,$8) result',
      [second.order.id,randomUUID(),'Teste','TEST-1','2024-12-08T16:00:00Z','2024-12-10','shipped',[{sku:'tree',quantity}]]);
    assert.match(await save(3),/excede/);
    assert.equal(await save(1),null);
    const manual=await status('select public.shop_begin($1,$2,$3,$4,$5,$6,$7,$8,$9) result',
      ['manual-access','manual-track',{name:'Comprador'},[{sku:'tree',quantity:2}],5000,{by:'2026-12-18'},'offer-1',1,false]);
    assert.equal(manual.order.email_automatic,false);
    assert.equal((await create(1,'manual-access','manual-track')).order.email_automatic,false);
    assert.equal(await observe(manual.payment.external_id,'paid'),'paid');
    assert.equal(await observe(manual.payment.external_id,'paid'),'paid');
    for(let index=0;index<2;index++) {
      assert.equal(await status('select public.shop_save_volume($1,$2,$3,$4,$5,$6,$7,$8) result',
        [manual.order.id,randomUUID(),'Teste','MANUAL-'+index,'2024-12-08T16:00:00Z','2024-12-10','shipped',[{sku:'tree',quantity:1}]]),null);
    }
    assert.equal((await db.query('select id from public.shop_mail where order_id=$1',[manual.order.id])).rows.length,0);
    assert.equal((await db.query('select id from public.shop_volumes where order_id=$1',[manual.order.id])).rows.length,2);
    const mismatch=await create(1,'other-access','other-tracking');
    assert.equal(await observe(mismatch.payment.external_id,'paid',4999),'review');
    assert.equal((await db.query('select paid_at from public.shop_orders where id=$1',[mismatch.order.id])).rows[0].paid_at,null);
    const expire=(external)=>status('select public.shop_expire_missing_pix($1) result',[external]);
    const missing=await create(1,'lost-connection','lost-track');
    const age=(external)=>db.query("update public.shop_payments set created_at=now() - interval '32 minutes' where external_id=$1",[external]);
    assert.equal(await expire(missing.payment.external_id),false);
    await age(missing.payment.external_id);
    assert.equal(await expire(missing.payment.external_id),true);
    const replacement=await create(2,'lost-connection','lost-track');
    assert.notEqual(replacement.payment.external_id,missing.payment.external_id);
    assert.equal((await create(2,'lost-connection','lost-track')).payment.external_id,replacement.payment.external_id);
    assert.equal(await observe(missing.payment.external_id,'paid'),'review');
    const known=await create(1,'known-charge','known-track');
    await age(known.payment.external_id);
    assert.equal(await observe(known.payment.external_id,'pending'),'pending');
    assert.equal(await expire(known.payment.external_id),false);
    // A review changes the order while its payment can stay in 'creating' or 'pending'.
    for(let index=0;index<11;index++) {
      const held=await create(1,'held-'+index,'held-track-'+index);
      assert.equal(await observe(held.payment.external_id,'paid',4999),'review');
    }
    const open=await create(1,'open-order','open-track');
    await db.exec('alter role service_role bypassrls; set role service_role;');
    const queue=await db.query('select external_id from public.shop_open_payment_attempts()');
    assert.deepEqual(queue.rows.map(row=>row.external_id),[open.payment.external_id,known.payment.external_id]);
  } finally {await db.close()}
});
