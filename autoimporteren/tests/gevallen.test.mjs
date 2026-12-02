// Vaste voorbeelden met bekende uitkomst (Belastingdienst, RDW, Your Europe) en de nieuwe routes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bereken, brutoBpm, afschrijving, nieuwVoorBtw } from '../js/engine.js';
import { laadData } from './laad.mjs';
const data = laadData();
const tabel = (id) => data.bpm.tabellen.find((t) => t.id === id);
const dicht = (a, b, m = '') => assert.ok(Math.abs(a - b) < 0.005, `${m} ${a} ≠ ${b}`);
const basis = { country: 'DE', buyer: 'private', importDate: '2026-12-02', toCity: 'rotterdam', fromCity: 'duesseldorf' };

test('BD 2026: 130 g/km benzine → bruto-BPM € 8.157', () => dicht(brutoBpm(130, 'benzine', tabel('2026-01')).totaal, 8157));
test('BD 2026: dieseltoeslag 130 g/km → 61 × € 114,83 = € 7.004,63', () => dicht(brutoBpm(130, 'diesel', tabel('2026-01')).dieselBedrag, 7004.63));
test('PDF 2015: 120 g/km → € 2.599 + 10 × € 112', () => dicht(brutoBpm(120, 'benzine', tabel('2015-01')).totaal, 2599 + 10 * 112));
test('PDF jul–dec 2020 PHEV 50 g/km → € 816 + 16 × € 83', () => dicht(brutoBpm(50, 'phev', tabel('2020-07')).totaal, 816 + 16 * 83));
test('EV: vrijgesteld t/m 2024, vast bedrag vanaf 2025', () => {
  assert.equal(brutoBpm(0, 'electric', tabel('2024-01')).totaal, 0);
  assert.equal(brutoBpm(0, 'electric', tabel('2025-01')).totaal, 667);
  assert.equal(brutoBpm(0, 'electric', tabel('2026-01')).totaal, 687);
});
test('forfaitaire afschrijving: tabelwaarden en 100% vanaf 214 maanden', () => {
  assert.equal(afschrijving(0, data.bpm.forfait), 0);
  assert.equal(afschrijving(1, data.bpm.forfait), 12);
  assert.equal(afschrijving(9, data.bpm.forfait), 33);
  assert.equal(afschrijving(114, data.bpm.forfait), 81);
  assert.equal(afschrijving(214, data.bpm.forfait), 100);
});
test('RDW 2026: € 58,50 + € 50 + € 13,10 + € 22,50 = € 144,10', () => {
  const r = bereken({ ...basis, firstReg: '2020-01-01', co2: 120, price: 10000, odometer: 90000 }, data);
  dicht(r.rdw.totaal, 144.1);
});
test('btw nieuw vervoermiddel: of-of (leeftijd OF kilometers)', () => {
  const g = { maxMaanden: 6, maxKm: 6000 };
  assert.equal(nieuwVoorBtw({ firstReg: '2026-09-01', importDate: '2026-12-01', odometer: 9000 }, g).nieuw, true);
  assert.equal(nieuwVoorBtw({ firstReg: '2024-01-01', importDate: '2026-12-01', odometer: 4000 }, g).nieuw, true);
  assert.equal(nieuwVoorBtw({ firstReg: '2024-01-01', importDate: '2026-12-01', odometer: null }, g).nieuw, false);
});

