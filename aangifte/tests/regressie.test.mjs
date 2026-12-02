// Draai met: node --test aangifte/tests/*.test.mjs
// 1) De 40 rekencontroles uit de vorige app moeten kloppen.
// 2) De volledige uitkomst van elke case moet exact gelijk zijn aan de vorige engine (golden.json).
// 3) 5000 deterministische willekeurige invoeren: hash van de uitkomst gelijk aan de vorige engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { laadAlles } from './laad.mjs';
laadAlles();
const E = await import('../js/engine.js');
const { ALLE_CASES, controleer } = await import('./cases.mjs');
const { prng, maakInvoer, maakTarieven2027 } = await import('./fuzz.mjs');
const golden = JSON.parse(fs.readFileSync(new URL('./golden.json', import.meta.url), 'utf8'));
const schoon = (o) => JSON.parse(JSON.stringify(o));

test('40 rekencontroles kloppen', () => {
  const r = controleer();
  assert.equal(r.length, 40);
  assert.deepEqual(r.filter((c) => !c.ok).map((c) => `${c.id}: ${c.details.join(' · ')}`), []);
});

test('volledige uitkomst per case gelijk aan vorige engine', () => {
  for (const c of ALLE_CASES) assert.deepEqual(schoon(E.bereken(structuredClone(c.input))), golden.cases[c.id], `case ${c.id}`);
});

test('5000 willekeurige invoeren gelijk aan vorige engine', () => {
  const rnd = prng(golden.seed);
  golden.fuzz.forEach((hash, i) => {
    const inv = maakInvoer(E.standaardInvoer, rnd);
    const t = inv.year === 2027 ? maakTarieven2027(E.tarieven2027Standaard, rnd) : null;
    const h = createHash('sha256').update(JSON.stringify(schoon(E.bereken(inv, t)))).digest('hex').slice(0, 16);
    assert.equal(h, hash, `fuzz ${i}`);
  });
});

test('elk tariefbestand heeft status, label en bronnen', () => {
  for (const j of [2025, 2026, 2027, 2028]) {
    const d = JSON.parse(fs.readFileSync(new URL(`../data/${j}.json`, import.meta.url), 'utf8'));
    assert.ok(d.status && d.label && d.bronnen.length > 0, `data/${j}.json`);
    for (const b of d.bronnen) assert.match(b.url, /^https:\/\//);
  }
});
