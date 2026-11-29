import { describe, expect, it } from 'vitest';
import { applyEmpty, initialPresets } from './presetEngine';
import { parseMeasurement } from '../../domain/validation';

describe('garment suggestions', () => {
 it('offers independent shirt and pant styles', () => {
  expect(initialPresets.filter(p=>p.garment==='shirt').map(p=>p.name)).toEqual(['Apple Cut','Side Cut','Manila']);
  expect(initialPresets.filter(p=>p.garment==='pant').map(p=>p.name)).toEqual(['Narrow','Parallel','Pencil Bottom']);
 });
 it('fills only empty measurements and protects overrides and reused values', () => {
  const saved = {chest:'42', collar:'15 1/2', shoulder:''};
  expect(applyEmpty(saved,{chest:'40', collar:'15', shoulder:'17'})).toEqual({chest:'42',collar:'15 1/2',shoulder:'17'});
  expect(saved.shoulder).toBe('');
 });
 it('keeps independent items separate and rejects invalid values', () => {
  const first = applyEmpty({}, {chest:'40'}); const second = applyEmpty({}, {waist:'32'});
  first.chest = '41'; expect(second).toEqual({waist:'32'});
  expect(parseMeasurement('1/0')).toBeNull(); expect(parseMeasurement('100')).toBeNull();
 });
});
