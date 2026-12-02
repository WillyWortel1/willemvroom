// Draai met: node --test aangifte/tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OPSLAG, OUD, OUD_2027, OPSLAG_SLEUTELS, wisOpslag } from '../js/opslag.js';

function mockOpslag(start = {}) {
  const data = { ...start };
  return {
    getItem: (k) => (Object.hasOwn(data, k) ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: (k) => { delete data[k]; },
    key: (i) => Object.keys(data)[i] ?? null,
    get length() { return Object.keys(data).length; },
    dump: () => ({ ...data }),
  };
}

test('opslag-sleutels dekken huidige en gemigreerde invoer', () => {
  assert.deepEqual(OPSLAG_SLEUTELS, [OPSLAG, OUD, OUD_2027]);
  assert.equal(OPSLAG, 'wv-aangifte-v1');
  assert.equal(OUD, 'aangifte-tool-v16');
  assert.equal(OUD_2027, 'aangifte-2027-instellingen-v5');
});

test('wisOpslag wist alle appsleutels en laat thema en tekstgrootte staan', () => {
  const ls = mockOpslag({
    [OPSLAG]: '{"versie":1}',
    [OUD]: '{"state":{}}',
    [OUD_2027]: '{"state":{}}',
    'wv-theme': 'dark',
    'wv-textsize': '110',
  });
  const ss = mockOpslag({ [OPSLAG]: 'rest', andere: 'blijft' });
  wisOpslag(ls, ss);
  assert.equal(ls.getItem(OPSLAG), null);
  assert.equal(ls.getItem(OUD), null);
  assert.equal(ls.getItem(OUD_2027), null);
  assert.equal(ls.getItem('wv-theme'), 'dark');
  assert.equal(ls.getItem('wv-textsize'), '110');
  assert.equal(ss.getItem(OPSLAG), null);
  assert.equal(ss.getItem('andere'), 'blijft');
});

test('app.js opent een in-page dialog en gebruikt geen confirm()', () => {
  const src = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /\bconfirm\s*\(/);
  assert.match(src, /#wis-bevestiging'\)\.showModal\s*\(/);
  assert.match(src, /wisOpslag\s*\(/);
  assert.match(src, /Alles gewist/);
});

test('index.html heeft een native bevestigingsdialog', () => {
  const h = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(h, /<dialog id="wis-bevestiging"/);
  assert.match(h, /aria-labelledby="wis-titel"/);
  assert.match(h, /method="dialog"/);
  assert.match(h, /value="wis"/);
  assert.match(h, /autofocus/);
  assert.doesNotMatch(h, /role="dialog"|aria-modal/);
  assert.match(h, /id="melding"[^>]*aria-live="polite"/);
});
