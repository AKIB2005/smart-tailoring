export type Origin = 'manual' | 'preset' | 'previous';
export type MeasurementDraft = { measurements: Record<string,string>; origins: Record<string,Origin>; body: Record<string,string>; approved: boolean };
export function fillMeasurements(draft: MeasurementDraft, values: Record<string,string>, origin: Exclude<Origin,'manual'>): MeasurementDraft {
 const measurements={...draft.measurements}, origins={...draft.origins};
 for (const [key,value] of Object.entries(values)) if (!measurements[key]?.trim() && value.trim()) { measurements[key]=value; origins[key]=origin; }
 return {...draft,measurements,origins,approved:false};
}
export function resetPreset(draft: MeasurementDraft): MeasurementDraft {
 const measurements={...draft.measurements}, origins={...draft.origins};
 for (const key of Object.keys(origins)) if (origins[key]==='preset') { delete measurements[key]; delete origins[key]; }
 return {...draft,measurements,origins,approved:false};
}
export function editMeasurements(draft: MeasurementDraft, values: Record<string,string>): MeasurementDraft {
 const origins={...draft.origins};
 for (const key of Object.keys(values)) if (values[key]!==draft.measurements[key]) { if (values[key].trim()) origins[key]='manual'; else delete origins[key]; }
 return {...draft,measurements:values,origins,approved:false};
}
