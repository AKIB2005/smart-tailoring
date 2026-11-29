import { describe, expect, it } from 'vitest';
import { workflowTranslations } from './workflowTranslations';

describe('workflow translations', () => {
 it('provides nonempty Marathi and Hindi text for each defined key', () => {
  for (const [key, values] of Object.entries(workflowTranslations)) {
   expect(key.trim()).not.toBe('');
   expect(values).toHaveLength(2);
   expect(values.every(value => value.trim().length > 0)).toBe(true);
  }
 });
});
