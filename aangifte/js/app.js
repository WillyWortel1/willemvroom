// Aangifte — interface. Rekenen gebeurt in engine.js, tarieven staan in /aangifte/data/<jaar>.json.
import * as E from './engine.js';
import { STAPPEN, LIJSTEN, TARIEVEN_2027, veldenVan, sleutelsVan, migratieZonderHeelJaar } from './velden.js';
import { inventarisHtml, svg } from './weergave.js';
import { OPSLAG, OUD, OUD_2027, wisOpslag } from './opslag.js?v=20261203-wissen';

const JAREN = [2025, 2026, 2027];
const STANDAARD_JAAR = 2026;
const rustig = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const eur = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const eurC = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const getal = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 2 });
const pct = (r) => new Intl.NumberFormat('nl-NL', { style: 'percent', maximumFractionDigits: 2 }).format(r);
const B = (n) => eur.format(Math.round(n || 0));

let DATA = {};
let S; // toestand

// ---------- opslag ----------
function leeg() {
  const w = E.standaardInvoer(STANDAARD_JAAR); delete w.year;
  return { versie: 1, jaar: STANDAARD_JAAR, gekozen: [], waarden: w, tarieven2027: null };
}
function laad() {
  try { const s = JSON.parse(localStorage.getItem(OPSLAG)); if (s && s.versie === 1) return { ...leeg(), ...s, waarden: { ...leeg().waarden, ...s.waarden } }; } catch {}
  return migreer() ?? leeg();
}
/** Neemt bewaarde invoer van de vorige app over (aangifte-tool-v16). De oude gegevens blijven staan. */
function migreer() {
  let oud;
  try { oud = JSON.parse(localStorage.getItem(OUD))?.state?.input; } catch { return null; }
  if (!oud || typeof oud !== 'object') return null;
  const s = leeg();
  for (const k of Object.keys(s.waarden)) if (k in oud) s.waarden[k] = oud[k];
  const w = s.waarden, d = E.standaardInvoer(STANDAARD_JAAR);
  const anders = (keys) => keys.some((k) => JSON.stringify(w[k]) !== JSON.stringify(d[k]));
  const g = [];
  if (anders(['loon', 'loonheffing', 'uitkeringPensioen', 'uitkeringHeffing', 'jonggehandicapten'])) g.push('werk');
  if (w.aow === 'above' || w.aowMaand >= 1) g.push('aow');
  if (anders(['winst'])) g.push('onderneming');
  if (w.hasEigenWoning) g.push('woning');
  if (anders(veldenVan(STAPPEN.find((x) => x.id === 'vermogen')).flatMap(sleutelsVan).concat('verhuurdeWoningen'))) g.push('vermogen');
  if (anders(['box2Inkomen', 'dividendbelasting'])) g.push('box2');
  if (anders(['zorgkosten', 'giftenPeriodiek', 'giftenOverig', 'partneralimentatie'])) g.push('aftrek');
  if (w.iack) g.push('kinderen');
  if (w.fiscalePartner) g.push('partner');
  if (w.toeslagenMeenemen) g.push('toeslagen');
  if (w.woonpositie !== 'binnenlands' || (w.buitenlandRegels || []).length || w.partieleBuitenland) g.push('buitenland');
  if (w.migratie !== 'geen') g.push('migratie');
  if (w.voorlopigeAanslag) g.push('voorlopig');
  s.gekozen = g;
  try { const t = JSON.parse(localStorage.getItem(OUD_2027))?.state; if (t?.modus === 'eigen' && t.waarden) s.tarieven2027 = t.waarden; } catch {}
  s.gemigreerd = true;
  return s;
}
let bewaarTimer;
function bewaar() { clearTimeout(bewaarTimer); bewaarTimer = setTimeout(() => { try { localStorage.setItem(OPSLAG, JSON.stringify(S)); } catch {} }, 250); }

// ---------- rekenen ----------
const gekozen = () => new Set(S.gekozen);
function context(jaar = S.jaar) {
  const g = gekozen();
  return { jaar, tarieven: jaar === 2027 && tarieven2027() ? E.tarievenVoorJaar(2027, tarieven2027()) : E.IB[jaar], waarden: S.waarden, gekozen: g, personen: g.has('partner') ? 2 : 1 };
}
function zichtbaar(v, w, g) { return !v.toon || v.toon(w, g); }
/** Invoer voor de engine: alleen aangevinkte stappen en zichtbare velden tellen; de rest blijft op de standaardwaarde. */
function invoer(jaar = S.jaar, waarden = S.waarden) {
  const e = E.standaardInvoer(jaar), g = gekozen();
  for (const stap of STAPPEN) {
    if (!g.has(stap.id)) continue;
    for (const v of veldenVan(stap)) {
      if (v.lijst) { e[v.lijst] = structuredClone(waarden[v.lijst] || []); continue; }
      if (!zichtbaar(v, waarden, g)) continue;
      for (const k of sleutelsVan(v)) e[k] = waarden[k];
    }
    Object.assign(e, stap.zet);
  }
  if (g.has('buitenland')) {
    const r = e.buitenlandRegels;
    e.buitenlandBruto = r.reduce((a, x) => a + x.bruto, 0);
    e.buitenlandBelasting = r.reduce((a, x) => a + x.belasting, 0);
    e.buitenlandMethode = r[0]?.methode ?? 'vrijstelling';
    e.buitenlandSoort = r[0]?.soort ?? 'loon';
  }
  if (e.fiscalePartner) e.alleenstaandeOudere = false;
  return e;
}
function tarieven2027() { return S.tarieven2027 && E.tarieven2027Gewijzigd(S.tarieven2027) ? S.tarieven2027 : null; }
function reken(jaar = S.jaar, waarden = S.waarden) {
  const r = E.bereken(invoer(jaar, waarden), jaar === 2027 ? tarieven2027() : null);
  return { r, saldo: r.heeftPartner ? r.huishoudenSaldo : r.saldo, leeg: E.isLeeg(r) };
}

