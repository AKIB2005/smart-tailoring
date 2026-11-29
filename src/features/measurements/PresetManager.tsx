import { useText } from '../../app/languageContext';
import { useState } from 'react';
import { templates, type GarmentType } from '../../domain/model';
import { parseMeasurement } from '../../domain/validation';
import { id, type Props } from '../../app/shared';
import { initialPresets, type StudioPreset } from './presetEngine';

export function PresetManager({ data, commit }: Props) {
 const t=useText();
 const presets = data.presets ?? initialPresets;
 const [draft,setDraft] = useState<StudioPreset | null>(null);
 const [error,setError] = useState('');
 const [busy,setBusy] = useState(false);
 function create(garment: GarmentType): StudioPreset { return { id:id(), name:'', description:'', garment, version:1, defaults:{}, options:[], illustration:garment, archived:false }; }
 async function save(preset: StudioPreset) {
  if (!preset.name.trim() || Object.values(preset.defaults).some(v => v.trim() && parseMeasurement(v) === null)) { setError('Enter a name and valid measurements between 0 and 100 inches.'); return; }
  const exists = presets.some(p => p.id === preset.id);
  const updated = { ...preset, name:preset.name.trim(), version: exists ? preset.version + 1 : preset.version };
  setBusy(true); const saved = await commit({ ...data, presets: exists ? presets.map(p=>p.id===preset.id?updated:p) : [...presets,updated] }); setBusy(false);
  if (saved) { setDraft(null); setError(''); }
 }
 return <section className="preset-manager"><div className="section-heading"><div><span className="eyebrow">{t("YOUR PATTERN LIBRARY")}</span><h2>{t("Manage styles")}</h2></div><button type="button" onClick={()=>setDraft(create('shirt'))}>{t("New style")}</button></div><p>{t("Defaults are demonstration values until confirmed by your shop. Styles and stitching options are separate from final measurements.")}</p>
 {presets.map(p=><div className="preset-manager-row" key={p.id}><span><strong>{p.name}</strong> <small>{t(p.garment==='shirt'?'Shirt':'Pant')} · v{p.version}{p.archived ? ` · ${t("archived")}` : ""}</small></span><div><button type="button" onClick={()=>setDraft({...p, defaults:{...p.defaults}, options:[...p.options]})}>{t("Edit")}</button> <button type="button" onClick={()=>setDraft({...p,id:id(),name:`${p.name} copy`,version:1,archived:false,defaults:{...p.defaults},options:[...p.options]})}>{t("Duplicate")}</button> <button type="button" disabled={busy} onClick={()=>void save({...p,archived:!p.archived})}>{t(p.archived?'Restore':'Archive')}</button></div></div>)}
 {draft && <div className="preset-editor"><h3>{t(presets.some(p=>p.id===draft.id)?'Edit style':'New style')}</h3><label>{t("Style name")}<input value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label><label>{t("Garment")}<select value={draft.garment} onChange={e=>setDraft({...draft,garment:e.target.value as GarmentType,defaults:{},illustration:e.target.value})}><option value="shirt">{t("Shirt")}</option><option value="pant">{t("Pant")}</option></select></label><label>{t("Description")}<input value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label><label>{t("Compatible stitching options (comma separated)")}<input value={draft.options.join(', ')} onChange={e=>setDraft({...draft,options:e.target.value.split(',').map(s=>s.trimStart())})} onBlur={()=>setDraft(d=>d && {...d,options:d.options.map(s=>s.trim()).filter(Boolean)})}/></label><p>{t("Optional demonstration defaults, in inches. Decimals and fractions accepted.")}</p><div className="formgrid">{templates.find(t=>t.garment===draft.garment)!.fields.map(f=><label key={f.id}>{t(f.label)}<input inputMode="decimal" value={draft.defaults[f.id] ?? ''} onChange={e=>setDraft({...draft,defaults:{...draft.defaults,[f.id]:e.target.value}})}/></label>)}</div>{error && <p role="alert" className="alert">{t(error)}</p>}<div className="actions"><button type="button" onClick={()=>{setDraft(null);setError('');}}>{t("Cancel")}</button><button type="button" className="primary" disabled={busy} onClick={()=>void save(draft)}>{t("Save style")}</button></div></div>}
 </section>;
}
