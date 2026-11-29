import { expect, it } from 'vitest';
import { LocalRepository } from '../../data/repository';
import { initialPresets } from './presetEngine';

it('persists edited styles without changing saved order snapshots', async () => {
 const values = new Map<string,string>();
 const storage: Storage = { get length(){return values.size}, clear:()=>values.clear(), getItem:k=>values.get(k)??null, key:i=>[...values.keys()][i]??null, removeItem:k=>{values.delete(k)}, setItem:(k,v)=>{values.set(k,v)} };
 const repo = new LocalRepository(storage); const data = await repo.load(); const preset = initialPresets[0];
 const order = { id:'o', customerId:'c', status:'pending' as const, orderDate:'2026-01-01', dueDate:'2026-01-02', notes:'', items:[{id:'i',garment:'shirt' as const,quantity:1,unitPricePaise:100,templateVersion:1,measurements:{collar:15,shoulder:17,chest:40,length:29,sleeve:24},measurementDetails:{body:{chest:38},origins:{chest:'manual' as const,collar:'preset' as const},demonstrationApproved:true},preset:{id:preset.id,garment:preset.garment,version:1,specifications:[{fieldId:'name',value:preset.name}]}}],payments:[] };
 await repo.save({...data,customers:[{id:'c',name:'Synthetic Customer',phone:'9999999999'}],orders:[order],presets:[preset]});
 const loaded = await repo.load(); await repo.save({...loaded,presets:[{...preset,version:2,name:'Edited style',defaults:{chest:'55'}}]});
 const result = await new LocalRepository(storage).load();
 expect(result.presets?.[0].version).toBe(2); expect(result.orders[0].items[0].measurements.chest).toBe(40); expect(result.orders[0].items[0].preset?.version).toBe(1); expect(result.orders[0].items[0].measurementDetails).toEqual(order.items[0].measurementDetails);
});