// ---------- invoer lezen/schrijven ----------
function leesBedrag(str) {
  let s = String(str).replace(/[€\s\u00a0]/g, '');
  if (s === '' || s === '-') return null;
  const neg = s.startsWith('-') || s.startsWith('−'); s = s.replace(/^[-−]/, '');
  if (s.includes(',') ) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? (neg ? -n : n) : null;
}
const toonBedrag = (n) => (n === null || n === undefined || n === '' ? '' : getal.format(n));
const tekst = (x, c) => (typeof x === 'function' ? x(c) : x);

// ---------- weergave ----------
function renderJaar() {
  $('#jaar').innerHTML = JAREN.map((j) => `<label class="seg"><input type="radio" name="jaar" value="${j}" ${j === S.jaar ? 'checked' : ''}><span>${j}</span></label>`).join('');
  const d = DATA[S.jaar];
  $('#jaar-status').innerHTML = `<span class="pill ${d.status === 'vastgesteld' ? '' : 'pill-warn'}">${esc(d.status === 'vastgesteld' ? d.label : 'Voorlopig · ' + d.label)}</span>`;
}

function renderInventaris() {
  const g = gekozen();
  $('#inventaris-lijst').innerHTML = inventarisHtml(g);
  $('#inventaris-telling').textContent = g.size ? `${g.size} gekozen` : 'Nog niets gekozen';
}

function veldHtml(v, c, pad = '') {
  const w = pad ? c.item : S.waarden, g = c.gekozen;
  if (v.kop) return `<h4 class="kop">${esc(v.kop)}</h4>${v.tekst ? `<p class="note">${esc(v.tekst)}</p>` : ''}`;
  if (v.tekst && !v.type) return zichtbaar(v, w, g) ? `<p class="note">${esc(v.tekst)}</p>` : '';
  if (v.lijst) return lijstHtml(v.lijst, c);
  if (v.actie === 'verdeling') return `<div class="knoppen"><button type="button" data-actie="verdeel" data-v="50">50/50</button><button type="button" data-actie="verdeel" data-v="100">Alles naar jou</button><button type="button" data-actie="verdeel" data-v="0">Alles naar partner</button><button type="button" data-actie="optimaliseer">Optimaliseer IB-huishouden</button></div><div id="optimalisatie" aria-live="polite"></div>`;
  if (!zichtbaar(v, w, g)) return '';
  const id = `f-${pad}${v.id || v.key}`;
  const waarde = v.get ? v.get(w, g) : w[v.key];
  const hint = tekst(v.hint, c);
  const hintHtml = hint ? `<small id="${id}-h" class="hint">${esc(hint)}</small>` : '';
  const desc = hint ? ` aria-describedby="${id}-h"` : '';
  const data = `data-veld="${esc(v.id || v.key)}"${pad ? ` data-pad="${esc(pad)}"` : ''}`;
  const label = esc(tekst(v.label, c));
  switch (v.type) {
    case 'bedrag': case 'bedragLeeg':
      return `<div class="veld"><label for="${id}">${label}</label><div class="bedrag"><span aria-hidden="true">€</span><input id="${id}" name="${id}" ${data} type="text" inputmode="decimal" autocomplete="off" enterkeyhint="next" ${v.negatief ? 'data-neg="1"' : ''} placeholder="${v.type === 'bedragLeeg' ? 'niet opgegeven' : '0'}" value="${esc(waarde === 0 && v.type === 'bedrag' ? '' : toonBedrag(waarde))}"${desc}></div>${hintHtml}</div>`;
    case 'aantal':
      return `<div class="veld"><label for="${id}">${label}</label><input id="${id}" name="${id}" ${data} type="text" inputmode="numeric" autocomplete="off" data-max="${v.max ?? ''}" value="${esc(waarde || '')}" placeholder="0"${desc}>${hintHtml}</div>`;
    case 'tekst':
      return `<div class="veld"><label for="${id}">${label}</label><input id="${id}" name="${id}" ${data} type="text" autocomplete="off" value="${esc(waarde)}"${desc}>${hintHtml}</div>`;
    case 'datum':
      return `<div class="veld"><label for="${id}">${label}</label><input id="${id}" name="${id}" ${data} type="date" value="${esc(waarde)}" min="${c.jaar}-01-01" max="${c.jaar}-12-31"${desc}>${hintHtml}</div>`;
    case 'maand':
      return `<div class="veld"><label for="${id}">${label}</label><select id="${id}" name="${id}" ${data}${desc}>${['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'].map((m, i) => `<option value="${i + 1}" ${waarde === i + 1 ? 'selected' : ''}>${m}</option>`).join('')}</select>${hintHtml}</div>`;
    case 'janee':
      return `<div class="veld breed"><label class="schakel" for="${id}"><span class="schakel-tekst">${label}${hint ? `<small id="${id}-h">${esc(hint)}</small>` : ''}</span><input id="${id}" name="${id}" ${data} type="checkbox" role="switch" ${waarde ? 'checked' : ''}${desc}><span class="schakel-baan" aria-hidden="true"></span></label></div>`;
    case 'verdeling':
      return `<div class="veld"><label for="${id}">${label} <output class="uitvoer" for="${id}">${waarde}% jij · ${100 - waarde}% partner</output></label><input id="${id}" name="${id}" ${data} type="range" min="0" max="100" step="10" value="${waarde}"${desc}>${hintHtml}</div>`;
    case 'keuze':
      if (v.select) return `<div class="veld"><label for="${id}">${label}</label><select id="${id}" name="${id}" ${data}>${v.opties.map(([o, t]) => `<option value="${o}" ${o === waarde ? 'selected' : ''}>${esc(tekst(t, c))}</option>`).join('')}</select></div>`;
      return `<fieldset class="veld breed keuze"${desc}><legend>${label}</legend><div class="segs">${v.opties.map(([o, t]) => `<label class="seg"><input type="radio" name="${id}" ${data} value="${o}" ${o === waarde ? 'checked' : ''}><span>${esc(tekst(t, c))}</span></label>`).join('')}</div>${hintHtml}</fieldset>`;
  }
  return '';
}

