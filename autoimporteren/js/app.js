// Auto importeren 2.0 — UI. Rekenen gebeurt in engine.js; dit bestand leest het formulier en tekent de uitkomst.
import { bereken, STANDAARD, plusMaanden, afstandHemelsbreed, BRANDSTOFFEN } from './engine.js';

const OPSLAG = 'wv-autoimport-v2';
const API = /(^|\.)willemvroom\.nl$/.test(location.hostname) ? 'https://willem-preview.tail3d2af.ts.net/autoimport-api' : '/autoimport-api';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const form = $('#app');
const fmt = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const fmt2 = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const euro = (n) => { const r = Math.round(n); return r < 0 ? '−' + fmt.format(-r) : fmt.format(r); };
const euroC = (n) => (n < 0 ? '−' + fmt2.format(-n) : fmt2.format(n));
const vandaag = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (v != null && v !== false) e.setAttribute(k, v === true ? '' : v); } for (const c of kids) if (c != null) e.append(c); return e; };

let data, s, inv = new Set(), laatste = null, vanAdvertentie = new Set(), ontbreekt = new Set();

/* ---------- getallen ---------- */
function leesGetal(t) {
  let v = String(t ?? '').trim().replace(/[€\s]/g, '');
  if (!v) return null;
  if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '');
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}
const toonGetal = (n) => (n == null || n === '' ? '' : Number(n).toLocaleString('nl-NL', { maximumFractionDigits: 2 }));

/* ---------- opslag ---------- */
function laad() {
  try {
    const o = JSON.parse(localStorage.getItem(OPSLAG) || 'null');
    if (o && o.v === 2) {
      s = { ...STANDAARD, country: '', ...o.s };
      inv = new Set((o.inv || []).filter((x) => x !== 'eu'));
      // Oude opslag zonder landkeuze rekende stilzwijgend met Duitsland.
      if (!s.country) s.country = (o.inv || []).includes('eu') ? '' : (o.s?.country || 'DE');
      return;
    }
  } catch {}
  s = { ...STANDAARD, country: '', importDate: vandaag() };
}
let bewaarTimer;
function bewaar() { clearTimeout(bewaarTimer); bewaarTimer = setTimeout(() => { try { localStorage.setItem(OPSLAG, JSON.stringify({ v: 2, s, inv: [...inv] })); } catch {} }, 250); }

/* ---------- invoer voor de rekenkern ---------- */
function invoer(x = s, iv = inv) {
  return {
    ...x,
    country: x.country || '',
    transportMode: iv.has('zelfrijden') ? 'self' : (x.transportMode === 'self' ? 'open' : x.transportMode),
    customTransportCost: iv.has('zelfrijden') ? null : x.customTransportCost,
    includeEendagskenteken: iv.has('eendags'),
    bpmMethod: iv.has('bpmmethode') ? x.bpmMethod : 'forfaitair',
    knownBrutoBpm: iv.has('historisch') ? x.knownBrutoBpm : null,
    includeApk: iv.has('extras') && x.includeApk, includeControlekeuring: iv.has('extras') && x.includeControlekeuring,
    includeBpmService: iv.has('extras') && x.includeBpmService, includeBikeCarrierPlate: iv.has('extras') && x.includeBikeCarrierPlate,
    nlComparePrice: iv.has('vergelijk') ? x.nlComparePrice : 0,
  };
}
const land = () => data.landen.landen.find((l) => l.code === s.country) || null;

