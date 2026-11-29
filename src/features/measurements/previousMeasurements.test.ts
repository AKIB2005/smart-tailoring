import { describe, expect, it } from 'vitest';
import type { Order } from '../../domain/model';
import { latestPreviousMeasurement } from './previousMeasurements';
import { fillMeasurements } from './measurementDraft';
const order=(id:string,date:string,garments:('shirt'|'pant')[],status:Order['status']='pending'):Order=>({id,customerId:'c',status,orderDate:date,dueDate:date,notes:'',payments:[],items:garments.map((garment,index)=>({id:`${id}-${index}`,garment,quantity:1,unitPricePaise:1,templateVersion:1,measurements:{chest:40+index}}))});
describe('previous measurements',()=>{
 it('uses the latest non-archived matching garment, independently of array chronology',()=>{const orders=[order('new','2026-02-01',['pant','shirt','shirt']),order('old','2026-01-01',['shirt']),order('archived','2026-03-01',['shirt'],'archived')];const result=latestPreviousMeasurement(orders,'c','shirt');expect(result?.order.id).toBe('new');expect(result?.item.id).toBe('new-2');expect(latestPreviousMeasurement(orders,'other','shirt')).toBeUndefined();});
 it('preserves manual entries when reusing measurements',()=>{const draft={measurements:{chest:'42'},origins:{chest:'manual' as const},body:{},approved:false};expect(fillMeasurements(draft,{chest:'40',collar:'15'},'previous').measurements).toEqual({chest:'42',collar:'15'});});
});