function lijstHtml(naam, c) {
  const L = LIJSTEN[naam], items = S.waarden[naam] || [];
  const blok = items.map((item, i) => `<div class="lijst-item"><div class="lijst-kop"><h4 class="kop">${esc(L.titel)} ${i + 1}</h4><button type="button" class="klein" data-actie="verwijder" data-lijst="${naam}" data-i="${i}">Verwijder</button></div><div class="velden">${L.velden.map((v) => veldHtml(v, { ...c, item }, `${naam}.${i}.`)).join('')}</div></div>`).join('');
  return `<div class="lijst breed">${L.tekst ? `<p class="note">${esc(L.tekst)}</p>` : ''}${blok}${items.length < L.max ? `<button type="button" data-actie="toevoegen" data-lijst="${naam}">${esc(L.toevoegen)}</button>` : ''}</div>`;
}

function stapHtml(stap, nr, c) {
  const intro = tekst(stap.intro, c);
  let inhoud;
  if (stap.groepen) {
    inhoud = stap.groepen.map((gr) => {
      const d = E.standaardInvoer(S.jaar), gevuld = gr.velden.some((v) => sleutelsVan(v).some((k) => JSON.stringify(S.waarden[k]) !== JSON.stringify(d[k])) || (v.lijst && (S.waarden[v.lijst] || []).length));
      return `<details class="groep" ${gr.open || gevuld ? 'open' : ''}><summary>${esc(gr.titel)}${gevuld && !gr.open ? ' <span class="pill">ingevuld</span>' : ''}</summary>${gr.intro ? `<p class="note">${esc(gr.intro)}</p>` : ''}<div class="velden">${gr.velden.map((v) => veldHtml(v, c)).join('')}</div></details>`;
    }).join('');
  } else inhoud = `<div class="velden">${stap.velden.map((v) => veldHtml(v, c)).join('')}</div>`;
  return `<section class="stap kaart" id="stap-${stap.id}" aria-labelledby="stap-${stap.id}-t" data-stap="${stap.id}">
    <div class="stap-kop"><span class="nr">${String(nr).padStart(2, '0')}</span><h3 id="stap-${stap.id}-t">${esc(stap.titel)}</h3><button type="button" class="klein" data-actie="uit" data-stap="${stap.id}" aria-label="${esc(stap.titel)} geldt niet voor mij">Geldt niet</button></div>
    ${intro ? `<p class="note">${esc(intro)}</p>` : ''}${inhoud}</section>`;
}

function renderStappen() {
  const c = context(), g = c.gekozen;
  const lijst = STAPPEN.filter((s) => g.has(s.id));
  $('#stappen-lijst').innerHTML = lijst.length ? lijst.map((s, i) => stapHtml(s, i + 1, c)).join('') : `<p class="leeg kaart">Vink hierboven aan wat voor jou geldt. Dan verschijnen hier alleen die vragen.</p>`;
  vormen.clear(); for (const st of lijst) vormen.set(st.id, vorm(st.id));
  $('#stappen-nav').innerHTML = lijst.map((s) => `<a href="#stap-${s.id}">${esc(s.titel)}</a>`).join('');
}
/** Handtekening van wat een stap toont; alleen opnieuw opbouwen als die verandert. */
function vorm(id) {
  const stap = STAPPEN.find((s) => s.id === id), c = context();
  return veldenVan(stap).map((v) => (v.lijst ? `${v.lijst}:${(S.waarden[v.lijst] || []).length}:${JSON.stringify((S.waarden[v.lijst] || []).map((it) => LIJSTEN[v.lijst].velden.map((x) => zichtbaar(x, it, c.gekozen))))}` : zichtbaar(v, S.waarden, c.gekozen) ? 1 : 0)).join('') + '|' + tekst(stap.intro, c);
}
const vormen = new Map();
function renderStap(id, forceer = false) {
  const el = $(`#stap-${id}`); if (!el) return;
  const nu = vorm(id);
  if (!forceer && vormen.get(id) === nu) return;
  vormen.set(id, nu);
  // Na een focuswissel (tik op volgend veld) eerst laten landen, dan opbouwen en focus terugzetten.
  setTimeout(() => {
    const el2 = $(`#stap-${id}`); if (!el2) return;
    const actief = document.activeElement, aid = actief?.id, sel = actief?.selectionStart;
    const nr = [...document.querySelectorAll('.stap')].indexOf(el2) + 1;
    el2.outerHTML = stapHtml(STAPPEN.find((s) => s.id === id), nr, context());
    const t = aid && document.getElementById(aid);
    if (t && t !== actief) { t.focus({ preventScroll: true }); if (sel != null && t.type === 'text') try { t.setSelectionRange(sel, sel); } catch {} }
  }, 0);
}

