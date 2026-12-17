import {mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {variantBySku} from './catalog.ts';
import {deliveryScenarios,type Receipt} from './checkout.ts';
import {paymentActions,paymentLabels,type Payment} from './demo-status.ts';
type Item = {sku:string;name:string;variant:string;packages:number;units:number;price:number};
type Shipment = {id:number;supplierOrder:string;carrier:string;tracking:string};
type Event = {at:string;message:string};
type OrderRow = {id:number;reference:string;receipt:string;items:string;created:string;payment:Payment;seen:number;destination:string};
export type DemoOrder = ReturnType<typeof readOrder>;

let database:DatabaseSync|undefined;
function db() {
  if(database) return database;
  const file=resolve(/* turbopackIgnore: true */ process.env.ARVORE_DEMO_DB || '.local/demo-orders.sqlite');
  mkdirSync(dirname(file),{recursive:true});
  const connection=new DatabaseSync(file);
  connection.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=5000;
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS demo_orders (
      id INTEGER PRIMARY KEY, attempt TEXT NOT NULL UNIQUE, fingerprint TEXT NOT NULL,
      reference TEXT NOT NULL UNIQUE, receipt TEXT NOT NULL, items TEXT NOT NULL, destination TEXT NOT NULL,
      created TEXT NOT NULL, payment TEXT NOT NULL DEFAULT 'pending', seen INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS demo_events (
      id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES demo_orders(id),
      at TEXT NOT NULL, message TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS demo_shipments (
      id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES demo_orders(id),
      supplierOrder TEXT NOT NULL, carrier TEXT NOT NULL, tracking TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS demo_events_order ON demo_events(order_id,id);
    CREATE INDEX IF NOT EXISTS demo_shipments_order ON demo_shipments(order_id,id);
  `);
  database=connection;
  return connection;
}

function transaction<T>(work:(connection:DatabaseSync)=>T) {
  const connection=db();
  connection.exec('BEGIN IMMEDIATE');
  try {
    const value=work(connection);
    connection.exec('COMMIT');
    return value;
  } catch(error) {
    connection.exec('ROLLBACK');
    throw error;
  }
}

function log(connection:DatabaseSync,id:number,message:string) {
  connection.prepare('INSERT INTO demo_events(order_id,at,message) VALUES(?,?,?)').run(id,new Date().toISOString(),message);
}

export function existingDemoOrder(attempt:string,fingerprint:string):Receipt|'conflict'|undefined {
  const row=db().prepare('SELECT fingerprint,receipt FROM demo_orders WHERE attempt=?').get(attempt);
  if(row) return row.fingerprint===fingerprint ? JSON.parse(String(row.receipt)) as Receipt : 'conflict';
}

export function recordDemoOrder(attempt:string,fingerprint:string,receipt:Receipt) {
  return transaction(connection=>{
    const existing=existingDemoOrder(attempt,fingerprint);
    if(existing) return existing;
    const items=receipt.lines.map(({sku,quantity}):Item=>{
      const {product,variant}=variantBySku.get(sku)!;
      return {sku,name:product.name,variant:variant.label,packages:quantity,units:variant.units,price:variant.price};
    });
    const entry=connection.prepare(`INSERT INTO demo_orders(attempt,fingerprint,reference,receipt,items,destination,created)
      VALUES(?,?,?,?,?,?,?)`).run(attempt,fingerprint,receipt.reference,JSON.stringify(receipt),JSON.stringify(items),
      deliveryScenarios[receipt.destination].label,new Date().toISOString());
    log(connection,Number(entry.lastInsertRowid),'Pedido de teste recebido. Pagamento pendente.');
    return receipt;
  });
}

function readOrder(row:OrderRow) {
  return {...row,receipt:JSON.parse(row.receipt) as Receipt,items:JSON.parse(row.items) as Item[]};
}

export function demoOrders() {
  const connection=db();
  const rows=connection.prepare('SELECT id,reference,receipt,items,created,payment,seen,destination FROM demo_orders ORDER BY id DESC LIMIT 100').all() as OrderRow[];
  const unread=Number(connection.prepare('SELECT count(*) AS total FROM demo_orders WHERE seen=0').get()?.total);
  return {orders:rows.map(readOrder),unread};
}

export function demoOrderDetail(id:number) {
  const connection=db();
  const row=connection.prepare('SELECT id,reference,receipt,items,created,payment,seen,destination FROM demo_orders WHERE id=?').get(id) as OrderRow|undefined;
  if(!row)return null;
  const shipments=connection.prepare('SELECT id,supplierOrder,carrier,tracking FROM demo_shipments WHERE order_id=? ORDER BY id').all(id) as Shipment[];
  const events=connection.prepare('SELECT at,message FROM demo_events WHERE order_id=? ORDER BY id DESC').all(id) as Event[];
  return {...readOrder(row),shipments,events};
}

export type DemoAction = {type:'read'}|{type:'payment';payment:Payment}|
  {type:'shipment';shipment:Omit<Shipment,'id'>&{id?:number}};

export function changeDemoOrder(id:number,action:DemoAction) {
  return transaction(connection=>{
    const row=connection.prepare('SELECT payment FROM demo_orders WHERE id=?').get(id);
    if(!row)return 'Pedido de teste não encontrado.';
    const payment=row.payment as Payment;
    if(action.type==='read'){
      connection.prepare('UPDATE demo_orders SET seen=1 WHERE id=?').run(id);
      return null;
    }
    if(action.type==='payment'){
      if(payment===action.payment)return null;
      if(!paymentActions[payment].includes(action.payment))return 'Essa mudança de pagamento não está disponível.';
      connection.prepare('UPDATE demo_orders SET payment=? WHERE id=?').run(action.payment,id);
      log(connection,id,'Pagamento simulado · '+paymentLabels[action.payment]);
      return null;
    }
    if(payment!=='paid') return 'Aprove o pagamento simulado para registrar o fornecedor.';
    const {shipment}=action;
    if(shipment.id!==undefined){
      const updated=connection.prepare('UPDATE demo_shipments SET supplierOrder=?,carrier=?,tracking=? WHERE id=? AND order_id=?')
        .run(shipment.supplierOrder,shipment.carrier,shipment.tracking,shipment.id,id);
      if(!updated.changes) return 'Volume não encontrado neste pedido.';
    } else {
      connection.prepare('INSERT INTO demo_shipments(order_id,supplierOrder,carrier,tracking) VALUES(?,?,?,?)')
        .run(id,shipment.supplierOrder,shipment.carrier,shipment.tracking);
    }
    log(connection,id,shipment.tracking?'Rastreio de teste registrado · '+shipment.tracking:'Compra do fornecedor registrada · '+shipment.supplierOrder);
    return null;
  });
}
