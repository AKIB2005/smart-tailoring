import { useState } from 'react';
import { Link } from 'react-router-dom';
import { OrderList } from './OrderList';
import { status, visible, type Props } from '../../app/shared';
import { Icon } from '../../app/ui';
import { useText } from '../../app/languageContext';
export function Orders({ data }: Props) {
 const t=useText();
 const [q,setQ]=useState(''); const [filter,setFilter]=useState('all');
 const orders=data.orders.filter(o=>(filter==='Archived'?!visible(o):visible(o) && (filter==='all'||status(o)===filter)) && `${data.customers.find(c=>c.id===o.customerId)?.name} ${data.customers.find(c=>c.id===o.customerId)?.phone} ${o.id}`.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
 return <><div className="heading"><div><span className="eyebrow">{t('FROM CUTTING TABLE TO COLLECTION')}</span><h1>{t('The order book.')}</h1><p>{t('A clear view of every fitting and every promised date.')}</p></div><Link className="primary" to="/new"><Icon name="plus"/>{t('New order')}</Link></div><div className="toolbar"><label>{t('Search orders')}<input type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder={t('Name, phone or order ID')}/></label><label>{t('Order status')}<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">{t('All active orders')}</option>{['On schedule','Overdue','Delivered','Archived'].map(s=><option key={s} value={s}>{t(s)}</option>)}</select></label></div><section className="card"><div className="section-heading"><h2>{t(filter==='Archived'?'The archive':'Your orders')}</h2><span className="badge">{t('{count} records',{count:orders.length})}</span></div><OrderList orders={orders} data={data}/></section></>;
}
