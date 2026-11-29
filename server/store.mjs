import { DatabaseSync } from 'node:sqlite';
import { dataSchema } from './validation.mjs';

export class StaleWriteError extends Error {}
export class PilotStore {
 constructor(path) {
  this.path=path;
  this.db=new DatabaseSync(path); this.db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;');
  const version=this.db.prepare('PRAGMA user_version').get().user_version;
  if(version>1)throw new Error('Database version is newer than this application');
  if(version===0)this.db.exec(`BEGIN IMMEDIATE;
   CREATE TABLE metadata (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL);
   INSERT INTO metadata VALUES (1,0);
   CREATE TABLE customers (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
   CREATE TABLE orders (id TEXT PRIMARY KEY, customer_id TEXT NOT NULL REFERENCES customers(id), position INTEGER NOT NULL, payload TEXT NOT NULL);
   CREATE TABLE order_items (id TEXT NOT NULL, order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE, position INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(order_id,id));
   CREATE TABLE measurements (order_id TEXT NOT NULL, item_id TEXT NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(order_id,item_id), FOREIGN KEY(order_id,item_id) REFERENCES order_items(order_id,id) ON DELETE CASCADE);
   CREATE TABLE payments (id TEXT NOT NULL, order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE, position INTEGER NOT NULL, payload TEXT NOT NULL, PRIMARY KEY(order_id,id));
   CREATE TABLE garment_presets (id TEXT PRIMARY KEY, position INTEGER NOT NULL, payload TEXT NOT NULL);
   CREATE TABLE settings (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL);
   INSERT INTO settings VALUES (1,'{"theme":"light","language":"en"}');
   PRAGMA user_version=1; COMMIT;`);
 }
 load(){
  const parse=row=>JSON.parse(row.payload);
  const customers=this.db.prepare('SELECT payload FROM customers ORDER BY rowid').all().map(parse);
  const items=this.db.prepare('SELECT payload FROM order_items WHERE order_id=? ORDER BY position');
  const measures=this.db.prepare('SELECT payload FROM measurements WHERE order_id=? AND item_id=?');
  const payments=this.db.prepare('SELECT payload FROM payments WHERE order_id=? ORDER BY position');
  const orders=this.db.prepare('SELECT id,payload FROM orders ORDER BY position').all().map(row=>({...parse(row),items:items.all(row.id).map(entry=>{const item=parse(entry);return {...item,...parse(measures.get(row.id,item.id))};}),payments:payments.all(row.id).map(parse)}));
  const presets=this.db.prepare('SELECT payload FROM garment_presets ORDER BY position').all().map(parse);
  const settings=parse(this.db.prepare('SELECT payload FROM settings WHERE id=1').get());
  return {revision:this.db.prepare('SELECT revision FROM metadata WHERE id=1').get().revision,data:dataSchema.parse({version:1,customers,orders,presets,settings})};
 }
 save(input,revision){
  const data=dataSchema.parse(input);const db=this.db;db.exec('BEGIN IMMEDIATE');
  try {
   const current=this.load();if(current.revision!==revision)throw new StaleWriteError('Data changed in another tab. Reload before saving.');
   // Existing measurement and preset snapshots cannot be changed by a later save.
   const existing=new Map(current.data.orders.flatMap(o=>o.items.map(i=>[`${o.id}\0${i.id}`,JSON.stringify({measurements:i.measurements,measurementDetails:i.measurementDetails,preset:i.preset})])));
   for(const o of data.orders)for(const i of o.items){const key=`${o.id}\0${i.id}`,old=existing.get(key);if(old&&old!==JSON.stringify({measurements:i.measurements,measurementDetails:i.measurementDetails,preset:i.preset}))throw new Error('Existing measurement snapshots cannot be changed');existing.delete(key);}
   if(existing.size)throw new Error('Existing order items cannot be removed');
   const historicalPayments=new Map(current.data.orders.flatMap(o=>o.payments.map(p=>[`${o.id}\0${p.id}`,JSON.stringify(p)])));
   for(const o of data.orders)for(const p of o.payments){const key=`${o.id}\0${p.id}`,old=historicalPayments.get(key);if(old&&old!==JSON.stringify(p))throw new Error('Existing payments cannot be changed');historicalPayments.delete(key);}
   if(historicalPayments.size)throw new Error('Existing payments cannot be removed');
   db.exec('DELETE FROM orders; DELETE FROM customers; DELETE FROM garment_presets;');
   const customer=db.prepare('INSERT INTO customers VALUES (?,?)');for(const c of data.customers)customer.run(c.id,JSON.stringify(c));
   const order=db.prepare('INSERT INTO orders VALUES (?,?,?,?)'),item=db.prepare('INSERT INTO order_items VALUES (?,?,?,?)'),measurement=db.prepare('INSERT INTO measurements VALUES (?,?,?)'),payment=db.prepare('INSERT INTO payments VALUES (?,?,?,?)');
   data.orders.forEach((o,n)=>{const {items,payments,...base}=o;order.run(o.id,o.customerId,n,JSON.stringify(base));items.forEach((i,k)=>{const {measurements,measurementDetails,preset,...rest}=i;item.run(i.id,o.id,k,JSON.stringify(rest));measurement.run(o.id,i.id,JSON.stringify({measurements,measurementDetails,preset}));});payments.forEach((p,k)=>payment.run(p.id,o.id,k,JSON.stringify(p)));});
   const preset=db.prepare('INSERT INTO garment_presets VALUES (?,?,?)');(data.presets??[]).forEach((p,n)=>preset.run(p.id,n,JSON.stringify(p)));
   db.prepare('UPDATE settings SET payload=? WHERE id=1').run(JSON.stringify(data.settings));db.prepare('UPDATE metadata SET revision=revision+1 WHERE id=1').run();db.exec('COMMIT');return this.load();
  }catch(e){db.exec('ROLLBACK');throw e;}
 }
 close(){this.db.close();}
}
