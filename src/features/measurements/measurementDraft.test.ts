import { describe, expect, it } from 'vitest';
import { editMeasurements, fillMeasurements, resetPreset, type MeasurementDraft } from './measurementDraft';
const blank = (): MeasurementDraft => ({measurements:{},origins:{},body:{},approved:false});
describe('measurement origins and safe reset', () => {
 it('preserves manual edits and previous values while resetting preset fields', () => {
  let draft=fillMeasurements(blank(),{chest:'40',collar:'15'},'preset');
  draft=editMeasurements(draft,{...draft.measurements,chest:'42'});
  draft=fillMeasurements(draft,{chest:'44',shoulder:'17'},'previous');
  expect(resetPreset(draft)).toMatchObject({measurements:{chest:'42',shoulder:'17'},origins:{chest:'manual',shoulder:'previous'},approved:false});
 });
 it('reapplies only empty values and never shares state between items', () => {
  const first=fillMeasurements(blank(),{chest:'40'},'preset');
  const second=fillMeasurements(blank(),{waist:'32'},'previous');
  const reset=resetPreset(first); const reapplied=fillMeasurements(reset,{chest:'41'},'preset');
  expect(reapplied.measurements.chest).toBe('41'); expect(second.measurements).toEqual({waist:'32'});
  expect(editMeasurements({...reapplied,approved:true},{chest:'42'}).approved).toBe(false);
 });
});