/* ---------- formulier ---------- */
function vulSelects() {
  const c = $('#f-country');
  c.replaceChildren(el('option', { value: '', text: 'Kies het EU-land' }), ...data.landen.landen.map((l) => el('option', { value: l.code, text: `${l.naam} (btw ${String(l.btw).replace('.', ',')}%)` })));
  $('#f-toCity').replaceChildren(...data.landen.nl.map((x) => el('option', { value: x.id, text: x.naam })));
  vulSteden();
}
function vulSteden() {
  const l = land();
  const sel = $('#f-fromCity');
  if (!l) {
    sel.replaceChildren(el('option', { value: '', text: 'Eerst een land kiezen' }));
    sel.disabled = true;
    s.fromCity = '';
    return;
  }
  sel.disabled = false;
  sel.replaceChildren(...l.steden.map((x) => el('option', { value: x.id, text: x.naam })));
  if (!l.steden.some((x) => x.id === s.fromCity)) s.fromCity = l.standaardStad || l.steden[0].id;
}
function naarFormulier() {
  for (const e of form.elements) {
    if (!e.name || e.name === 'inv' || e.name === 'link') continue;
    const v = s[e.name];
    if (e.type === 'radio') e.checked = String(v) === e.value;
    else if (e.type === 'checkbox') e.checked = !!v;
    else if (e.dataset.soort === 'getal' && e.type !== 'range') { if (document.activeElement !== e) e.value = toonGetal(v); }
    else if (v != null) e.value = v;
  }
  for (const e of $$('input[name=inv]')) e.checked = inv.has(e.value);
}
function uitFormulier(e) {
  if (!e.name || e.name === 'link') return;
  if (e.name === 'inv') { e.checked ? inv.add(e.value) : inv.delete(e.value); return; }
  let v;
  if (e.type === 'checkbox') v = e.checked;
  else if (e.type === 'radio') { if (!e.checked) return; v = e.name === 'exportPlateDays' ? Number(e.value) : e.value; }
  else if (e.dataset.soort === 'getal') v = e.type === 'range' ? Number(e.value) : leesGetal(e.value);
  else v = e.value;
  s[e.name] = v;
  vanAdvertentie.delete(e.name); ontbreekt.delete(e.name);
  if (e.name === 'country') vulSteden();
}
function zichtbaarheid() {
  const l = land();
  for (const x of $$('[data-inv]')) {
    const k = x.dataset.inv, neg = k.startsWith('!'), aan = inv.has(neg ? k.slice(1) : k);
    let tonen = neg ? !aan : aan;
    if (tonen && x.dataset.land) { const lk = x.dataset.land, ln = lk.startsWith('!'), code = l?.code; tonen = ln ? !!code && code !== lk.slice(1) : code === lk; }
    x.hidden = !tonen;
  }
  for (const x of $$('[data-bpm]')) x.hidden = s.bpmMethod !== x.dataset.bpm;
  $('#veld-prijsbtw').hidden = s.seller !== 'dealer-vat';
  $('#veld-aftrek').hidden = s.buyer !== 'business';
  $('#veld-co2').hidden = s.fuel === 'electric' || s.fuel === 'hydrogen';
  $('[data-uit=vatDeductPct]').textContent = `${s.vatDeductPct ?? 100}%`;
  for (const x of $$('.veld')) { const n = $('[name]', x)?.name; x.toggleAttribute('data-van-advertentie', vanAdvertentie.has(n)); x.toggleAttribute('data-ontbreekt', ontbreekt.has(n)); }
  const n = inv.size;
  $('#inventaris-telling').textContent = n ? `${n} gekozen` : 'Basis: transport naar huis';
  const nav = $('#stappen-nav');
  nav.replaceChildren(...$$('.stap').filter((x) => !x.hidden).map((x) => el('a', { href: `#${x.id}`, text: x.dataset.titel })));
}