// ---------- uitkomst ----------
let vorigSaldo = 0;
function telOp(el, van, naar) {
  cancelAnimationFrame(el._anim);
  if (rustig.matches || document.hidden || !telOp.gestart || Math.abs(naar - van) < 1) { el.textContent = B(Math.abs(naar)); return; }
  const t0 = performance.now(), duur = 450;
  const stap = (t) => { const p = Math.min(1, (t - t0) / duur), e = 1 - (1 - p) ** 3; el.textContent = B(Math.abs(van + (naar - van) * e)); if (p < 1) el._anim = requestAnimationFrame(stap); };
  el._anim = requestAnimationFrame(stap);
}
function regel(label, waarde, cls = '') { return `<div class="rij ${cls}"><dt>${esc(label)}</dt><dd>${waarde}</dd></div>`; }
function renderUitkomst() {
  const { r, saldo, leeg } = reken();
  const lab = E.saldoLabel(saldo);
  const soort = leeg ? 'leeg' : lab.refund ? 'terug' : lab.pay ? 'betalen' : 'nihil';
  const titel = leeg ? 'Nog geen bedragen' : lab.label;
  for (const el of document.querySelectorAll('[data-saldo-label]')) el.textContent = titel;
  for (const el of document.querySelectorAll('[data-saldo-soort]')) el.dataset.saldoSoort = soort;
  for (const el of document.querySelectorAll('[data-saldo]')) leeg ? (el.textContent = '—') : telOp(el, vorigSaldo, saldo);
  vorigSaldo = leeg ? 0 : saldo; telOp.gestart = true;
  clearTimeout(renderUitkomst.t); renderUitkomst.t = setTimeout(() => { $('#sr-uitkomst').textContent = leeg ? '' : `${titel}: ${B(Math.abs(saldo))}`; }, 700);

  const kort = [];
  if (!leeg) {
    kort.push(regel('Belasting en premies vóór kortingen', B(r.taxBeforeCredits)));
    if (r.creditsUsed) kort.push(regel('Heffingskortingen', '− ' + B(r.creditsUsed)));
    kort.push(regel('Inkomstenbelasting', B(r.inkomstenbelasting), 'sterk'));
    if (r.zvwBedrag && !r.zvwViaWerkgever) kort.push(regel('Zvw-bijdrage', B(r.zvwBedrag)));
    if (r.withheld) kort.push(regel('Al ingehouden of betaald', '− ' + B(r.withheld)));
    if (r.heeftPartner) { kort.push(regel('Saldo jij', B(r.saldo))); kort.push(regel('Saldo partner', B(r.partnerSaldo))); }
    if (r.toeslagTotaal) kort.push(regel('Toeslagen-indicatie (Dienst Toeslagen)', B(r.toeslagTotaal)));
  }
  $('#uitkomst-kort').innerHTML = kort.join('');
  $('#uitkomst-detail').innerHTML = leeg ? '<p class="note">Vul bedragen in om de opbouw te zien.</p>' : detailHtml(r);
  renderVergelijk(); renderWatAls(); renderVoortgang();
}
function detailHtml(r) {
  const blok = (titel, rijen) => { const f = rijen.filter(Boolean); return f.length ? `<div class="detail-blok"><h4 class="kop">${esc(titel)}</h4><dl>${f.join('')}</dl></div>` : ''; };
  const nz = (l, v, neg) => (v ? regel(l, (neg ? '− ' : '') + B(v)) : '');
  const kortingen = [['Algemene heffingskorting', r.ahk], ['Arbeidskorting', r.arbeidskorting], ['Combinatiekorting (IACK)', r.iack], ['Ouderenkorting', r.ouderenkorting], ['Alleenstaande ouderenkorting', r.alleenstaandeOuderenkorting], ['Jonggehandicaptenkorting', r.jonggehandicaptenkorting], ['Groene heffingskorting', r.groenKorting]];
  return [
    blok('Box 1 — werk en woning', [nz('Arbeidsinkomen', r.arbeidsinkomen), nz('Winst na ondernemersaftrek', r.winstNaOndernemersaftrek), nz('Mkb-winstvrijstelling', r.mkbVrijstelling, true), nz('Belastbare winst', r.belastbareWinst), r.eigenwoningforfait || r.hypotheekAftrek ? regel('Saldo eigen woning', B(r.nettoWoning)) : '', nz('Persoonsgebonden aftrek', r.persoonsgebondenAftrek, true), regel('Belastbaar inkomen box 1', B(r.box1Income)), ...(r.box1Slices || []).filter((s) => s.base).map((s) => regel(`${s.label} · ${pct(s.rate)}`, B(s.tax))), nz('Tariefsaanpassing aftrekposten', r.tariefsaanpassing)]),
    blok('Box 2 — aanmerkelijk belang', [nz('Inkomen box 2', r.box2Income), nz('Belasting box 2', r.box2Tax)]),
    blok('Box 3 — sparen en beleggen', r.box3Rendementsgrondslag || r.box3Werkelijk !== null ? [regel('Rendementsgrondslag', B(r.box3Rendementsgrondslag)), regel('Heffingsvrij vermogen', B(r.box3Heffingsvrij)), regel('Forfaitair rendement', B(r.box3Forfait)), r.box3Werkelijk !== null ? regel('Werkelijk rendement', B(r.box3Werkelijk)) : '', regel('Gebruikt voordeel', B(r.box3Income)), regel('Box 3-belasting', B(r.box3Tax)), r.box3Advies ? `<p class="note">${esc(r.box3Advies)}</p>` : ''] : []),
    blok('Heffingskortingen', kortingen.map(([l, v]) => nz(l, v)).concat(r.unusedCredits ? regel('Niet te gebruiken', B(r.unusedCredits)) : '')),
    blok('Zorgverzekeringswet', r.zvwBedrag ? [regel('Grondslag', B(r.zvwGrondslag)), regel(r.zvwViaWerkgever ? 'Bijdrage (via werkgever)' : 'Bijdrage', B(r.zvwBedrag))] : []),
    blok('Toeslagen-indicatie', r.toeslagTotaal || (r.toeslagRedenen || []).length ? [nz('Zorgtoeslag', r.toeslagZorg), nz('Huurtoeslag', r.toeslagHuur), nz('Kindgebonden budget', r.toeslagKgb), nz('Kinderopvangtoeslag', r.toeslagKot), ...(r.toeslagRedenen || []).map((x) => `<p class="note">${esc(x)}</p>`)] : []),
  ].join('') + (r.effectiveRate ? `<p class="note">Gemiddeld tarief over je inkomen: ${pct(r.effectiveRate)}.</p>` : '');
}

