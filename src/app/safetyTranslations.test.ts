import { describe, expect, it } from 'vitest';
import { safetyTranslations } from './safetyTranslations';
import { translateDiagnostic } from './languageContext';

describe('data safety translations', () => {
 it('provides translations with the same interpolation fields', () => {
  for (const [key, translations] of Object.entries(safetyTranslations)) {
   const fields = [...key.matchAll(/\{\w+\}/g)].map(m => m[0]).sort();
   for (const text of translations) {
    expect(text.trim()).not.toBe('');
    expect([...text.matchAll(/\{\w+\}/g)].map(m => m[0]).sort()).toEqual(fields);
   }
  }
 });
 it('provides translated context while retaining unknown diagnostic details', () => {
  expect(translateDiagnostic('mr','disk problem XYZ')).toContain('तपशील: disk problem XYZ');
  expect(translateDiagnostic('hi','disk problem XYZ')).toContain('विवरण: disk problem XYZ');
  expect(translateDiagnostic('en','disk problem XYZ')).toBe('disk problem XYZ');
 });
});