/* ---------- uitkomst ---------- */
const GROEPEN = [['aankoop', 'Koopprijs', ['aankoop']], ['btw', 'Btw', ['btw']], ['bpm', 'Rest-BPM', ['bpm']], ['transport', 'Transport', ['transport']], ['rdw', 'RDW en platen', ['rdw', 'platen']], ['overig', 'Overig', ['eendags', 'extra']]];
const LABEL = { officieel: 'officieel', indicatie: 'indicatie', eigen: 'jouw invoer', berekend: 'berekend' };
function render() {
  zichtbaarheid();
  const r = bereken(invoer(), data);
  laatste = r;
  const heeft = s.price > 0;
  const kaart = $('.uitkomst'), balk = $('.balk');
  const soort = !heeft ? 'leeg' : r.compleet ? 'klaar' : 'onvolledig';
  kaart.dataset.soort = soort; balk.dataset.soort = soort;
  const zak = r.btw.zakelijk && r.regels.some((x) => x.id === 'vat-deduct');
  const label = !heeft ? 'Vul de koopprijs in' : !r.bpm.bekend ? 'Totaal zonder BPM' : !r.transport.bekend ? 'Totaal zonder transport' : zak ? 'Totaal na btw-aftrek' : 'Totaal in Nederland';
  for (const x of $$('[data-totaal-label]')) x.textContent = label;
  for (const x of $$('[data-totaal]')) x.textContent = heeft ? euro(r.totaal) : '—';
  const sub = [];
  if (heeft) sub.push(r.importkosten >= 0 ? `${euro(r.importkosten)} bovenop de koopprijs` : `${euro(-r.importkosten)} onder de advertentieprijs`);
  if (heeft && zak) sub.push(`btw voorschieten: ${euro(r.btw.nlBtw)}`);
  $('[data-totaal-sub]').textContent = sub.join(' · ');
  $('#sr-uitkomst').textContent = heeft ? `${label}: ${euro(r.totaal)}` : '';
  const st = $('#jaar-status');
  st.textContent = r.jaarStatus.statusLabel; st.className = r.jaarStatus.status === 'vastgesteld' ? 'pill' : 'pill pill-warn';

  // opbouw
  const som = {};
  for (const [k, , gs] of GROEPEN) som[k] = r.regels.filter((x) => gs.includes(x.groep)).reduce((a, b) => a + b.bedrag, 0);
  const pos = GROEPEN.filter(([k]) => som[k] > 0.5);
  const tot = pos.reduce((a, [k]) => a + som[k], 0);
  $('#opbouw').replaceChildren(...(heeft ? pos.map(([k]) => el('span', { class: `g-${k}`, style: `flex-grow:${(som[k] / tot).toFixed(4)}` })) : []));
  $('#legenda').replaceChildren(...(heeft ? pos.map(([k, n]) => el('li', {}, el('i', { class: `g-${k}` }), `${n} ${euro(som[k])}`)) : []));

  // meldingen
  const ms = heeft || r.meldingen.some((m) => m.soort === '2027') ? r.meldingen : [];
  $('#meldingen').replaceChildren(...ms.map((m) => el('p', { class: 'melding', 'data-soort': m.soort, text: m.tekst })));

  // kort
  const kort = $('#uitkomst-kort');
  kort.replaceChildren();
  if (heeft) {
    for (const [k, n] of GROEPEN) {
      if (k === 'btw' && Math.abs(som.btw) < 0.5 && !r.btw.nlBtw) continue;
      if (k === 'overig' && som.overig < 0.5) continue;
      const tekst = k === 'bpm' && !r.bpm.bekend ? 'nog onbekend' : k === 'transport' && !r.transport.bekend ? 'vul zelf in' : euro(som[k]);
      kort.append(el('div', { class: 'rij' }, el('dt', { text: n }), el('dd', { text: tekst })));
    }
    if (r.vergelijk) kort.append(el('div', { class: 'rij sterk' }, el('dt', { text: 'Verschil met Nederlandse occasion' }), el('dd', { class: r.vergelijk.verschil >= 0 ? 'goed' : 'slecht', text: `${r.vergelijk.verschil >= 0 ? 'je bespaart ' : 'duurder: '}${euro(Math.abs(r.vergelijk.verschil))}` })));
  }

  // detail
  const det = $('#uitkomst-detail');
  det.replaceChildren();
  for (const [k, n, gs] of GROEPEN) {
    const rs = r.regels.filter((x) => gs.includes(x.groep));
    if (!rs.length) continue;
    det.append(el('p', { class: 'post-groep', text: n }));
    for (const x of rs) {
      const dt = el('dt', {}, x.label, x.soort ? el('span', { class: `label label-${x.soort}`, text: LABEL[x.soort] }) : null);
      const dd = el('dd', { class: x.bedrag < 0 ? 'min' : '', text: x.onbekend ? '—' : euroC(x.bedrag) });
      det.append(el('dl', { class: 'post' }, dt, dd, x.hint ? el('small', { text: x.hint }) : null));
    }
  }
  renderBpm(r); renderBtw(r); renderPlan(r); renderWatAls(); bewaar();
}
function renderBpm(r) {
  const b = r.bpm, d = $('#bpm-detail');
  d.replaceChildren();
  if (!b.bekend) { d.append(el('p', { class: 'note', text: b.tekst })); return; }
  const rij = (a, c) => el('div', { class: 'rij' }, el('dt', { text: a }), el('dd', { text: c }));
  const dl = el('dl', { class: 'rijen' });
  dl.append(rij('Leeftijd bij de keuring', b.leeftijd));
  if (!b.handmatig) dl.append(rij('Laagste bruto-BPM uit tabel', b.gekozen.periode));
  for (const x of b.gekozen.schijven) dl.append(rij(x.label, euroC(x.bedrag)));
  if (b.gekozen.dieselBedrag) dl.append(rij(`Dieseltoeslag (${b.gekozen.dieselGram} g)`, euroC(b.gekozen.dieselBedrag)));
  dl.append(rij('Bruto-BPM', euroC(b.gekozen.totaal)));
  dl.append(rij(`Forfaitaire afschrijving (${String(Math.round(b.afschrijvingPct * 100) / 100).replace('.', ',')}%)`, `− ${euroC(b.afschrijvingBedrag)}`));
  if (b.methode !== 'forfaitair') dl.append(rij(`Rest-BPM forfaitair (ter vergelijking)`, euroC(b.forfaitRest)));
  const tot = rij(`Rest-BPM (${b.methode})`, euroC(b.rest)); tot.classList.add('sterk'); dl.append(tot);
  d.append(dl);
  if (b.kandidaten.length > 1) d.append(el('p', { class: 'note', text: `Vergeleken tabellen: ${b.kandidaten.map((k) => `${k.periode} ${euro(k.totaal)}`).join(' · ')}. De laagste telt.` }));
  if (b.gekozen.noot) d.append(el('p', { class: 'note', text: b.gekozen.noot }));
  d.append(el('p', { class: 'note', text: b.methodeNoot }));
}
function renderBtw(r) {
  const b = r.btw, box = $('#btw-uitleg');
  box.replaceChildren();
  if (!(s.price > 0)) return;
  box.append(el('p', {}, el('strong', { text: b.nieuw ? 'Nieuw voor de btw. ' : 'Gebruikt voor de btw. ' }), b.uitleg));
  if (b.tips.length) box.append(el('ul', {}, ...b.tips.map((t) => el('li', { text: t }))));
}
const BRON = {
  rdw: 'https://www.rdw.nl/invoeren-exporteren-doorvoeren/invoeren-binnen-europa',
  bpm: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/bpm/bpm',
};
function renderPlan(r) {
  const p = [], l = r.land, e = r.invoer;
  const stap = (titel, tekst, link) => p.push(el('li', {}, el('strong', { text: titel }), el('p', { text: tekst }), link ? el('a', { href: link[1], target: '_blank', rel: 'noopener', text: link[0] }) : null));
  stap('Auto en papieren controleren', `Vergelijk het chassisnummer (VIN) met het kentekenbewijs, vraag het complete kentekenbewijs${l?.code === 'DE' ? ' (Teil I en Teil II)' : ''} en, als het er is, het CvO (COC): de CO₂-waarde daarop bepaalt de BPM.`);
  const rt = r.btw.route;
  if (rt === 'particulier-nieuw') stap('Btw regelen (nieuwe auto)', 'Meld vóór de koop dat de auto naar Nederland gaat. Na aankomst betaal je 21% btw met het formulier ‘Aangifte omzetbelasting intracommunautaire levering en verwerving van nieuwe en bijna nieuwe vervoermiddelen’.', ['Belastingdienst: nieuwe vervoermiddelen uit de EU', data.jaren[2026].btw.bronnen[1].url]);
  else if (rt.startsWith('zakelijk-icv') || rt === 'zakelijk-particulier-nieuw') stap('Btw regelen (zakelijk)', rt === 'zakelijk-particulier-nieuw' ? 'Vraag een factuur. Geef de 21% btw aan in je gewone btw-aangifte en trek die af voor zover je de auto gebruikt voor belaste omzet.' : 'Geef de verkoper je btw-identificatienummer, naam en adres exact zoals bij de KVK. Hij factureert 0%. Jij geeft de btw aan in rubriek 4b en trekt die af in rubriek 5b.', ['Belastingdienst: intracommunautaire verwerving', data.jaren[2026].btw.bronnen[2].url]);
  else if (rt === 'zakelijk-marge') stap('Btw: margeauto', 'Geen btw op de factuur en niets aan te geven. Wil je aftrek? Vraag om een factuur met btw; dan wordt het een intracommunautaire verwerving.', ['Belastingdienst: margegoederen uit de EU', data.jaren[2026].btw.bronnen[3].url]);
  if (e.transportMode === 'self') stap('Zelf naar Nederland rijden', l?.code === 'DE' ? 'Regel een Duits exportkenteken (Ausfuhrkennzeichen) met verzekering. De RDW geeft geen kenteken voor de rit vanuit het buitenland.' : `Regel een tijdelijk exportkenteken in ${l?.naam ?? 'het land van aankoop'}. De RDW geeft geen kenteken voor de rit vanuit het buitenland.`, ['RDW: rijden met een voertuig dat u wilt invoeren', BRON.rdw]);
  else stap('Transport regelen', `Vraag offertes voor ${e.transportMode === 'enclosed' ? 'gesloten' : 'open'} transport van ${r.route.van?.naam ?? l?.naam ?? 'het land van aankoop'} naar ${r.route.naar?.naam ?? 'huis'}. De rekenhulp gebruikt een schatting zolang je geen offerte invult.`);
  stap('Afspraak RDW-keuring', `Maak online een afspraak (${r.btw.zakelijk ? 'DigiD of eHerkenning' : 'DigiD'}) en betaal ${euroC(r.rdw.regels.filter((x) => x.soort === 'officieel').reduce((a, b) => a + b.bedrag, 0))}. Neem het complete buitenlandse kentekenbewijs, je ID en het CvO mee. De keuring duurt 25 tot 55 minuten.${e.includeEendagskenteken ? ' Voeg bij de afspraak het gratis eendagskenteken toe.' : ''}`, ['RDW: voertuig invoeren vanuit een Europees land', BRON.rdw]);
  stap('BPM-aangifte doen', r.bpm.bekend ? `Na de keuring doe je aangifte bij de Belastingdienst. Verwachte rest-BPM: ${euroC(r.bpm.rest)} (${r.bpm.methode}). ${r.bpm.methode === 'forfaitair' ? 'Dat kan online.' : 'Met koerslijst of taxatie gaat de aangifte op papier.'}` : 'Na de keuring doe je aangifte bij de Belastingdienst. Het bedrag kan de rekenhulp nog niet berekenen (zie de melding bij de uitkomst).', ['Belastingdienst: bpm', BRON.bpm]);
  stap('Kenteken, platen en verzekering', 'Na akkoord van de RDW én de Belastingdienst stuurt de RDW binnen 5 werkdagen het kentekenbewijs. Laat gele platen maken bij een erkende fabrikant en sluit een WA-verzekering af. De motorrijtuigenbelasting komt vanzelf.' + (e.includeApk ? ' Geen geldige buitenlandse APK? Laat direct een APK doen.' : ''));
  $('#stappenplan').replaceChildren(...p);
}