// ---------- vergelijking 2026 en 2027 ----------
function renderVergelijk() {
  const a = reken(2026), b = reken(2027);
  const el = $('#vergelijk-inhoud');
  if (a.leeg && b.leeg) { el.innerHTML = '<p class="note">Vul eerst je bedragen in. Dan zie je hier wat dezelfde situatie in 2026 en 2027 oplevert.</p>'; return; }
  const kol = (jaar, x) => { const l = E.saldoLabel(x.saldo); return `<div class="vk ${l.refund ? 'terug' : l.pay ? 'betalen' : ''}"><span class="vk-jaar">${jaar}</span><span class="vk-label">${esc(l.label)}</span><span class="vk-bedrag">${B(Math.abs(x.saldo))}</span></div>`; };
  const rijen = [['Belastbaar inkomen box 1', 'box1Income'], ['Belasting box 1', 'box1Tax'], ['Heffingskortingen', 'creditsUsed'], ['Box 2', 'box2Tax'], ['Box 3', 'box3Tax'], ['Inkomstenbelasting', 'inkomstenbelasting']];
  const max = Math.max(1, ...rijen.map(([, k]) => Math.max(Math.abs(a.r[k] || 0), Math.abs(b.r[k] || 0))));
  const verschil = b.saldo - a.saldo;
  const zin = Math.abs(verschil) < 1 ? 'In 2027 komt het voor jou op hetzelfde uit.' : verschil < 0 ? `In 2027 ben je ${B(-verschil)} voordeliger uit.` : `In 2027 betaal je ${B(verschil)} meer.`;
  el.innerHTML = `<div class="vk-rij">${kol(2026, a)}${kol(2027, b)}</div>
    <p class="vk-zin ${verschil < -0.5 ? 'goed' : verschil > 0.5 ? 'slecht' : ''}">${zin}</p>
    <dl class="balken">${rijen.filter(([, k]) => a.r[k] || b.r[k]).map(([l, k]) => `<div class="balk-rij"><dt>${esc(l)}</dt><dd><span class="bar b26" style="--w:${(Math.abs(a.r[k]) / max) * 100}%"><span>${B(a.r[k])}</span></span><span class="bar b27" style="--w:${(Math.abs(b.r[k]) / max) * 100}%"><span>${B(b.r[k])}</span></span></dd></div>`).join('')}</dl>
    <p class="note">2027: ${esc(DATA[2027].label)}. Een aantal 2027-bedragen is nog voorlopig (zie Toelichting).</p>`;
}

