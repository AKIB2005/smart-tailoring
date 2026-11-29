import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { m, LazyMotion, MotionConfig, useReducedMotion } from 'motion/react';
import { LocalRepository, type Data, type Repository } from '../data/repository';
import { PilotRepository } from '../data/pilotRepository';
import { Dashboard } from '../features/dashboard/Dashboard';
const Customers = lazy(() => import('../features/customers/Customers').then(module => ({ default: module.Customers })));
const CustomerDetails = lazy(() => import('../features/customers/CustomerDetails').then(module => ({ default: module.CustomerDetails })));
const Orders = lazy(() => import('../features/orders/Orders').then(module => ({ default: module.Orders })));
const OrderDetails = lazy(() => import('../features/orders/OrderDetails').then(module => ({ default: module.OrderDetails })));
const Wizard = lazy(() => import('../features/orders/Wizard').then(module => ({ default: module.Wizard })));
const BackupSettings = lazy(() => import('../features/settings/BackupSettings').then(module => ({ default: module.BackupSettings })));
import { Icon } from './ui';
import { navigationText } from './translations';
import { LanguageContext, translate, translateDiagnostic } from './languageContext';
const loadFeatures = () => import('./motionFeatures').then(module => module.default);
const pilotToken = document.querySelector<HTMLMetaElement>('meta[name="pilot-token"]')?.content;
const pilot = Boolean(pilotToken);
const repo: Repository = pilotToken ? new PilotRepository(pilotToken) : new LocalRepository(localStorage, import.meta.env.DEV ? 'smart-tailoring-v2-dev-v1' : 'smart-tailoring-v2-demo-v1');
const links = [{ to: '/', icon: 'home', label: 'Overview' }, { to: '/orders', icon: 'orders', label: 'Order book' }, { to: '/customers', icon: 'customers', label: 'Customers' }, { to: '/new', icon: 'plus', label: 'New order' }, ...(pilot ? [{to:'/settings',icon:'tape',label:'Settings'}] : [])];
export function App() {
 const [data, setData] = useState<Data | null>(null); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [backupError, setBackupError] = useState('');
 const saving = useRef(false); const location = useLocation(); const reduced = useReducedMotion();
 useEffect(() => { repo.load().then(setData).catch(e => setError(e.message)); }, []);
 useEffect(() => { if (!pilotToken) return; fetch('/api/backup/warning',{headers:{'x-pilot-token':pilotToken}}).then(r=>{if(!r.ok)throw Error('Unable to check backup status');return r.json();}).then(s=>setBackupError(s.lastError || '')).catch(e=>setBackupError(e.message)); }, [location.pathname]);
 useEffect(() => { if (data) document.documentElement.dataset.theme = data.settings.theme; }, [data]);
 useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 4000); return () => clearTimeout(timer); }, [notice]);
 useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
 async function commit(next: Data) {
  if (saving.current) return false;
  saving.current = true; setError(''); setNotice('');
  try { const saved = await repo.save(next); setData(saved); setNotice('Saved on this device'); return true; }
  catch (e) { setError(e instanceof Error ? e.message : 'Save failed'); return false; }
  finally { saving.current = false; }
 }
 if (!data) { const language = navigator.language.startsWith('mr') ? 'mr' : navigator.language.startsWith('hi') ? 'hi' : 'en'; return <main className="loading"><Icon name="tape" /><h1>Smart Tailoring</h1>{error ? <p role="alert">{translateDiagnostic(language,error)}</p> : <p>{translate(language,'Opening your order book…')}</p>}</main>; }
 const props = { data, commit };
 const t=(key:string,values?:Record<string,string|number>)=>translate(data.settings.language,key,values);
 const labels = navigationText[data.settings.language];
 const navLabel = (to: string) => labels[({'/':'overview','/orders':'orders','/customers':'customers','/new':'new','/settings':'settings'} as Record<string,string>)[to]];
 const theme = () => void commit({ ...data, settings: { ...data.settings, theme: data.settings.theme === 'light' ? 'dark' : 'light' } });
 return <LanguageContext.Provider value={data.settings.language}><LazyMotion features={loadFeatures}><MotionConfig reducedMotion="user"><div className="shell">
 <aside className="rail"><Link className="brand" to="/"><span className="brand-mark"><Icon name="tape" /></span><span>Smart Tailoring<small>{t("THE DIGITAL ATELIER")}</small></span></Link>
 <span className="nav-caption">{t("WORKSPACE")}</span><nav aria-label={t("Main navigation")}>{links.map(l => <NavLink to={l.to} end={l.to === '/'} key={l.to}><Icon name={l.icon}/>{navLabel(l.to)}<span className="nav-dot" /></NavLink>)}</nav>
 <div className="rail-note"><Icon name="tape"/><h3>{t("Made to measure.")}<br/>{t("Managed with care.")}</h3><p>{t("A little more order.")}<br/>{t("More room for your craft.")}</p><div className="tape" /></div>
 <div className="rail-foot"><span className="avatar">ST</span><div><strong>{t("Your local studio")}</strong><small>{t(pilot ? 'Pilot · on this device' : 'Synthetic demo · on this device')}</small></div><span className="online-dot" /></div>
 </aside><main className="main"><header className="topbar"><div className="breadcrumb">{t("Workspace")} <span>/</span> <strong>{navLabel(location.pathname.startsWith("/settings")?"/settings":location.pathname.startsWith("/new")?"/new":location.pathname.startsWith("/customers")?"/customers":location.pathname.startsWith("/orders")?"/orders":"/")}</strong></div><div className="top-actions"><label className="language-select"><span className="sr-only">{labels.language}</span><select aria-label={labels.language} value={data.settings.language} onChange={e=>void commit({...data,settings:{...data.settings,language:e.target.value as "en"|"mr"|"hi"}})}><option value="en">English</option><option value="mr">मराठी</option><option value="hi">हिन्दी</option></select></label><span className="local-label"><span className="online-dot"/>{t(pilot ? 'Local pilot' : 'Local demo')}</span><button className="theme-toggle" onClick={theme} aria-label={t("Switch light or dark theme")}><m.span key={data.settings.theme} initial={reduced ? false : { rotate: -45, scale: .6 }} animate={{ rotate: 0, scale: 1 }}><Icon name={data.settings.theme === 'light' ? 'moon' : 'sun'} /></m.span></button><span className="avatar small-avatar">ST</span></div></header>
 <div className="content">{backupError && <p className="alert" role="alert">{t("Backup warning: {message}",{message:translateDiagnostic(data.settings.language,backupError)})} <Link to="/settings">{t("Open data safety")}</Link></p>}{error && <p className="alert" role="alert">{translateDiagnostic(data.settings.language,error)} <button onClick={() => window.location.reload()}>{t("Reload data")}</button></p>}{notice && <m.div className="notice" role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><Icon name="check"/>{t(notice)}<button onClick={() => setNotice('')} aria-label={t("Dismiss notification")}>×</button></m.div>}
 <m.div key={location.pathname} initial={reduced ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .2 }}>
 <Suspense fallback={<p role="status">{t('Opening…')}</p>}><Routes>{pilot && <Route path="/settings" element={<BackupSettings />} />}<Route path="/" element={<Dashboard {...props} />} /><Route path="/new" element={<Wizard {...props} />} /><Route path="/orders" element={<Orders {...props} />} /><Route path="/orders/:orderId" element={<OrderDetails key={location.pathname} {...props} />} /><Route path="/customers" element={<Customers {...props} />} /><Route path="/customers/:customerId" element={<CustomerDetails key={location.pathname} {...props} />} /><Route path="*" element={<div className="empty-state"><h1>{t('This page is off the pattern.')}</h1><Link className="primary" to="/">{t('Return to overview')}</Link></div>} /></Routes></Suspense>
 </m.div><footer className="page-footer"><span>{t("SMART TAILORING · Crafted for your everyday craft")}</span><span>{t("LOCAL WORKSPACE / 02")}</span></footer></div></main>
 <nav className="tabbar" aria-label={t("Mobile navigation")}>{links.map(l => <NavLink to={l.to} end={l.to === '/'} key={l.to}><Icon name={l.icon}/><span>{navLabel(l.to)}</span></NavLink>)}</nav>
 </div></MotionConfig></LazyMotion></LanguageContext.Provider>;
}