/* ---------- wat als ---------- */
function waState() {
  const k = Number($('#wa-korting').value), m = Number($('#wa-later').value), rij = $('#wa-rijden').checked;
  return { k, m, rij };
}
function waInvoer() {
  const { k, m, rij } = waState();
  const x = { ...s, price: (s.price || 0) * (1 - k / 100), importDate: plusMaanden(s.importDate || vandaag(), m) };
  const iv = new Set(inv);
  if (rij) iv.has('zelfrijden') ? iv.delete('zelfrijden') : iv.add('zelfrijden');
  return { x, iv };
}
function renderWatAls() {
  const { k, m, rij } = waState();
  $('[data-wa-uit=korting]').textContent = `${k}%`;
  $('[data-wa-uit=later]').textContent = `${m} ${m === 1 ? 'maand' : 'maanden'}`;
  $('[data-wa-tekst=rijden]').textContent = inv.has('zelfrijden') ? 'Laten brengen in plaats van zelf rijden' : 'Zelf rijden in plaats van transport';
  const knop = $('[data-actie=wa-overnemen]');
  if (!(s.price > 0)) { $('[data-wa=nu]').textContent = '—'; $('[data-wa=na]').textContent = '—'; $('[data-wa=verschil]').textContent = ''; knop.disabled = true; return; }
  const { x, iv } = waInvoer();
  const na = bereken(invoer(x, iv), data);
  const v = na.totaal - laatste.totaal;
  $('[data-wa=nu]').textContent = euro(laatste.totaal);
  $('[data-wa=na]').textContent = euro(na.totaal);
  const vv = $('[data-wa=verschil]');
  vv.textContent = Math.abs(v) < 1 ? 'Geen verschil' : `${v < 0 ? 'Scheelt' : 'Kost'} ${euro(Math.abs(v))}${m && Math.abs(na.bpm.rest - laatste.bpm.rest) >= 1 ? ` (BPM ${na.bpm.rest < laatste.bpm.rest ? '−' : '+'}${euro(Math.abs(na.bpm.rest - laatste.bpm.rest))})` : ''}`;
  vv.className = `wa-verschil ${v < -0.5 ? 'goed' : v > 0.5 ? 'slecht' : ''}`;
  knop.disabled = !(k || m || rij);
}

