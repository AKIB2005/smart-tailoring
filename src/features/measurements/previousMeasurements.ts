import type { GarmentType, Order } from '../../domain/model';

/** Choose the latest non-archived order; same-day ties use saved order and item order. */
export function latestPreviousMeasurement(orders: Order[], customerId: string, garment: GarmentType) {
 return orders.map((order,index)=>({order,index}))
  .filter(({order})=>order.customerId===customerId && order.status!=='archived' && order.items.some(item=>item.garment===garment))
  .sort((a,b)=>b.order.orderDate.localeCompare(a.order.orderDate) || b.index-a.index)
  .flatMap(({order})=>order.items.map((item,index)=>({order,item,index})).filter(x=>x.item.garment===garment).reverse())[0];
}
