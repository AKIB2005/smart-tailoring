import { backup, DatabaseSync } from 'node:sqlite';
import { mkdir, readdir, rename, rm, stat } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { randomUUID, createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { PilotStore } from './store.mjs';

const namePattern=/^(daily|manual|pre-restore)-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z-[a-f0-9-]+\.sqlite$/;
export const counts = data => ({customers:data.customers.length,orders:data.orders.length,items:data.orders.reduce((n,o)=>n+o.items.length,0),payments:data.orders.reduce((n,o)=>n+o.payments.length,0),presets:(data.presets??[]).length});
export function inspectBackup(path){
 const db=new DatabaseSync(path,{readOnly:true});
 try{
  if(db.prepare('PRAGMA user_version').get().user_version!==1)throw Error('Incompatible database schema');
  if(db.prepare('PRAGMA integrity_check').all().some(r=>Object.values(r)[0]!=='ok'))throw Error('Backup integrity check failed');
  if(db.prepare('PRAGMA foreign_key_check').all().length)throw Error('Backup contains invalid references');
  const result=PilotStore.prototype.load.call({db});return { ...result, counts:counts(result.data) };
 }finally{db.close();}
}
export class BackupManager {
 constructor(store,dir){this.store=store;this.dir=resolve(dir);this.lastError=null;}
 async init(){await mkdir(this.dir,{recursive:true});}
 file(name){if(!namePattern.test(name))throw Error('Invalid backup name');return join(this.dir,name);}
 async list(){await this.init();const entries=[];for(const name of await readdir(this.dir)){if(!namePattern.test(name))continue;try{const path=this.file(name),info=inspectBackup(path),file=await stat(path);entries.push({name,bytes:file.size,createdAt:file.mtime.toISOString(),counts:info.counts});}catch{/* Invalid files are never listed as successful backups. */}}return entries.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));}
 async create(kind='manual',now=new Date()){
  if(!['daily','manual','pre-restore'].includes(kind))throw Error('Invalid backup type');await this.init();
  const name=`${kind}-${now.toISOString().replace(/[:.]/g,'-')}-${randomUUID()}.sqlite`;const destination=this.file(name);const tmp=join(this.dir,`.${randomUUID()}.tmp`);
  try{await backup(this.store.db,tmp);const info=inspectBackup(tmp);await rename(tmp,destination);this.lastError=null;return {name,counts:info.counts};}catch(e){this.lastError=e.message;await rm(tmp,{force:true});throw e;}
 }
 async daily(now=new Date()){
  const localDay=d=>`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;const existing=await this.list();
  if(existing.some(b=>{const match=/^daily-(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z-/.exec(b.name);return match && localDay(new Date(`${match[1]}T${match[2]}:${match[3]}:${match[4]}.${match[5]}Z`))===localDay(now);} ))return;
  await this.create('daily',now);const daily=(await this.list()).filter(b=>b.name.startsWith('daily-')).sort((a,b)=>b.name.localeCompare(a.name));
  for(const entry of daily.slice(30))await rm(this.file(entry.name));
 }
 inspect(name){const path=this.file(name);return {...inspectBackup(path),fingerprint:createHash('sha256').update(readFileSync(path)).digest('hex')};}
 async restore(name,expectedRevision,expectedFingerprint){
  if(this.restoring)throw Error('Restore already in progress');this.restoring=true;
  try{
   const source=this.file(name),candidate=this.inspect(name),before=this.store.load();
   if(candidate.fingerprint!==expectedFingerprint)throw Error('Backup changed. Review it again before restoring.');
   if(before.revision!==expectedRevision)throw Error('Data changed. Reload before restoring.');
   const safety=await this.create('pre-restore');const db=this.store.db;
   db.prepare('ATTACH DATABASE ? AS restored').run(source);
   try{
    db.exec('BEGIN IMMEDIATE');
    try{
     if(this.store.load().revision!==expectedRevision)throw Error('Data changed. Reload before restoring.');
     db.exec('DELETE FROM orders; DELETE FROM customers; DELETE FROM garment_presets;');
     for(const table of ['customers','orders','order_items','measurements','payments','garment_presets'])db.exec(`INSERT INTO main.${table} SELECT * FROM restored.${table}`);
     db.exec('UPDATE main.settings SET payload=(SELECT payload FROM restored.settings WHERE id=1); UPDATE main.metadata SET revision=revision+1 WHERE id=1');
     const result=this.store.load();if(JSON.stringify(result.data)!==JSON.stringify(candidate.data))throw Error('Restored records failed reconciliation');
     if(db.prepare('PRAGMA foreign_key_check').all().length)throw Error('Restored references are invalid');
     db.exec('COMMIT');return {counts:counts(result.data),preRestoreBackup:safety.name};
    }catch(e){db.exec('ROLLBACK');throw e;}
   }finally{db.exec('DETACH DATABASE restored');}
  }finally{this.restoring=false;}
 }
 async status(){const backups=await this.list();const main=(await stat(this.store.path)).size;let wal=0;try{wal=(await stat(`${this.store.path}-wal`)).size;}catch(error){if(error.code!=='ENOENT')throw error;}return {backups,lastError:this.lastError,databaseBytes:main+wal,counts:counts(this.store.load().data)};}
}
