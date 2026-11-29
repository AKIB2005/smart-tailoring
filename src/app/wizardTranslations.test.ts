import { describe, expect, it } from 'vitest';
import { wizardTranslations } from './wizardTranslations';
import { translate } from './languageContext';

describe('wizard translations',()=>{
 it('supplies Marathi and Hindi values and preserves interpolation fields',()=>{
  for(const [key,values] of Object.entries(wizardTranslations)){
   expect(values).toHaveLength(2);
   for(const value of values){expect(value.trim()).not.toBe('');for(const parameter of key.match(/\{\w+\}/g) ?? [])expect(value).toContain(parameter);}
  }
 });
 it('interpolates data without translating customer-entered values',()=>{
  expect(translate('mr','Use {name} - {phone}',{name:'Synthetic Name',phone:'9999999999'})).toContain('Synthetic Name - 9999999999');
 });
});
