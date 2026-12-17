import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('migration, constraints and access policies execute in PostgreSQL', async () => {
 const db = new PGlite();
 try {
 await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; grant usage on schema auth,public to anon,authenticated; grant execute on function auth.uid() to anon,authenticated;`);
 await db.exec(await readFile(new URL('../supabase/migrations/202611080001_foundation.sql',import.meta.url),'utf8'));
 const alice='00000000-0000-0000-0000-000000000001',bob='00000000-0000-0000-0000-000000000002';
 await db.exec(`insert into auth.users values ('${alice}'),('${bob}'); insert into public.admin_members values('${bob}'); insert into public.customers(id,name) values('${alice}','Alice'),('${bob}','Bob'); insert into public.trees(name,slug,base_price_cents,is_active) values('Active','active',9990,true),('Draft','draft',9990,false);`);
 await db.exec('set role anon');
 assert.equal((await db.query('select * from public.trees')).rows.length,1);
 await assert.rejects(db.exec(`insert into public.trees(name,slug,base_price_cents) values('Attack','attack',1)`));
 await assert.rejects(db.query('select * from public.customers'));
 await db.exec(`reset role; set role authenticated; set request.jwt.claim.sub = '${alice}'`);
 assert.deepEqual((await db.query('select name from public.customers')).rows,[{name:'Alice'}]);
 assert.equal((await db.query('select public.is_admin() as admin')).rows[0].admin,false);
 await assert.rejects(db.exec(`insert into public.admin_members values('${alice}')`));
 await assert.rejects(db.exec(`insert into public.trees(name,slug,base_price_cents) values('Attack','attack',1)`));
 await assert.rejects(db.exec(`insert into public.orders(user_id,subtotal_cents,shipping_snapshot,customization_snapshot,payment_status) values('${alice}',1,'{}','{}','paid')`));
 await db.exec(`update public.customers set name='Attack' where id='${bob}'`);
 await db.exec(`set request.jwt.claim.sub = '${bob}'`);
 assert.equal((await db.query('select public.is_admin() as admin')).rows[0].admin,true);
 assert.equal((await db.query('select * from public.trees')).rows.length,2);
 assert.equal((await db.query(`select name from public.customers where id='${bob}'`)).rows[0].name,'Bob');
 await db.exec(`insert into public.trees(name,slug,base_price_cents) values('Admin tree','admin-tree',1)`);
 await assert.rejects(db.exec(`insert into public.trees(name,slug,base_price_cents) values('Negative','negative',-1)`));
 await db.exec(`reset role`);
 const tree=(await db.query(`select id from public.trees where slug='active'`)).rows[0].id;
 const size=(await db.query(`insert into public.tree_sizes(tree_id,size_name,height_cm,price_cents) values('${tree}','6 FT',182.88,9990) returning id`)).rows[0].id;
 await db.exec(`insert into public.customizations(user_id,tree_id,tree_size_id) values('${alice}','${tree}','${size}'),('${bob}','${tree}','${size}')`);
 await db.exec(`set role authenticated; set request.jwt.claim.sub='${alice}'`);
 assert.equal((await db.query('select * from public.customizations')).rows.length,1);
 await assert.rejects(db.exec(`insert into public.customizations(user_id,tree_id,tree_size_id) values('${bob}','${tree}','${size}')`));
 } finally { await db.close(); }
});