/* ---------- link plakken ---------- */
const statusBox = $('#link-status');
function status(soort, ...kids) { statusBox.dataset.soort = soort; statusBox.replaceChildren(...kids.filter((k) => k != null && k !== "")); }
const VELD = { price: 'price', firstReg: 'firstReg', odometer: 'odometer', fuel: 'fuel', co2: 'co2', make: 'make', model: 'model' };
const SITE = { autoscout24: 'AutoScout24', kleinanzeigen: 'Kleinanzeigen', 'mobile.de': 'mobile.de' };
const AS_LAND = { de: 'DE', nl: 'NL', be: 'BE', at: 'AT', fr: 'FR', it: 'IT', es: 'ES', lu: 'LU', pl: 'PL', cz: 'CZ', hu: 'HU', ro: 'RO', bg: 'BG', se: 'SE', hr: 'HR' };
const linkWaarde = () => ($('#link')?.value || '').trim();
function landVanLink(url, site, listingCountry) {
  const bekend = (c) => (data.landen.landen.some((x) => x.code === c) ? c : '');
  if (site === 'kleinanzeigen' || site === 'mobile.de') return bekend('DE');
  if (site === 'autoscout24') {
    try {
      const tld = new URL(url).hostname.toLowerCase().match(/autoscout24\.([a-z]{2,3})$/)?.[1];
      if (tld && AS_LAND[tld]) return bekend(AS_LAND[tld]);
    } catch {}
  }
  return bekend(listingCountry === 'GR' ? 'EL' : listingCountry);
}
let bezig = false, laatsteUrl = '';
async function ophalen(tekst) {
  const url = String(tekst || '').trim();
  if (!url || bezig) return;
  if (!/https?:\/\//i.test(url)) { status('fout', el('strong', { text: 'Dat lijkt geen link.' }), 'Plak de volledige link van de advertentie (begint met https://).'); return; }
  if (url === laatsteUrl && statusBox.dataset.soort === 'ok') return;
  bezig = true; laatsteUrl = url;
  const knop = $('[data-actie=ophalen]');
  knop.classList.add('bezig'); knop.disabled = true;
  status('bezig', 'Advertentie ophalen…');
  try {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 20000);
    const res = await fetch(`${API}/listing`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url }), signal: ctrl.signal });
    clearTimeout(t);
    const j = await res.json().catch(() => ({ ok: false, message: 'Onverwacht antwoord van de server.' }));
    if (!j.ok) return fout(j);
    toepassen(j);
  } catch {
    fout({ code: 'netwerk', message: 'De ophaaldienst is nu niet bereikbaar. Vul de gegevens zelf in; die staan in de advertentie.' });
  } finally { bezig = false; knop.classList.remove('bezig'); knop.disabled = false; }
}
function fout(j) {
  if (vanAdvertentie.size || ontbreekt.size) { vanAdvertentie.clear(); ontbreekt.clear(); zichtbaarheid(); }
  const site = SITE[j.site] ? `${SITE[j.site]}: ` : '';
  const knop = el('button', { type: 'button', class: 'tekstknop', text: 'Vul zelf in' });
  knop.addEventListener('click', () => { $('#s-auto').scrollIntoView({ behavior: 'smooth', block: 'start' }); $('#f-make').focus({ preventScroll: true }); });
  status('fout', el('strong', { text: `${site}niet overgenomen` }), j.message || 'Dat lukte niet.', ' ', knop);
}
function toepassen(j) {
  const L = j.listing;
  vanAdvertentie = new Set(); ontbreekt = new Set();
  const zet = (k, v) => { s[k] = v; if (v != null && v !== '') vanAdvertentie.add(k); else ontbreekt.add(k); };
  zet('make', L.make || ''); zet('model', L.model || '');
  zet('price', L.price ?? null); zet('firstReg', L.firstReg || ''); zet('odometer', L.odometer ?? null);
  if (L.fuel) zet('fuel', L.fuel); else ontbreekt.add('fuel');
  if (L.fuel !== 'electric' && L.fuel !== 'hydrogen') zet('co2', L.co2 > 0 ? L.co2 : null);
  if (!L.firstReg) ontbreekt.delete('firstReg');
  if (L.seller) { s.seller = L.seller; vanAdvertentie.add('seller'); }
  if (L.priceVat) s.dePriceVat = L.priceVat;
  s.country = landVanLink(j.url || linkWaarde(), j.site, L.country);
  if (s.country) vanAdvertentie.add('country');
  vulSteden();
  const l = land();
  if (l && L.lat != null && L.lon != null) {
    let best = l.steden[0], bd = Infinity;
    for (const c of l.steden) { const d = afstandHemelsbreed({ lat: L.lat, lon: L.lon }, c); if (d < bd) { bd = d; best = c; } }
    s.fromCity = best.id;
  }
  if (document.activeElement && document.activeElement !== $('#link')) document.activeElement.blur();
  naarFormulier(); render();
  const feiten = [L.price ? euro(L.price) : null, L.odometer != null ? `${L.odometer.toLocaleString('nl-NL')} km` : null, L.firstReg ? L.firstReg.slice(5, 7) + '/' + L.firstReg.slice(0, 4) : 'nieuw', L.fuel ? BRANDSTOFFEN[L.fuel] : L.fuelLabel, L.co2 ? `${L.co2} g/km CO₂` : null, L.city].filter(Boolean);
  const mis = (j.missing || []).filter((m) => m !== 'datum eerste toelating' || L.firstReg);
  status('ok', el('strong', { text: `Overgenomen uit ${SITE[j.site] || j.site}: ${L.title || `${L.make ?? ''} ${L.model ?? ''}`}` }), el('ul', { class: 'feiten' }, ...feiten.map((f) => el('li', { text: f }))),
    mis.length ? el('p', { class: 'ontbreekt', text: `Niet in de advertentie, vul zelf in: ${mis.join(', ')}.` }) : null,
    s.country ? null : el('p', { class: 'ontbreekt', text: 'Het land van aankoop staat niet in de advertentie of is Nederland (geen invoer). Kies het EU-land zelf.' }));
  if (ontbreekt.has('co2')) setTimeout(() => $('#f-co2').focus({ preventScroll: true }), 50);
}

