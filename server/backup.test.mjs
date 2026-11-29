import { test, expect } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { PilotStore } from './store.mjs';
import { BackupManager } from './backup.mjs';

test('synthetic backup, restore, failure recovery, and retention',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'tailor-backup-test-'));const store=new PilotStore(join(dir,'pilot.sqlite'));const backups=new BackupManager(store,join(dir,'backups'));
 try{
  const data=store.load().data;data.customers=[{id:'c',name:'Synthetic Person',phone:'9999999999'}];data.orders=[{id:'o',customerId:'c',status:'pending',orderDate:'2026-01-01',dueDate:'2026-01-02',notes:'',items:[{id:'i',garment:'shirt',quantity:1,unitPricePaise:60000,templateVersion:1,measurements:{collar:15,shoulder:17,chest:40,length:29,sleeve:24},measurementDetails:{body:{chest:38},origins:{chest:'manual'},demonstrationApproved:false},preset:{id:'s',garment:'shirt',version:1,specifications:[{fieldId:'name',value:'Synthetic'}]}}],payments:[{id:'p',amountPaise:10000,date:'2026-01-01',note:'Advance'}]}];
  const original=store.save(data,0);await backups.daily(new Date('2026-01-01T12:00:00Z'));await backups.daily(new Date('2026-01-01T14:00:00Z'));expect((await backups.list()).length).toBe(1);
  const backup=(await backups.list())[0];expect(backups.inspect(backup.name).data).toEqual(original.data);
  const changed=structuredClone(original.data);changed.orders[0].payments.push({id:'p2',amountPaise:5000,date:'2026-01-02',note:'Payment'});const newer=store.save(changed,1);
  store.db.exec("CREATE TRIGGER reject_restore BEFORE INSERT ON customers BEGIN SELECT RAISE(ABORT,'test restore failure'); END");await expect(backups.restore(backup.name,newer.revision,backups.inspect(backup.name).fingerprint)).rejects.toThrow('test restore failure');store.db.exec('DROP TRIGGER reject_restore');expect(store.load()).toEqual(newer);
  await backups.restore(backup.name,newer.revision,backups.inspect(backup.name).fingerprint);expect(store.load().data).toEqual(original.data);expect(store.load().revision).toBeGreaterThan(newer.revision);
  const corrupt='manual-2026-01-01T12-00-00-000Z-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa.sqlite';writeFileSync(join(dir,'backups',corrupt),'not sqlite');expect(()=>backups.inspect(corrupt)).toThrow();expect(()=>backups.inspect('../pilot.sqlite')).toThrow();
  const incompatible='manual-2026-01-01T12-00-00-000Z-bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb.sqlite';const db=new DatabaseSync(join(dir,'backups',incompatible));db.exec('PRAGMA user_version=99');db.close();expect(()=>backups.inspect(incompatible)).toThrow('Incompatible');
  for(let i=2;i<=32;i++)await backups.daily(new Date(Date.UTC(2026,0,i,12)));expect((await backups.list()).filter(b=>b.name.startsWith('daily-'))).toHaveLength(30);
 }finally{store.close();rmSync(dir,{recursive:true,force:true});}
},30000);