// ---------- wat als ----------
function bedragVelden() {
  const g = gekozen(), uit = [];
  for (const stap of STAPPEN) if (g.has(stap.id)) for (const v of veldenVan(stap)) if ((v.type === 'bedrag' || v.type === 'bedragLeeg') && zichtbaar(v, S.waarden, g)) uit.push({ stap, v });
  return uit;
}
let scenario = [];
function renderWatAls() {
  const el = $('#watals-inhoud'), velden = bedragVelden();
  if (!velden.length) { el.innerHTML = '<p class="note">Kies eerst wat voor jou geldt en vul bedragen in. Daarna kun je hier elk bedrag veranderen en direct het effect zien.</p>'; return; }
  scenario = scenario.filter((s) => velden.some((x) => x.v.key === s.key));
  if (!scenario.length) scenario.push({ key: (velden.find((x) => S.waarden[x.v.key]) || velden[0]).v.key, waarde: null });
  const opties = (sel) => { let gr = ''; return velden.map(({ stap, v }) => { const kop = gr !== stap.id ? `${gr ? '</optgroup>' : ''}<optgroup label="${esc(stap.titel)}">` : ''; gr = stap.id; return `${kop}<option value="${v.key}" ${v.key === sel ? 'selected' : ''}>${esc(tekst(v.label, context()))}</option>`; }).join('') + '</optgroup>'; };
  const nieuw = structuredClone(S.waarden);
  const rijen = scenario.map((s, i) => {
    const nu = S.waarden[s.key] ?? 0, w = s.waarde ?? nu;
    nieuw[s.key] = w;
    const max = Math.max(10000, Math.ceil((Math.abs(nu) * 2 || 50000) / 1000) * 1000);
    return `<div class="wa-rij" data-i="${i}">
      <div class="veld"><label for="wa-veld-${i}">Wat verander je?</label><select id="wa-veld-${i}" data-wa="veld">${opties(s.key)}</select></div>
      <div class="veld"><label for="wa-w-${i}">Nieuwe waarde <span class="note">(nu ${B(nu)})</span></label><div class="bedrag"><span aria-hidden="true">€</span><input id="wa-w-${i}" data-wa="waarde" type="text" inputmode="decimal" autocomplete="off" value="${esc(toonBedrag(w))}"></div>
      <input type="range" data-wa="schuif" aria-label="Nieuwe waarde schuiven" min="0" max="${max}" step="${max / 100}" value="${Math.min(max, Math.max(0, w))}"></div>
      <div class="knoppen chips">${[['−10%', 0.9], ['+10%', 1.1], ['+25%', 1.25], ['Op 0', 0]].map(([l, f]) => `<button type="button" class="klein" data-wa="factor" data-f="${f}">${l}</button>`).join('')}${scenario.length > 1 ? `<button type="button" class="klein" data-wa="weg">Verwijder</button>` : ''}</div>
    </div>`;
  }).join('');
  const nu = reken(), dan = reken(S.jaar, nieuw), d = dan.saldo - nu.saldo;
  const lab = (x) => E.saldoLabel(x.saldo);
  el.innerHTML = `${rijen}
    ${scenario.length < 3 ? '<button type="button" data-wa="erbij">+ Nog iets veranderen</button>' : ''}
    <div class="wa-uitkomst" aria-live="polite">
      <div><span class="note">Nu</span><strong>${esc(lab(nu).label)} ${B(Math.abs(nu.saldo))}</strong></div>
      <svg class="pijl" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>
      <div><span class="note">Met wijziging</span><strong>${esc(lab(dan).label)} ${B(Math.abs(dan.saldo))}</strong></div>
      <p class="wa-belasting note">Inkomstenbelasting ${dan.r.inkomstenbelasting - nu.r.inkomstenbelasting >= 0 ? '+' : '−'} ${B(Math.abs(dan.r.inkomstenbelasting - nu.r.inkomstenbelasting))}</p>
      <p class="wa-verschil ${d < -0.5 ? 'goed' : d > 0.5 ? 'slecht' : ''}">${Math.abs(d) < 0.5 ? 'Geen verschil' : d < 0 ? `${B(-d)} voordeliger` : `${B(d)} duurder`}</p>
    </div>
    <p class="note">Het verschil is het effect op de uitkomst van je aangifte. Andere bedragen, zoals ingehouden loonheffing, blijven gelijk.</p>
    <div class="knoppen"><button type="button" data-wa="overnemen" ${Math.abs(d) < 0.5 && scenario.every((s) => s.waarde === null) ? 'disabled' : ''}>Neem over in mijn invoer</button><button type="button" class="klein" data-wa="reset">Terug naar mijn invoer</button></div>`;
}

// ---------- voortgang / info ----------
function renderVoortgang() {
  for (const a of document.querySelectorAll('#stappen-nav a')) {
    const stap = STAPPEN.find((s) => `#stap-${s.id}` === a.getAttribute('href'));
    const gevuld = veldenVan(stap).some((v) => sleutelsVan(v).some((k) => { const x = S.waarden[k]; return typeof x === 'number' ? x !== 0 : false; })) || stap.zet;
    a.classList.toggle('klaar', !!gevuld);
  }
}
function renderInfo() {
  const d = DATA[S.jaar];
  const lijst = (a) => a.map((x) => `<li>${esc(x)}</li>`).join('');
  $('#info-jaar').innerHTML = `<h3>${S.jaar}: ${esc(d.label)}</h3>
    ${d.voorlopig.length ? `<p class="kop">Nog voorlopig</p><ul>${lijst(d.voorlopig)}</ul>` : ''}
    <p class="kop">Bronnen</p><ul class="bronnen">${d.bronnen.map((b) => `<li><a href="${esc(b.url)}" rel="noopener" target="_blank">${esc(b.titel)}</a></li>`).join('')}${S.jaar === 2027 ? '<li><a href="/aangifte/brief-jetten-heinen.pdf" target="_blank" rel="noopener">Eerder kabinetsvoorstel: brief Jetten, Heinen en Eerenberg (pdf)</a></li>' : ''}</ul>
    ${d.toelichting ? `<details class="groep"><summary>Volledige toelichting 2027</summary><p class="note">${esc(d.toelichting)}</p><p class="note">${esc(d.bronnenTekst)}</p></details>` : ''}
    <p class="note">Stand: ${new Date(d.stand).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>`;
  const t = $('#tarieven-2027');
  t.hidden = S.jaar !== 2027;
  if (S.jaar === 2027) {
    const basis = E.tarieven2027Standaard(), w = S.tarieven2027 || basis, eigen = !!tarieven2027();
    t.innerHTML = `<summary>Tarieven 2027 zelf aanpassen (gevorderd)${eigen ? ' <span class="pill pill-warn">eigen keuze</span>' : ''}</summary>
      <p class="note">Standaard rekent de app met de door de Tweede Kamer aangenomen cijfers. Pas hier aan als je een ander scenario wilt bekijken.</p>
      ${TARIEVEN_2027.map((gr) => `<h4 class="kop">${esc(gr.titel)}</h4><div class="velden">${gr.velden.map(([k, l, s]) => `<div class="veld"><label for="t27-${k}">${esc(l)}${E.tarief2027Gewijzigd(k, w[k], basis) ? ' <span class="pill pill-warn">gewijzigd</span>' : ''}</label><div class="bedrag"><span aria-hidden="true">${s === 'rate' ? '%' : '€'}</span><input id="t27-${k}" data-t27="${k}" data-soort="${s}" type="text" inputmode="decimal" autocomplete="off" value="${esc(s === 'rate' ? getal.format(+(w[k] * 100).toFixed(4)) : getal.format(w[k]))}"></div></div>`).join('')}</div>`).join('')}
      <button type="button" data-actie="t27-reset" ${eigen ? '' : 'disabled'}>Terug naar aangenomen cijfers</button>`;
  }
}

