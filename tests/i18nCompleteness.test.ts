import test from 'node:test';
import assert from 'node:assert/strict';

import { EN, IT, type TranslationKey } from '@frontend/core/i18n/strings';

test('i18n IT/EN dictionaries have identical keys', () => {
  const itKeys = Object.keys(IT).sort();
  const enKeys = Object.keys(EN).sort();
  assert.deepEqual(enKeys, itKeys, 'EN must define exactly the same keys as IT');
});

test('i18n has no empty translations', () => {
  for (const [key, value] of Object.entries(IT)) {
    assert.equal(typeof value, 'string', `IT.${key} must be a string`);
    assert.ok(value.trim().length > 0, `IT.${key} is empty`);
  }
  for (const [key, value] of Object.entries(EN)) {
    assert.equal(typeof value, 'string', `EN.${key} must be a string`);
    assert.ok(value.trim().length > 0, `EN.${key} is empty`);
  }
});

test('i18n keys are stable string identifiers', () => {
  for (const key of Object.keys(IT) as TranslationKey[]) {
    assert.match(key, /^[A-Za-z0-9]+$/, `invalid i18n key: ${key}`);
  }
});