/* ---------- gebeurtenissen ---------- */
function koppel() {
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', (e) => { if (e.target.name === 'link') return; uitFormulier(e.target); if (e.target.name === 'country' || e.target.name === 'inv') naarFormulier(); render(); });
  form.addEventListener('change', (e) => { if (e.target.name === 'link') return; if (e.target.dataset.soort === 'getal' && e.target.type !== 'range') e.target.value = toonGetal(s[e.target.name]); if (e.target.type === 'radio' || e.target.type === 'checkbox' || e.target.tagName === 'SELECT') { uitFormulier(e.target); naarFormulier(); render(); } });
  const link = $('#link');
  link.addEventListener('paste', () => setTimeout(() => ophalen(link.value), 0));
  link.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); ophalen(link.value); } });
  document.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-actie]');
    if (!a) return;
    const act = a.dataset.actie;
    if (act === 'ophalen') ophalen(link.value);
    if (act === 'klembord') {
      try { const t = await navigator.clipboard.readText(); link.value = t; ophalen(t); }
      catch { status('fout', 'Plakken uit het klembord mag hier niet automatisch. Tik lang in het veld en kies ‘Plak’.'); link.focus(); }
    }
    if (act === 'naar-stappen') $('#stappen').scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (act === 'wa-overnemen') {
      const { x, iv } = waInvoer();
      s = { ...s, price: Math.round(x.price), importDate: x.importDate }; inv = iv;
      $('#wa-korting').value = 0; $('#wa-later').value = 0; $('#wa-rijden').checked = false;
      naarFormulier(); render();
    }
    if (act === 'wissen') { localStorage.removeItem(OPSLAG); s = { ...STANDAARD, country: '', importDate: vandaag() }; inv = new Set(); vanAdvertentie.clear(); ontbreekt.clear(); link.value = ''; status('', ''); vulSteden(); naarFormulier(); render(); }
  });
  for (const id of ['wa-korting', 'wa-later', 'wa-rijden']) $(`#${id}`).addEventListener('input', renderWatAls);
  if (navigator.clipboard?.readText) $('[data-actie=klembord]').hidden = false;
}