function alles() { renderJaar(); renderInventaris(); renderStappen(); renderInfo(); renderUitkomst(); }

// ---------- gebeurtenissen ----------
function zet(patch) { Object.assign(S.waarden, patch); bewaar(); }
function veldDef(naam, pad) {
  if (pad) { const [lijst] = pad.split('.'); return LIJSTEN[lijst].velden.find((v) => v.key === naam); }
  for (const s of STAPPEN) for (const v of veldenVan(s)) if ((v.id || v.key) === naam) return { v, stap: s };
  return null;
}
let rekenTimer;
function herreken() { cancelAnimationFrame(rekenTimer); rekenTimer = requestAnimationFrame(renderUitkomst); }

function opInvoer(e) {
  const t = e.target;
  if (t.name === 'jaar') { S.jaar = +t.value; bewaar(); renderJaar(); renderStappen(); renderInfo(); renderUitkomst(); return; }
  if (t.name === 'stap') {
    const g = gekozen(); t.checked ? g.add(t.value) : g.delete(t.value);
    S.gekozen = STAPPEN.map((s) => s.id).filter((id) => g.has(id));
    t.closest('.inv').classList.toggle('aan', t.checked);
    $('#inventaris-telling').textContent = g.size ? `${g.size} gekozen` : 'Nog niets gekozen';
    bewaar(); renderStappen(); renderUitkomst(); return;
  }
  if (t.dataset.t27) {
    const n = leesBedrag(t.value); if (n === null) return;
    S.tarieven2027 = { ...(S.tarieven2027 || E.tarieven2027Standaard()), [t.dataset.t27]: t.dataset.soort === 'rate' ? n / 100 : n };
    bewaar(); herreken(); return;
  }
  if (t.dataset.wa) return opWatAls(e);
  const naam = t.dataset.veld; if (!naam) return;
  const pad = t.dataset.pad;
  const def = veldDef(naam, pad); const v = pad ? def : def.v;
  let waarde;
  if (v.type === 'janee') waarde = t.checked;
  else if (v.type === 'bedrag') { const n = leesBedrag(t.value); waarde = n === null ? 0 : v.negatief || t.dataset.neg ? n : Math.max(0, n); }
  else if (v.type === 'bedragLeeg') waarde = leesBedrag(t.value);
  else if (v.type === 'aantal') { const n = Math.max(0, Math.floor(leesBedrag(t.value) || 0)); waarde = v.max ? Math.min(v.max, n) : n; }
  else if (v.type === 'maand' || v.type === 'verdeling') waarde = +t.value;
  else waarde = t.value;
  if (v.type === 'verdeling') { const o = t.closest('.veld').querySelector('output'); if (o) o.textContent = `${waarde}% jij · ${100 - waarde}% partner`; }
  if (pad) {
    const [lijst, i] = pad.split('.');
    S.waarden[lijst] = S.waarden[lijst].map((x, j) => (j === +i ? { ...x, [v.key]: waarde } : x)); bewaar();
  } else {
    const g = gekozen();
    zet(v.set ? v.set(waarde, S.waarden, g) : { [v.key]: waarde });
  }
  // Velden die andere velden tonen/verbergen: alleen stappen waarvan de vorm verandert opnieuw opbouwen.
  for (const id of S.gekozen) renderStap(id);
  herreken();
}

function opKlik(e) {
  const b = e.target.closest('button'); if (!b) return;
  const a = b.dataset.actie;
  if (b.dataset.wa) return opWatAls(e);
  if (a === 'uit') { const cb = document.querySelector(`input[name="stap"][value="${b.dataset.stap}"]`); cb.checked = false; cb.dispatchEvent(new Event('change', { bubbles: true })); return; }
  if (a === 'toevoegen') { const n = b.dataset.lijst; S.waarden[n] = [...(S.waarden[n] || []), n === 'buitenlandRegels' ? E.nieuweBuitenlandRegel() : E.nieuweVerhuurdeWoning()]; bewaar(); renderStap(n === 'buitenlandRegels' ? 'buitenland' : 'vermogen', true); herreken(); return; }
  if (a === 'verwijder') { const n = b.dataset.lijst; S.waarden[n] = S.waarden[n].filter((_, i) => i !== +b.dataset.i); bewaar(); renderStap(n === 'buitenlandRegels' ? 'buitenland' : 'vermogen', true); herreken(); return; }
  if (a === 'verdeel') { const v = +b.dataset.v, g = gekozen(); zet(migratieZonderHeelJaar(S.waarden, g) ? { shareWoning: v, shareBox2: v, sharePga: v } : { shareWoning: v, shareBox2: v, shareBox3: v, sharePga: v }); renderStap('partner', true); herreken(); return; }
  if (a === 'optimaliseer') {
    const out = $('#optimalisatie'); out.innerHTML = '<p class="note">Bezig met rekenen…</p>';
    setTimeout(() => {
      const o = E.optimaliseerVerdeling(invoer());
      out.innerHTML = `<div class="kaart-in"><p>Gekozen: woning ${o.woning}% · box 2 ${o.box2}% · box 3 ${o.box3}% · PGA ${o.pga}%</p><p class="note">Voordeel t.o.v. 50/50: ${eurC.format(o.voordeel)}</p><button type="button" data-actie="pas-toe" data-o='${JSON.stringify(o)}'>Pas toe</button></div>`;
    }, 30); return;
  }
  if (a === 'pas-toe') { const o = JSON.parse(b.dataset.o); zet({ shareWoning: o.woning, shareBox2: o.box2, shareBox3: o.box3, sharePga: o.pga }); renderStap('partner', true); herreken(); return; }
  if (a === 't27-reset') { S.tarieven2027 = null; bewaar(); renderInfo(); herreken(); return; }
  if (a === 'wissen') { $('#wis-bevestiging').showModal(); return; }
  if (a === 'rekencheck') {
    b.disabled = true;
    import('../tests/cases.mjs').then(({ controleer }) => { const r = controleer(); const ok = r.filter((x) => x.ok).length; $('#rekencheck-uit').innerHTML = `<p><strong>${ok}/${r.length} rekencontroles kloppen.</strong></p><ul class="note">${r.map((x) => `<li>${x.ok ? '✓' : '✗'} ${esc(x.id)}. ${esc(x.label)}</li>`).join('')}</ul>`; b.disabled = false; });
    return;
  }
  if (a === 'naar-stappen') { const eerste = $('.stap'); (eerste || $('#stappen')).scrollIntoView({ behavior: rustig.matches ? 'auto' : 'smooth' }); eerste?.querySelector('input,select')?.focus({ preventScroll: true }); }
}

