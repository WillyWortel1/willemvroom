// 1.0 ↔ 2.0: voor Duitsland en een particuliere koper moeten de bedragen gelijk zijn.
// golden.json is gemaakt met de rekenkern van 1.0. Bewuste verschillen staan in VERSCHILLEN en worden apart getest.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bereken, maanden } from '../js/engine.js';
import { laadData, lees } from './laad.mjs';
const data = laadData();
const golden = lees('./golden.json').gevallen;
const STANDAARD_OUD = { importDate: '2026-12-02', fuel: 'benzine', odometer: 0, price: 0, seller: 'private', dePriceVat: 'incl', fromCity: 'duesseldorf', toCity: 'rotterdam', customKm: null, transportMode: 'open', includeTransportVat: true, includeApk: false, includePlates: true, plateStyle: 'standaard', includeBikeCarrierPlate: false, includeEendagskenteken: true, eendagsPlateMode: 'koop', includeEendagsInsurance: true, includeBpmService: false, includeExportPlates: true, includeControlekeuring: false, bpmMethod: 'forfaitair', marketValue: 0, originalNetCatalog: 0, taxatieBpm: 0, knownBrutoBpm: null, tollEuro: 0, exportPlateDays: 30, firstReg: '', co2: 0 };

export const VERSCHILLEN = {
  grens: 'Btw-grens: 1.0 rekende “nieuw” bij < 6 maanden / < 6.000 km; de wet zegt “niet langer dan 6 maanden / niet meer dan 6.000 km” (≤).',
  dealerInclNieuw: '1.0 rekende bij een nieuwe auto van een btw-dealer met prijs incl. buitenlandse btw 21% over de bruto prijs (dubbele btw). 2.0 haalt eerst de buitenlandse btw eraf (factuur 0%).',
  co2Leeg: '1.0 rekende met 0 g/km als de CO₂ ontbrak (te lage BPM). 2.0 meldt dat de BPM niet te berekenen is.',
};
function soort(inv) {
  const m = maanden(inv.firstReg, inv.importDate);
  const nieuw1 = !inv.firstReg || m < 6 || inv.odometer < 6000;
  const nieuw2 = !inv.firstReg || m <= 6 || inv.odometer <= 6000;
  if (nieuw1 !== nieuw2) return 'grens';
  if (nieuw2 && inv.seller === 'dealer-vat' && inv.dePriceVat === 'incl' && inv.price > 0) return 'dealerInclNieuw';
  if (!['electric', 'hydrogen'].includes(inv.fuel) && !(inv.co2 > 0) && !(inv.knownBrutoBpm > 0)) return 'co2Leeg';
  return 'gelijk';
}
const dicht = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-6, `${msg}: 2.0=${a} 1.0=${b}`);

test(`regressie: ${golden.length} gevallen uit 1.0 (Duitsland, particulier)`, () => {
  const tel = { gelijk: 0, grens: 0, dealerInclNieuw: 0, co2Leeg: 0 };
  for (const g of golden) {
    const inv = { ...STANDAARD_OUD, ...g.inv, country: 'DE', buyer: 'private' };
    const s = soort(inv); tel[s]++;
    const r = bereken(inv, data);
    if (s !== 'gelijk') {
      // Alleen de btw/aankoop verschilt bewust; BPM en alle andere posten moeten gelijk blijven.
      dicht(r.bpm.rest, g.oud.bpm, `bpm (${s})`);
      const gr = {};
      for (const x of r.regels) gr[x.groep] = (gr[x.groep] || 0) + x.bedrag;
      for (const k of ['bpm', 'transport', 'eendags', 'rdw', 'platen', 'extra']) dicht(gr[k] || 0, g.oud.groepen[k] || 0, `groep ${k} (${s})`);
      continue;
    }
    const ctx = JSON.stringify(g.inv);
    dicht(r.totaal, g.oud.landed, `totaal ${ctx}`);
    dicht(r.bpm.rest, g.oud.bpm, `bpm ${ctx}`);
    dicht(r.aankoop, g.oud.purchase, `aankoop ${ctx}`);
    dicht(r.km, g.oud.km, `km ${ctx}`);
    const groepen = {};
    for (const x of r.regels) groepen[x.groep] = (groepen[x.groep] || 0) + x.bedrag;
    for (const k of new Set([...Object.keys(groepen), ...Object.keys(g.oud.groepen)])) dicht(groepen[k] || 0, g.oud.groepen[k] || 0, `groep ${k} ${ctx}`);
    assert.equal(r.regels.length, g.oud.aantal, `aantal regels ${ctx}`);
  }
  assert.ok(tel.gelijk > 700, `te weinig vergelijkbare gevallen: ${JSON.stringify(tel)}`);
  console.log('  vergeleken:', JSON.stringify(tel));
});

test('bewust verschil: btw-grens precies 6 maanden en precies 6.000 km is “nieuw”', () => {
  const basis = { ...STANDAARD_OUD, country: 'DE', buyer: 'private', seller: 'private', price: 20000, co2: 120, importDate: '2026-07-01' };
  assert.equal(bereken({ ...basis, firstReg: '2026-01-01', odometer: 20000 }, data).btw.nieuw, true);
  assert.equal(bereken({ ...basis, firstReg: '2025-01-01', odometer: 6000 }, data).btw.nieuw, true);
  assert.equal(bereken({ ...basis, firstReg: '2025-01-01', odometer: 6001 }, data).btw.nieuw, false);
  assert.equal(bereken({ ...basis, firstReg: '2025-12-31', odometer: 20000 }, data).btw.nieuw, false);
});

test('bewust verschil: nieuwe auto van btw-dealer, prijs incl. 19% → 0%-factuur + 21% NL', () => {
  const r = bereken({ ...STANDAARD_OUD, country: 'DE', buyer: 'private', seller: 'dealer-vat', dePriceVat: 'incl', price: 35700, firstReg: '2026-10-01', importDate: '2026-11-15', odometer: 500, co2: 120 }, data);
  dicht(r.aankoop, 30000, 'netto');
  dicht(r.btw.nlBtw, 6300, 'nl btw');
});

test('bewust verschil: CO₂ leeg bij brandstofauto → BPM onbekend, niet € 0', () => {
  const r = bereken({ ...STANDAARD_OUD, country: 'DE', firstReg: '2020-01-01', importDate: '2026-06-01', co2: null, price: 10000, odometer: 90000 }, data);
  assert.equal(r.bpm.bekend, false);
  assert.equal(r.compleet, false);
  assert.ok(r.meldingen.some((m) => /CO₂-uitstoot ontbreekt/.test(m.tekst)));
});