function renderBronnen() {
  const j26 = data.jaren[2026], j27 = data.jaren[2027];
  const item = (titel, url, st, stTekst) => el('li', {}, el('a', { href: url, target: '_blank', rel: 'noopener', text: titel }), el('span', { class: `pill bron-status${st === 'ok' ? '' : ' pill-warn'}`, text: stTekst }));
  $('#bronnen').replaceChildren(
    item(data.bpm.bron.titel, data.bpm.bron.url, 'ok', 'BPM 2015–2026 vastgesteld'),
    item(data.bpm.forfait.bron.titel, data.bpm.forfait.bron.url, 'ok', 'vastgesteld'),
    ...j26.btw.bronnen.map((b) => item(b.titel, b.url, 'ok', 'geldend')),
    item(j26.rdw.bron.titel, j26.rdw.bron.url, 'ok', 'RDW 2026 vastgesteld'),
    item(data.landen.bron.titel, data.landen.bron.url, 'ok', 'btw-tarieven EU'),
    item(j27.aangekondigd.bron.titel, j27.aangekondigd.bron.url, 'warn', 'BPM-tarieven 2027 nog niet gepubliceerd'),
    el('li', { class: 'note', text: `Transport, kentekenplaten, exportkenteken, verzekering, APK en adviseur zijn schattingen: ${j26.indicaties.label.toLowerCase()}` }),
  );
}

async function start() {
  const get = (p) => fetch(`/autoimporteren/data/${p}`).then((r) => { if (!r.ok) throw new Error(p); return r.json(); });
  const [bpm, j26, j27, landen] = await Promise.all([get('bpm.json'), get('2026.json'), get('2027.json'), get('landen.json')]);
  data = { bpm, jaren: { 2026: j26, 2027: j27 }, landen };
  laad();
  if (!s.importDate) s.importDate = vandaag();
  vulSelects(); naarFormulier(); koppel(); renderBronnen(); render();
}
start().catch(() => { $('#link-status').dataset.soort = 'fout'; $('#link-status').textContent = 'De rekenhulp kon de tarieven niet laden. Ververs de pagina.'; });
