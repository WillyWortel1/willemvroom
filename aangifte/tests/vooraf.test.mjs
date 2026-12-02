import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { vooraf } from './vooraf.mjs';
test('keuzekaarten in index.html zijn actueel', () => {
  const h = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal(vooraf(h), h, 'Draai: node aangifte/tests/vooraf.mjs --schrijf');
});
