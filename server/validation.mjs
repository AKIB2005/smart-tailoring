import { z } from 'zod';

const measurements = z.record(z.string(), z.number().finite().positive().lt(100));
const item = z.object({id:z.string().min(1),garment:z.enum(['shirt','pant']),quantity:z.number().int().min(1).max(50),unitPricePaise:z.number().int().nonnegative().safe(),measurements,templateVersion:z.number().int().positive(),measurementDetails:z.object({body:measurements,origins:z.record(z.string(),z.enum(['manual','preset','previous'])),demonstrationApproved:z.boolean()}).optional(),preset:z.object({id:z.string(),garment:z.enum(['shirt','pant']),version:z.number(),specifications:z.array(z.object({fieldId:z.string(),value:z.union([z.string(),z.number()])}))}).optional()});
const payment=z.object({id:z.string().min(1),amountPaise:z.number().int().positive().safe(),date:z.iso.date(),note:z.string()});
const order=z.object({id:z.string().min(1),customerId:z.string().min(1),status:z.enum(['pending','completed','archived']),archivedFrom:z.enum(['pending','completed']).optional(),orderDate:z.iso.date(),dueDate:z.iso.date(),notes:z.string(),items:z.array(item).min(1),payments:z.array(payment)});
const preset=z.object({id:z.string().min(1),name:z.string().trim().min(1),description:z.string(),garment:z.enum(['shirt','pant']),version:z.number().int().positive(),defaults:z.record(z.string(),z.string()),options:z.array(z.string()),archived:z.boolean(),illustration:z.string()});
export const dataSchema=z.object({version:z.literal(1),customers:z.array(z.object({id:z.string().min(1),name:z.string().trim().min(2),phone:z.string().regex(/^\d{10}$/)})),orders:z.array(order),presets:z.array(preset).optional(),settings:z.object({theme:z.enum(['light','dark']),language:z.enum(['en','mr','hi'])})}).superRefine((data,ctx)=>{
 const issue=message=>ctx.addIssue({code:'custom',message});
 const unique=(items)=>new Set(items.map(i=>i.id)).size===items.length;
 if(!unique(data.customers)||!unique(data.orders)||!unique(data.presets??[])) issue('Duplicate identifiers');
 const customers=new Set(data.customers.map(c=>c.id));
 for(const o of data.orders){
  if(!customers.has(o.customerId)||o.dueDate<o.orderDate||!unique(o.items)||!unique(o.payments))issue('Invalid order');
  let total=0,paid=0;
  for(const i of o.items){const fields=i.garment==='shirt'?['collar','shoulder','chest','length','sleeve']:['waist','length','thigh','bottom'];if(fields.some(f=>!i.measurements[f]))issue('Missing measurement');if(i.preset&&i.preset.garment!==i.garment)issue('Preset garment mismatch');if(i.measurementDetails&&Object.values(i.measurementDetails.origins).includes('preset')&&!i.measurementDetails.demonstrationApproved)issue('Preset values require approval');total+=i.quantity*i.unitPricePaise;}
  for(const p of o.payments)paid+=p.amountPaise;
  if(!Number.isSafeInteger(total)||!Number.isSafeInteger(paid)||paid>total)issue('Invalid balance');
 }
});
