import { describe, expect, it } from 'vitest';
import { orderTranslations } from './orderTranslations';
import { translate } from './languageContext';

describe('order translations', () => {
 it('provides both translations and preserves interpolation fields', () => {
  for (const [key, translations] of Object.entries(orderTranslations)) {
   const fields = [...key.matchAll(/\{\w+\}/g)].map(match => match[0]).sort();
   for (const text of translations) {
    expect(text.trim()).not.toBe('');
    expect([...text.matchAll(/\{\w+\}/g)].map(match => match[0]).sort()).toEqual(fields);
   }
  }
 });
 it('interpolates customer-entered text unchanged', () => {
  expect(translate('mr','Notes: {notes}',{notes:'Custom note'})).toContain('Custom note');
 });
});
