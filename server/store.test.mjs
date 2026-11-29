import { test } from 'vitest';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PilotStore, StaleWriteError } from './store.mjs';

const fixture=()=>({version:1,customers:[{id:'c',name:'Synthetic Customer',phone:'9999999999'}],settings:{theme:'light',language:'en'},presets:[{id:'preset',name:'Sample',description:'',garment:'shirt',version:1,defaults:{},options:[],archived:false,illustration:'shirt'}],orders:[{id:'o',customerId:'c',status:'pending',orderDate:'2026-01-01',dueDate:'2026-01-02',notes:'',items:[{id:'i',garment:'shirt',quantity:1,unitPricePaise:60000,templateVersion:1,measurements:{collar:15,shoulder:17,chest:40,length:29,sleeve:24},measurementDetails:{body:{chest:38},origins:{chest:'manual'},demonstrationApproved:false},preset:{id:'preset',garment:'shirt',version:1,specifications:[{fieldId:'name',value:'Sample'}]}},{id:'j',garment:'pant',quantity:1,unitPricePaise:50000,templateVersion:1,measurements:{waist:32,length:40,thigh:22,bottom:15}}],payments:[{id:'p',amountPaise:10000,date:'2026-01-01',note:'Advance'}]}]});
test('transactional snapshots persist across restart and reject stale or invalid writes',()=>{
 const dir=mkdtempSync(join(tmpdir(),'tailor-pilot-test-'));let store;
 try{const path=join(dir,'test.sqlite');store=new PilotStore(path);const empty=store.load();assert.equal(empty.revision,0);assert.deepEqual(empty.data.customers,[]);const saved=store.save(fixture(),0);assert.equal(saved.revision,1);assert.deepEqual(saved.data,fixture());assert.throws(()=>store.save(fixture(),0),StaleWriteError);const changed=fixture();changed.orders[0].items[0].measurements.chest=50;assert.throws(()=>store.save(changed,1),/snapshots/);assert.deepEqual(store.load(),saved);const invalid=fixture();invalid.orders[0].payments[0].amountPaise=200000;assert.throws(()=>store.save(invalid,1));assert.deepEqual(store.load(),saved);store.db.exec("CREATE TRIGGER reject_customer BEFORE INSERT ON customers BEGIN SELECT RAISE(ABORT,'test rollback'); END");assert.throws(()=>store.save(fixture(),1),/test rollback/);store.db.exec('DROP TRIGGER reject_customer');assert.deepEqual(store.load(),saved);store.close();store=new PilotStore(path);assert.deepEqual(store.load(),saved);}
 finally{store?.close();rmSync(dir,{recursive:true,force:true});}
});
test('rejects changing or removing a historical payment',()=>{
 const dir=mkdtempSync(join(tmpdir(),'tailor-payment-test-'));const store=new PilotStore(join(dir,'test.sqlite'));
 try{store.save(fixture(),0);const changed=fixture();changed.orders[0].payments[0].amountPaise=5000;assert.throws(()=>store.save(changed,1),/payments cannot be changed/);const removed=fixture();removed.orders[0].payments=[];assert.throws(()=>store.save(removed,1),/payments cannot be removed/);assert.equal(store.load().data.orders[0].payments[0].amountPaise,10000);}finally{store.close();rmSync(dir,{recursive:true,force:true});}
});