function opWatAls(e) {
  const t = e.target, rij = t.closest('.wa-rij'), i = rij ? +rij.dataset.i : -1, s = scenario[i], soort = t.dataset.wa;
  if (soort === 'veld') { s.key = t.value; s.waarde = null; }
  else if (soort === 'waarde') { if (e.type !== 'change') { const n = leesBedrag(t.value); s.waarde = n; const sch = rij.querySelector('[data-wa=schuif]'); if (n !== null) sch.value = n; return toonWatAlsUitkomst(); } s.waarde = leesBedrag(t.value); }
  else if (soort === 'schuif') { s.waarde = +t.value; rij.querySelector('[data-wa=waarde]').value = toonBedrag(s.waarde); return toonWatAlsUitkomst(); }
  else if (soort === 'factor') { const nu = S.waarden[s.key] ?? 0; s.waarde = Math.round(nu * +t.dataset.f); }
  else if (soort === 'weg') scenario.splice(i, 1);
  else if (soort === 'erbij') { const vrij = bedragVelden().find((x) => !scenario.some((y) => y.key === x.v.key)); if (vrij) scenario.push({ key: vrij.v.key, waarde: null }); }
  else if (soort === 'reset') scenario = scenario.map((x) => ({ ...x, waarde: null }));
  else if (soort === 'overnemen') { for (const x of scenario) if (x.waarde !== null) S.waarden[x.key] = x.waarde; scenario = scenario.map((x) => ({ ...x, waarde: null })); bewaar(); renderStappen(); renderUitkomst(); return; }
  renderWatAls();
}
// Tijdens schuiven alleen de uitkomst bijwerken (geen focusverlies).
function toonWatAlsUitkomst() {
  const actief = document.activeElement, id = actief?.id, sel = actief?.selectionStart;
  renderWatAls();
  const el = id && document.getElementById(id);
  if (el) { el.focus({ preventScroll: true }); if (sel != null && el.setSelectionRange && el.type === 'text') try { el.setSelectionRange(sel, sel); } catch {} }
}

function opVerlaat(e) {
  const t = e.target;
  if (t.matches('input[inputmode=decimal]') && !t.dataset.wa && !t.dataset.t27) { const n = leesBedrag(t.value); t.value = n === null ? '' : toonBedrag(n); }
}

// ---------- wissen ----------
function wisGegevens() {
  clearTimeout(bewaarTimer);
  S = leeg();
  scenario = [];
  wisOpslag();
  alles();
  const meld = $('#melding');
  meld.hidden = false;
  meld.textContent = 'Alles gewist';
  meld.tabIndex = -1;
  const naarBoven = () => {
    meld.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: rustig.matches ? 'auto' : 'smooth' });
  };
  naarBoven();
  // De browser zet na sluiten van de dialog de focus terug op ‘Alles wissen’ (onderaan);
  // daarna nog eens naar de melding en naar boven, anders blijft de pagina onderaan hangen.
  requestAnimationFrame(() => requestAnimationFrame(naarBoven));
}
function koppelWisDialog() {
  const d = $('#wis-bevestiging');
  d.addEventListener('close', () => {
    const v = d.returnValue;
    d.returnValue = '';
    if (v === 'wis') wisGegevens();
  });
}

// ---------- start ----------
async function start() {
  const jaren = [2025, 2026, 2027, 2028];
  const lijst = await Promise.all(jaren.map((j) => fetch(`/aangifte/data/${j}.json`).then((r) => r.json())));
  jaren.forEach((j, i) => (DATA[j] = lijst[i]));
  E.laadTarieven(DATA);
  S = laad();
  if (!JAREN.includes(S.jaar)) S.jaar = STANDAARD_JAAR;
  alles();
  if (S.gemigreerd) { $('#melding').hidden = false; $('#melding').textContent = 'Je eerder ingevulde gegevens zijn overgenomen uit de vorige versie van de app.'; delete S.gemigreerd; bewaar(); }
  const app = $('#app');
  koppelWisDialog();
  app.addEventListener('input', opInvoer);
  app.addEventListener('change', opInvoer);
  app.addEventListener('click', opKlik);
  app.addEventListener('focusout', opVerlaat);
  document.body.classList.add('klaar');
}
start().catch((err) => { $('#melding').hidden = false; $('#melding').textContent = 'De rekenhulp kon niet laden. Probeer de pagina te verversen.'; console.warn(err); });
