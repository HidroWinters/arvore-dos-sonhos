import 'server-only';
import {createClient} from '@supabase/supabase-js';
import {readFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import type {PGlite} from '@electric-sql/pglite';
import {saleMode} from './commercial';

type Scalar=string|number|boolean;
type Filters={eq?:Record<string,Scalar>; in?:Record<string,Scalar[]>; order?:string; desc?:boolean; limit?:number; offset?:number};
type DbResult={error:unknown;data:unknown};
type Fields=Record<string,unknown>;
type Database={public:{
  Tables:Record<string,{Row:Fields;Insert:Fields;Update:Fields;Relationships:[]}>;
  Views:Record<never,never>;
  Functions:Record<string,{Args:Fields;Returns:unknown}>;
}};
let local:Promise<PGlite>|undefined;
let live:ReturnType<typeof createClient<Database>>|undefined;

function hosted() {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key) throw new Error('Banco comercial indisponível.');
  return live??=createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}

function previewDb() {
  return local??=openPreview().catch(error=>{local=undefined;throw error});
}

async function openPreview() {
  const base=join(/* turbopackIgnore: true */process.cwd(),'.local');
  await mkdir(base,{recursive:true});
  // The local preview uses the installed dev dependency, outside the hosted bundle.
  const {PGlite}=await import(/* webpackIgnore: true */ '@electric-sql/pglite');
  const db=new PGlite(join(base,'commerce-preview-v2'));
  await db.waitReady;
  const exists=await db.query<{name:string|null}>("select to_regclass('public.shop_orders') as name");
  if(!exists.rows[0]?.name) {
    const migration=await readFile(join(/* turbopackIgnore: true */process.cwd(),'supabase','migrations','202612080001_commercial.sql'),'utf8');
    await db.exec("begin; create role anon; create role authenticated; create role service_role; "+migration+" commit;");
  }
  const recovery=await db.query<{name:string|null}>("select to_regprocedure('public.shop_expire_missing_pix(text)') as name");
  if(!recovery.rows[0]?.name) {
    const migration=await readFile(join(/* turbopackIgnore: true */process.cwd(),'supabase','migrations','202612080002_pix_recovery.sql'),'utf8');
    await db.exec('begin; '+migration+' commit;');
  }
  const reconciliation=await db.query<{name:string|null}>("select to_regprocedure('public.shop_open_payment_attempts()') as name");
  if(!reconciliation.rows[0]?.name) {
    const migration=await readFile(join(/* turbopackIgnore: true */process.cwd(),'supabase','migrations','202612080003_pix_reconciliation.sql'),'utf8');
    await db.exec('begin; '+migration+' commit;');
  }
  const tracking=await db.query<{name:string|null}>("select to_regprocedure('public.shop_queue_automatic_mail()') as name");
  if(!tracking.rows[0]?.name) {
    const migration=await readFile(join(/* turbopackIgnore: true */process.cwd(),'supabase','migrations','202612090001_manual_tracking.sql'),'utf8');
    await db.exec('begin; '+migration+' commit;');
  }
  return db;
}

const read=<T>({error,data}:DbResult):T=>{
  if(error) throw new Error('Falha no banco comercial.',{cause:error});
  return data as T;
};

export async function rows<T>(table:string, filters:Filters={}):Promise<T[]> {
  if(saleMode()==='preview') {
    const db=await previewDb();
    const args:unknown[]=[];
    const eq=Object.entries(filters.eq??{}).map(([key,value])=>key+'=$'+args.push(value));
    const multiple=Object.entries(filters.in??{}).map(([key,value])=>key+'=any($'+args.push(value)+')');
    const conditions=[...eq,...multiple];
    const where=conditions.length?' where '+conditions.join(' and '):'';
    const order=filters.order?' order by '+filters.order+(filters.desc?' desc':' asc')+' nulls first':'';
    const limit=filters.limit?' limit '+Number(filters.limit):'';
    const offset=filters.offset?' offset '+Number(filters.offset):'';
    return (await db.query<T>('select * from public.'+table+where+order+limit+offset,args)).rows;
  }
  let query=hosted().from(table).select('*');
  for(const [key,value] of Object.entries(filters.eq??{})) query=query.eq(key,value);
  for(const [key,value] of Object.entries(filters.in??{})) query=query.in(key,value);
  if(filters.order) query=query.order(filters.order,{ascending:!filters.desc,nullsFirst:true});
  if(filters.limit) query=query.range(filters.offset??0,(filters.offset??0)+filters.limit-1);
  return read<T[]>(await query);
}

export async function rpc<T>(fn:string,args:Record<string,unknown>={}):Promise<T> {
  if(saleMode()==='preview') {
    const db=await previewDb();
    const names=Object.keys(args).map((key,index)=>key+'=> $'+(index+1)).join(',');
    if(fn==='shop_claim_mail'||fn==='shop_open_payment_attempts') return (await db.query('select * from public.'+fn+'()')).rows as T;
    return (await db.query<{result:T}>('select public.'+fn+'('+names+') as result',Object.values(args))).rows[0].result;
  }
  return read<T>(await hosted().rpc(fn,args));
}

export async function write(table:string,values:Fields, operation:'upsert'|'update'|'delete', keys:Record<string,Scalar>) {
  if(saleMode()==='preview') {
    const db=await previewDb();
    const entries=Object.entries(values);
    const args:unknown[]=operation==='delete'?[]:entries.map(([,value])=>value);
    const fields=entries.map(([key])=>key);
    const filter=Object.entries(keys).map(([key,value])=>key+'=$'+args.push(value)).join(' and ');
    const substitutions=entries.map((_,i)=>'$'+(i+1)).join(',');
    // The table and column names are constants supplied by server code.
    if(operation==='upsert') {
      const keyNames=Object.keys(keys);
      const changes=fields.filter(field=>!keyNames.includes(field)).map(field=>field+'=excluded.'+field);
      await db.query('insert into public.'+table+'('+fields.join(',')+') values('+substitutions+') on conflict('+keyNames.join(',')+') '+(changes.length?'do update set '+changes.join(','):'do nothing'),args.slice(0,entries.length));
    } else if(operation==='update') {
      await db.query('update public.'+table+' set '+fields.map((field,i)=>field+'=$'+(i+1)).join(',')+' where '+filter,args);
    } else await db.query('delete from public.'+table+' where '+filter,args);
    return;
  }
  if(operation==='upsert') {
    read(await hosted().from(table).upsert(values,{onConflict:Object.keys(keys).join(',')}));
    return;
  }
  let query=operation==='update'?hosted().from(table).update(values):hosted().from(table).delete();
  for(const [key,value] of Object.entries(keys)) query=query.eq(key,value);
  read(await query);
}
