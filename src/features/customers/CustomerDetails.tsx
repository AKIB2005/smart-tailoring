import { useText } from '../../app/languageContext';
import { Dialog } from '../../app/Dialog';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { customerSchema } from '../../domain/validation';
import { OrderList } from '../orders/OrderList';
import { day, id, money, status, visible, wa, type Props } from '../../app/shared';
export function CustomerDetails({ data, commit }: Props) {
  const t=useText();
  const { customerId } = useParams(); const c = data.customers.find(x => x.id === customerId); const [editing, setEditing] = useState(false); const [name, setName] = useState(c?.name ?? ''); const [phone, setPhone] = useState(c?.phone ?? ''); const [err, setErr] = useState('');
  if (!c) return <p>{t("Customer not found.")} <Link className="back-link" to="/customers">{t("Back")}</Link></p>;
  const orders = data.orders.filter(o => o.customerId === c.id && visible(o)).sort((a,b) => b.orderDate.localeCompare(a.orderDate));
  async function save(e: FormEvent) { e.preventDefault(); const result = customerSchema.safeParse({ name, phone }); if (!result.success) { setErr(result.error.issues[0].message); return; } if (await commit({ ...data, customers: data.customers.map(x => x.id === c!.id ? { ...x, ...result.data } : x) })) setEditing(false); }
  return <><Link to="/customers">← {t("Customer")}</Link><div className="heading"><div><span className="eyebrow">{t("THE CUSTOMER JOURNAL")}</span><h1>{c.name}</h1><p>{c.phone}</p></div><button onClick={() => setEditing(!editing)}>{t("Edit customer")}</button></div>{editing && <Dialog title={t("Customer details")} drawer onClose={() => setEditing(false)}><form className="card formgrid" onSubmit={save}><label>{t("Name")}<input value={name} onChange={e => setName(e.target.value)} /></label><label>{t("Phone")}<input value={phone} onChange={e => setPhone(e.target.value)} /></label><button className="primary">{t("Save changes")}</button>{err && <p role="alert">{t(err)}</p>}</form></Dialog>}<p><Link className="primary" to={`/new?customer=${c.id}`}>{t("New order")}</Link> <a href={wa(c.phone, `Hello ${c.name}, this is Smart Tailoring.`)} target="_blank" rel="noreferrer">WhatsApp</a></p><section className="card"><span className="eyebrow">{t("A RECORD OF EVERY FIT")}</span><h2>{t("Measurement history")}</h2>{orders.flatMap(o => o.items.map(i => <div className="history" key={i.id}><strong>{o.orderDate} · {t(i.garment==='shirt'?'Shirt':'Pant')}</strong><div className="measurement-chips">{Object.entries(i.measurements).map(([k,v]) => <span className="measurement-chip" key={k}>{t(k.charAt(0).toUpperCase()+k.slice(1))}<strong>{v} {t("in")}</strong></span>)}</div></div>))}{!orders.length && <p>{t("No measurements yet.")}</p>}</section><section className="card"><h2>{t("Orders")}</h2><OrderList orders={orders} data={data} /></section></>;
}