/* ---- EU-landen ---- */
test('EU: buitenlandse btw volgt het land (België 21%, prijs excl. btw, dealer, gebruikt)', () => {
  const r = bereken({ ...basis, country: 'BE', fromCity: 'antwerpen', seller: 'dealer-vat', dePriceVat: 'excl', price: 10000, firstReg: '2021-01-01', co2: 120, odometer: 80000 }, data);
  dicht(r.btw.landBtw, 2100);
  assert.equal(r.btw.nlBtw, 0);
});
test('EU: nieuwe auto uit Frankrijk (20%), prijs incl. → netto ÷ 1,20, 21% NL', () => {
  const r = bereken({ ...basis, country: 'FR', fromCity: 'lille', seller: 'dealer-vat', dePriceVat: 'incl', price: 24000, firstReg: '2026-11-01', co2: 110, odometer: 50 }, data);
  dicht(r.aankoop, 20000); dicht(r.btw.nlBtw, 4200);
});
test('EU: alle 26 landen rekenen zonder fout en met een geldig btw-tarief', () => {
  assert.equal(data.landen.landen.length, 26);
  for (const l of data.landen.landen) {
    const r = bereken({ ...basis, country: l.code, fromCity: l.steden[0].id, seller: 'private', price: 15000, firstReg: '2020-08-01', co2: 125, odometer: 70000 }, data);
    assert.ok(Number.isFinite(r.totaal), l.code);
    assert.ok(l.btw >= 17 && l.btw <= 27, l.code);
    if (l.overzee) assert.equal(r.transport.bekend, false, `${l.code} overzee`); else assert.ok(r.km > 0, l.code);
  }
});
test('EU overzee: eigen transportbedrag maakt de berekening compleet', () => {
  const r = bereken({ ...basis, country: 'MT', seller: 'private', price: 15000, firstReg: '2020-08-01', co2: 125, odometer: 70000, customTransportCost: 1800 }, data);
  assert.equal(r.compleet, true); dicht(r.transport.bruto, 1800);
});
test('EU zelf rijden buiten Duitsland: geen verzonnen exportkentekenprijs', () => {
  const r = bereken({ ...basis, country: 'PL', fromCity: 'poznan', transportMode: 'self', seller: 'private', price: 9000, firstReg: '2019-02-01', co2: 130, odometer: 120000 }, data);
  assert.ok(!r.transport.regels.some((x) => /exportkenteken/i.test(x.label)));
  assert.ok(r.meldingen.some((m) => /tijdelijk exportkenteken/.test(m.tekst)));
});

/* ---- zakelijk ---- */
const zak = { ...basis, buyer: 'business', vatDeductPct: 100, co2: 130, firstReg: '2022-03-01', odometer: 60000 };
test('zakelijk, btw-dealer, gebruikt, prijs incl. 19%: 0%-factuur, 21% verlegd, 100% aftrek', () => {
  const r = bereken({ ...zak, seller: 'dealer-vat', dePriceVat: 'incl', price: 23800 }, data);
  dicht(r.aankoop, 20000); dicht(r.btw.nlBtw, 4200); assert.equal(r.btw.verlegd, true);
  const aftrek = r.regels.find((x) => x.id === 'vat-deduct');
  const trBtw = r.transport.btw;
  dicht(aftrek.bedrag, -(4200 + trBtw));
  assert.equal(r.btw.route, 'zakelijk-icv');
});
test('zakelijk, 60% aftrek: 40% van de btw blijft kosten', () => {
  const r = bereken({ ...zak, seller: 'dealer-vat', dePriceVat: 'excl', price: 20000, vatDeductPct: 60, includeTransportVat: false }, data);
  dicht(r.regels.find((x) => x.id === 'vat-deduct').bedrag, -2520);
});
test('zakelijk, margeauto gebruikt: geen btw, geen aftrek, tip om btw-factuur te vragen', () => {
  const r = bereken({ ...zak, seller: 'dealer-margin', price: 20000, includeTransportVat: false }, data);
  assert.equal(r.btw.nlBtw, 0); assert.equal(r.btw.route, 'zakelijk-marge');
  assert.ok(!r.regels.some((x) => x.id === 'vat-deduct'));
  assert.ok(r.btw.tips.some((t) => /factuur met btw/.test(t)));
});
test('zakelijk, particuliere verkoper, gebruikt: geen btw', () => {
  const r = bereken({ ...zak, seller: 'private', price: 20000, includeTransportVat: false }, data);
  assert.equal(r.btw.nlBtw, 0); assert.equal(r.btw.route, 'zakelijk-particulier-gebruikt');
});
test('zakelijk, particuliere verkoper, nieuw: 21% NL btw, aftrekbaar', () => {
  const r = bereken({ ...zak, seller: 'private', price: 30000, firstReg: '2026-09-01', odometer: 3000, includeTransportVat: false }, data);
  dicht(r.btw.nlBtw, 6300); dicht(r.btw.aftrekbaar, 6300);
});
test('particulier en zakelijk: BPM is gelijk (BPM is niet aftrekbaar)', () => {
  const p = bereken({ ...zak, buyer: 'private', seller: 'dealer-vat', price: 20000 }, data);
  const z = bereken({ ...zak, seller: 'dealer-vat', price: 20000 }, data);
  dicht(p.bpm.rest, z.bpm.rest);
});

