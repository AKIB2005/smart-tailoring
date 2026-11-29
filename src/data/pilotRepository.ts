import type { Data, Repository } from './repository';
import { initialPresets } from '../features/measurements/presetEngine';

export class PilotRepository implements Repository {
 private revision: number | null = null;
 constructor(private readonly token: string) {}
 private async request(method: 'GET'|'PUT', data?: Data): Promise<Data> {
  const response=await fetch('/api/data',{method,headers:{'x-pilot-token':this.token,...(method==='PUT'?{'content-type':'application/json'}:{})},...(method==='PUT'?{body:JSON.stringify({revision:this.revision,data})}:{})});
  const body=await response.json();if(!response.ok)throw new Error(body.error || 'Local server request failed');
  this.revision=body.revision;
  const result=body.data as Data;
  // Offer the familiar style names on a fresh pilot, without demonstration sizes.
  if(body.revision===0 && result.presets?.length===0) return {...result,presets:initialPresets.map(p=>({...p,defaults:{}}))};
  return result;
 }
 load(){return this.request('GET');}
 save(data: Data){if(this.revision===null)throw new Error('Load data before saving');return this.request('PUT',data);}
}
