import type { GarmentType } from '../../domain/model';
import { plannedPresetNames } from './presetOptions';

export type StudioPreset = { id: string; name: string; description: string; garment: GarmentType; version: number; defaults: Record<string, string>; options: string[]; archived: boolean; illustration: string };

// Illustrative sample values only; these are not cutting rules or sizing advice.
export const initialPresets: StudioPreset[] = [
 { id:'apple-cut', name:plannedPresetNames[0], description:'Illustrative curved hem', garment:'shirt', illustration:'apple-cut' },
 { id:'side-cut', name:plannedPresetNames[1], description:'Illustrative side hem openings', garment:'shirt', illustration:'side-cut' },
 { id:'manila', name:plannedPresetNames[2], description:'Shirt style; details to be confirmed', garment:'shirt', illustration:'manila' },
 { id:'narrow', name:plannedPresetNames[3], description:'Illustrative tapered leg', garment:'pant', illustration:'narrow' },
 { id:'parallel', name:plannedPresetNames[4], description:'Illustrative straight leg', garment:'pant', illustration:'parallel' },
 { id:'pencil-bottom', name:plannedPresetNames[5], description:'Illustrative close taper', garment:'pant', illustration:'pencil-bottom' },
].map((p): StudioPreset => ({ ...p, garment:p.garment as GarmentType, version:1, defaults:p.garment === 'shirt' ? { collar:'15', shoulder:'17', chest:'40', length:'29', sleeve:'24' } : { waist:'32', length:'40', thigh:'22', bottom:'15' }, options:[], archived:false }));

/** Applying a suggestion never replaces a nonempty value. */
export function applyEmpty(current: Record<string,string>, suggestions: Record<string,string>): Record<string,string> {
 const next = { ...current };
 for (const [key,value] of Object.entries(suggestions)) if (!next[key]?.trim() && value.trim()) next[key] = value;
 return next;
}