/* ---- 2027 ---- */
test('2027: melding “BPM-tarieven 2027 nog niet gepubliceerd” bij invoer in 2027', () => {
  const r = bereken({ ...basis, importDate: '2027-02-01', firstReg: '2021-01-01', co2: 120, price: 15000, odometer: 80000 }, data);
  assert.ok(r.meldingen.some((m) => m.soort === '2027' && /BPM-tarieven 2027 nog niet gepubliceerd/.test(m.tekst)));
  assert.equal(r.bpm.bekend, true);
});
test('2027: nieuwe auto met eerste toelating in 2027 → geen verzonnen BPM', () => {
  const r = bereken({ ...basis, importDate: '2027-03-01', firstReg: '2027-02-01', co2: 120, price: 30000, odometer: 100 }, data);
  assert.equal(r.bpm.bekend, false); assert.equal(r.bpm.rest, null); assert.equal(r.compleet, false);
  assert.equal(r.regels.find((x) => x.id === 'bpm').bedrag, 0);
});
test('2027: rest-BPM gebruikte auto = zelfde als eind 2026 bij gelijke leeftijd-in-maanden', () => {
  const a = bereken({ ...basis, importDate: '2026-12-15', firstReg: '2021-12-15', co2: 120, price: 1, odometer: 1e5 }, data);
  const b = bereken({ ...basis, importDate: '2027-01-15', firstReg: '2022-01-15', co2: 120, price: 1, odometer: 1e5 }, data);
  assert.equal(a.bpm.maanden, b.bpm.maanden);
});
test('bronnen: elk databestand heeft een status en officiële bronlinks', () => {
  assert.match(data.bpm.bron.url, /^https:\/\/download\.belastingdienst\.nl\//);
  assert.match(data.jaren[2026].rdw.bron.url, /^https:\/\/www\.rdw\.nl\//);
  assert.ok(data.jaren[2026].btw.bronnen.every((b) => b.url.startsWith('https://www.belastingdienst.nl/')));
  assert.equal(data.jaren[2027].status, 'niet-gepubliceerd');
  assert.match(data.landen.bron.url, /^https:\/\/europa\.eu\//);
});

test('zonder land geen stille Duitsland-default: transport onbekend, geen Ausfuhr-bedrag', () => {
  const r = bereken({ buyer: 'private', country: '', seller: 'private', price: 10000, firstReg: '2019-06-01', co2: 120, odometer: 80000, importDate: '2026-12-02', toCity: 'rotterdam', transportMode: 'open' }, data);
  assert.equal(r.land, null);
  assert.equal(r.transport.bekend, false);
  assert.ok(r.meldingen.some((m) => /Kies het land van aankoop/.test(m.tekst)));
  assert.ok(!r.regels.some((x) => /Ausfuhr|Kurzzeit/.test(x.label)));
  assert.ok(r.bpm.bekend, 'BPM hangt niet van het herkomstland af');
});
test('zelf rijden: Ausfuhrkennzeichen alleen bij Duitsland, niet bij België', () => {
  const de = bereken({ ...basis, country: 'DE', fromCity: 'duesseldorf', transportMode: 'self', seller: 'private', price: 9000, firstReg: '2019-02-01', co2: 130, odometer: 120000, includeExportPlates: true, exportPlateDays: 30 }, data);
  const be = bereken({ ...basis, country: 'BE', fromCity: 'antwerpen', transportMode: 'self', seller: 'private', price: 9000, firstReg: '2019-02-01', co2: 130, odometer: 120000, includeExportPlates: true, exportPlateCost: 0 }, data);
  assert.ok(de.regels.some((x) => /Ausfuhrkennzeichen/.test(x.label)));
  assert.ok(!be.regels.some((x) => /Ausfuhr|Kurzzeit/.test(x.label)));
});
