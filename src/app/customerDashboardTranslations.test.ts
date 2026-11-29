import { describe, expect, it } from 'vitest';
import { customerDashboardTranslations } from './customerDashboardTranslations';
import { translate } from './languageContext';

describe('dashboard and customer translations',()=>{
 it('has both language values and preserves interpolation placeholders',()=>{
  for(const [key,values] of Object.entries(customerDashboardTranslations)){
   expect(values).toHaveLength(2);
   for(const value of values){expect(value.trim()).not.toBe('');for(const placeholder of key.match(/\{\w+\}/g) ?? [])expect(value).toContain(placeholder);}
  }
 });
 it('interpolates quantities without altering names',()=>{
  expect(translate('mr','{count} customers',{count:3})).toContain('3');
  expect(translate('en','{count} customers',{count:3})).toBe('3 customers');
 });
});
