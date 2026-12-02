// Rekenkern Auto importeren 2.0. Puur: geen DOM, geen netwerk. Alle tarieven komen uit /autoimporteren/data/*.json.
// Bewuste verschillen met 1.0 staan in tests/regressie.test.mjs (VERSCHILLEN) en in de PR-beschrijving.

export const BRANDSTOFFEN = { benzine: 'Benzine', diesel: 'Diesel', electric: 'Elektrisch', hybrid: 'Hybride (geen plug-in)', phev: 'Plug-in hybride', lpg: 'LPG', hydrogen: 'Waterstof' };
export const VERKOPERS = { private: 'Particulier', 'dealer-vat': 'Dealer (met btw)', 'dealer-margin': 'Dealer (margeregeling)' };

export const STANDAARD = {
  buyer: 'private', vatDeductPct: 100, country: 'DE',
  make: '', model: '', firstReg: '', importDate: '', co2: null, fuel: 'benzine', odometer: null, price: 0,
  seller: 'private', dePriceVat: 'incl',
  fromCity: '', toCity: 'rotterdam', customKm: null, transportMode: 'open', includeTransportVat: true, tollEuro: 0, customTransportCost: null,
  includeExportPlates: true, exportPlateDays: 30, exportPlateCost: 0,
  includeApk: false, includePlates: true, plateStyle: 'standaard', includeBikeCarrierPlate: false,
  includeEendagskenteken: true, eendagsPlateMode: 'koop', includeEendagsInsurance: true,
  includeBpmService: false, includeControlekeuring: false,
  bpmMethod: 'forfaitair', marketValue: 0, originalNetCatalog: 0, taxatieBpm: 0, knownBrutoBpm: null, nlComparePrice: 0,
};

const nul = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const isGetal = (v) => typeof v === 'number' && Number.isFinite(v);
const euro0 = (n) => '€ ' + Math.round(n).toLocaleString('nl-NL');
const isEmissieloos = (f) => f === 'electric' || f === 'hydrogen';

function datum(s) {
  if (!s) return null;
  const d = new Date(`${s}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}
function iso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function plusMaanden(s, n) {
  const d = datum(s);
  if (!d) return s;
  const dag = d.getDate();
  d.setMonth(d.getMonth() + n);
  if (d.getDate() < dag) d.setDate(0);
  return iso(d);
}
/** Hele maanden tussen twee datums; een begonnen maand telt als hele maand (zoals de BPM-afschrijving). */
export function maanden(van, tot) {
  const a = datum(van), b = datum(tot);
  if (!a || !b || b <= a) return 0;
  let m = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth());
  if (b.getDate() < a.getDate()) m--;
  if (b.getDate() !== a.getDate()) m += 1;
  return Math.max(0, m);
}
export function leeftijdTekst(m) {
  const j = Math.floor(m / 12), r = m % 12;
  if (m === 0) return 'nieuw';
  if (j === 0) return `${m} ${m === 1 ? 'maand' : 'maanden'}`;
  return r === 0 ? `${j} jaar` : `${j} jaar en ${r} ${r === 1 ? 'maand' : 'maanden'}`;
}
export function afstandHemelsbreed(a, b) {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/* ---------- jaardata ---------- */
export function jaarVoor(importDate, data) {
  const jaar = Number(String(importDate || '').slice(0, 4)) || 2026;
  if (jaar >= 2027) return { jaar, cijfers: data.jaren[2026], status: data.jaren[2027] };
  return { jaar, cijfers: data.jaren[2026], status: data.jaren[2026] };
}

/* ---------- BPM ---------- */
function schijvenVoor(tabel, brandstof) {
  const s = brandstof === 'phev' && tabel.phevSchijven ? tabel.phevSchijven : tabel.schijven;
  return s.map((x) => ({ ...x, tot: x.to == null ? Infinity : x.to, van: x.from }));
}
function tabelNoot(brandstof, tabel) {
  if (brandstof === 'phev' && tabel.phevSchijven) return 'Eigen PHEV-tabel van dit tarief. Gebruik de CO₂ van het CvO (COC), niet het elektrische verbruik.';
  if (brandstof === 'phev') return 'Sinds 1 januari 2025 heeft een plug-in hybride geen eigen BPM-tabel: gewone CO₂-tabel.';
  if (brandstof === 'lpg') return 'LPG heeft geen aparte BPM-toeslag: zelfde CO₂-tabel als benzine.';
  if (brandstof === 'hybrid') return 'Hybride zonder stekker: gewone personenautotabel.';
  return null;
}
/** Bruto-BPM voor één tarieftabel. */
export function brutoBpm(co2, brandstof, tabel) {
  const g = Math.max(0, Math.round(nul(co2)));
  const s = schijvenVoor(tabel, brandstof);
  const basis = { jaar: Number(tabel.van.slice(0, 4)), periode: tabel.label, tabel, dieselBedrag: 0, dieselGram: 0, handmatig: false };
  if (isEmissieloos(brandstof) && tabel.evVrijgesteld)
    return { ...basis, co2: 0, starttarief: 0, schijven: [], co2Bedrag: 0, totaal: 0, vrijgesteld: true, noot: `Volledig elektrische auto’s en waterstofauto’s waren vrijgesteld van BPM (${tabel.label}).` };
  if (isEmissieloos(brandstof)) {
    const st = s[0]?.base ?? 0;
    return { ...basis, co2: 0, starttarief: st, schijven: [], co2Bedrag: st, totaal: st, vrijgesteld: false, noot: `Uitstootvrij: alleen het vaste bedrag van ${tabel.label} (€ ${st.toLocaleString('nl-NL')}).` };
  }
  const schijf = s.find((x) => g >= x.van && g < x.tot) ?? s[s.length - 1];
  const co2Bedrag = schijf.base + Math.max(0, g - schijf.van) * schijf.perGram;
  const regels = [{ label: 'Starttarief', bedrag: s[0].base }];
  for (const x of s) {
    if (g <= x.van) break;
    const n = Math.min(g, x.tot === Infinity ? g : x.tot) - x.van;
    if (n <= 0) continue;
    const bereik = x.tot === Infinity ? `>${x.van}` : `${x.van === 0 ? 1 : x.van + 1}–${x.tot}`;
    regels.push({ label: `${bereik} g/km: ${n} × € ${x.perGram.toLocaleString('nl-NL')}`, bedrag: n * x.perGram });
  }
  let dieselGram = 0, dieselBedrag = 0;
  if (brandstof === 'diesel' && g > tabel.dieselDrempel) { dieselGram = g - tabel.dieselDrempel; dieselBedrag = dieselGram * tabel.dieselPerGram; }
  return { ...basis, co2: g, starttarief: s[0].base, schijven: regels, co2Bedrag, dieselGram, dieselBedrag, totaal: co2Bedrag + dieselBedrag, vrijgesteld: false, noot: tabelNoot(brandstof, tabel) };
}
/** Tabellen die meetellen: vanaf 2 maanden vóór de eerste toelating t/m de RDW-keuring (alleen NEDC vóór 1-7-2020, alleen WLTP daarna). */
export function tariefVenster(eersteToelating, importDatum, bpm, huidigId) {
  const start = eersteToelating || importDatum, eind = importDatum || start;
  if (!start) return { tabellen: bpm.tabellen.filter((t) => t.id === huidigId), waarschuwing: null };
  if (start < bpm.vroegsteTabel) return { tabellen: [], waarschuwing: 'Datum eerste toelating vóór 2015. Vul de historische bruto-BPM in. Zonder dat bedrag rekent de rekenhulp niet met een verzonnen recenter tarief.' };
  const vanaf = plusMaanden(start, -2), wltp = start >= bpm.wltpVanaf;
  const t = bpm.tabellen.filter((x) => (wltp ? x.wltp : !x.wltp) && x.tot >= vanaf && x.van <= eind);
  return t.length ? { tabellen: t, waarschuwing: null } : { tabellen: [], waarschuwing: 'Geen BPM-tarief gevonden voor deze datum.' };
}
export function afschrijving(m, forfait) {
  const r = forfait.tabel.find((x) => m >= x.van && (x.tot == null || m < x.tot)) ?? forfait.tabel[forfait.tabel.length - 1];
  return Math.min(100, r.basis + Math.max(0, m - r.van) * r.perMaand);
}

export function berekenBpm(e, data) {
  const bpm = data.bpm, jd = jaarVoor(e.importDate, data);
  const huidig = bpm.tabellen.find((t) => t.id === jd.cijfers.bpmTabel) ?? bpm.tabellen[bpm.tabellen.length - 1];
  const m = maanden(e.firstReg, e.importDate);
  const meldingen = [];
  const onbekend = (reden, tekst) => ({ bekend: false, reden, tekst, maanden: m, leeftijd: leeftijdTekst(m), rest: null, waarschuwingen: meldingen });
  const toelatingJaar = Number(String(e.firstReg || e.importDate || '').slice(0, 4));
  if (toelatingJaar >= 2027 && !(nul(e.knownBrutoBpm) > 0))
    return onbekend('2027', 'BPM-tarieven 2027 nog niet gepubliceerd. Een auto die in 2027 voor het eerst op kenteken komt, kan nog niet worden berekend.');
  if (!isEmissieloos(e.fuel) && !(nul(e.co2) > 0) && !(nul(e.knownBrutoBpm) > 0) && !(e.bpmMethod === 'taxatie' && nul(e.taxatieBpm) > 0))
    return onbekend('co2', 'CO₂-uitstoot ontbreekt. Zonder CO₂-waarde (van het CvO/COC of het kentekenbewijs, veld V.7) kan de BPM niet worden berekend.');

  const { tabellen, waarschuwing } = tariefVenster(e.firstReg, e.importDate, bpm, huidig.id);
  if (waarschuwing) meldingen.push(waarschuwing);
  const kandidaten = (tabellen.length ? tabellen : [huidig]).map((t) => brutoBpm(e.co2, e.fuel, t));
  let gekozen = kandidaten.reduce((a, b) => (b.totaal < a.totaal ? b : a), kandidaten[0]);
  let historisch = gekozen.tabel.id !== huidig.id;
  const handmatig = nul(e.knownBrutoBpm) > 0;
  if (e.firstReg && e.firstReg >= bpm.vroegsteTabel && e.firstReg < bpm.wltpVanaf)
    meldingen.push('Eerste toelating vóór 1 juli 2020: alleen NEDC-tarieven. Gebruik de NEDC-CO₂-waarde; het WLTP-tarief van 2026 mag niet op die waarde.');
  else if (historisch && !handmatig)
    meldingen.push('Laagste bruto-BPM uit de periode vanaf 2 maanden vóór de eerste toelating tot de RDW-keuring.');
  if (handmatig) {
    gekozen = { ...gekozen, totaal: e.knownBrutoBpm, periode: 'handmatig', handmatig: true, schijven: [{ label: 'Historische bruto-BPM (zelf ingevuld)', bedrag: e.knownBrutoBpm }], co2Bedrag: e.knownBrutoBpm, dieselBedrag: 0, starttarief: e.knownBrutoBpm, noot: 'Historische bruto-BPM, zelf ingevuld. Dit bedrag telt, niet de tabel.' };
    historisch = true;
  } else if (!tabellen.length) {
    gekozen = { ...brutoBpm(e.co2, e.fuel, huidig), totaal: 0, schijven: [], co2Bedrag: 0, dieselBedrag: 0, starttarief: 0, noot: 'Geen bruto-BPM berekend. Vul de historische bruto-BPM in.' };
    historisch = false;
    meldingen.push('Rest-BPM staat op € 0 tot je de historische bruto-BPM invult.');
  }
  const pct = gekozen.totaal === 0 ? 0 : afschrijving(m, bpm.forfait);
  const forfaitRest = Math.max(0, gekozen.totaal * (1 - pct / 100));
  let koersRatio = null, koersRest = null;
  if (nul(e.marketValue) > 0 && nul(e.originalNetCatalog) > 0) { koersRatio = e.marketValue / e.originalNetCatalog; koersRest = Math.max(0, gekozen.totaal * koersRatio); }
  const taxRest = nul(e.taxatieBpm) > 0 ? e.taxatieBpm : null;
  let rest = forfaitRest, methode = 'forfaitair';
  let methodeNoot = 'Forfaitaire afschrijvingstabel van de Belastingdienst. Online aangifte (DigiD) kan alleen hiermee; koerslijst en taxatierapport gaan op papier.';
  if (m >= bpm.forfait.volledigNaMaanden && gekozen.totaal > 0) methodeNoot += ' Vanaf 17 jaar en 10 maanden na de eerste toelating is de forfaitaire afschrijving 100%: geen BPM.';
  if (e.bpmMethod === 'koerslijst' && koersRest != null) {
    rest = koersRest; methode = 'koerslijst';
    methodeNoot = 'Koerslijst: rest-BPM = bruto-BPM × (Nederlandse handelsinkoopwaarde ÷ historische nieuwprijs incl. btw en BPM), uit één recente Nederlandse koerslijst. Peildatum is de RDW-keuring. Aangifte op papier.';
  } else if (e.bpmMethod === 'taxatie' && taxRest != null) {
    rest = taxRest; methode = 'taxatie';
    methodeNoot = 'Taxatierapport: alleen bij meer dan normale gebruiksschade of als de auto niet in een koerslijst staat. Erkende taxateur, opname max. 1 maand vóór de RDW-keuring. Aangifte op papier.';
  }
  return { bekend: true, maanden: m, leeftijd: leeftijdTekst(m), afschrijvingPct: pct, gekozen, historisch, handmatig, forfaitRest, koersRest, koersRatio, taxRest, rest, methode, methodeNoot, afschrijvingBedrag: gekozen.totaal - forfaitRest, kandidaten, waarschuwingen: meldingen };
}

/* ---------- btw ---------- */
export function nieuwVoorBtw(e, regels) {
  const m = maanden(e.firstReg, e.importDate);
  const jong = !e.firstReg || m <= regels.maxMaanden;
  const weinigKm = isGetal(e.odometer) && e.odometer <= regels.maxKm;
  const redenen = [];
  if (jong) redenen.push(e.firstReg ? `${m} ${m === 1 ? 'maand' : 'maanden'} in gebruik` : 'nog niet op kenteken');
  if (weinigKm) redenen.push(`${e.odometer.toLocaleString('nl-NL')} km`);
  return { nieuw: jong || weinigKm, maanden: m, redenen, kmOnbekend: !isGetal(e.odometer) };
}

export function berekenBtw(e, data, land) {
  const jd = jaarVoor(e.importDate, data), r = jd.cijfers.btw, nl = r.nl / 100, lb = (land?.btw ?? 0) / 100;
  const prijs = nul(e.price), zakelijk = e.buyer === 'business', aftrekPct = Math.min(100, Math.max(0, isGetal(e.vatDeductPct) ? e.vatDeductPct : 100));
  const nv = nieuwVoorBtw(e, r.nieuwVervoermiddel);
  const netto = e.dePriceVat === 'excl' ? prijs : prijs / (1 + lb);
  const res = { nieuw: nv.nieuw, nieuwInfo: nv, zakelijk, aftrekPct, landBtwPct: land?.btw ?? null, aankoop: prijs, aankoopLabel: land ? `Koopprijs (${land.naam})` : 'Koopprijs', landBtw: 0, nlBtw: 0, verlegd: false, aftrekbaar: 0, route: '', uitleg: '', tips: [] };
  const nieuwTekst = `Niet langer dan 6 maanden in gebruik of niet meer dan 6.000 km (${nv.redenen.join(' en ')}).`;

  if (!zakelijk) {
    if (!nv.nieuw) {
      res.route = 'particulier-gebruikt';
      if (e.seller === 'dealer-vat' && e.dePriceVat === 'excl') res.landBtw = Math.round(prijs * lb * 100) / 100;
      res.uitleg = land
        ? `Gebruikte auto: je betaalt geen Nederlandse btw. Bij een dealer betaal je de ${land.code === 'DE' ? 'Duitse' : 'buitenlandse'} btw (${land.btw}%) of koop je onder de margeregeling; die btw krijg je als particulier niet terug.`
        : 'Gebruikte auto: je betaalt geen Nederlandse btw. Kies het land van aankoop om de buitenlandse btw te bepalen.';
      if (e.seller !== 'private') res.tips.push('Heb je een btw-nummer en koop je zakelijk? Kies dan bovenaan ‘Ondernemer met btw-nummer’: bij een btw-auto factureert de dealer 0% en geef je de btw in Nederland aan.');
      if (nv.kmOnbekend) res.tips.push('Vul de kilometerstand in: onder de 6.000 km geldt de auto als nieuw voor de btw.');
      return res;
    }
    res.route = 'particulier-nieuw';
    res.uitleg = `${nieuwTekst} Je betaalt 21% Nederlandse btw, ook als particulier, met het formulier ‘Aangifte omzetbelasting intracommunautaire levering en verwerving van nieuwe en bijna nieuwe vervoermiddelen’.`;
    if (e.seller === 'dealer-vat') {
      res.aankoop = netto; res.aankoopLabel = `Koopprijs zonder ${land?.code === 'DE' ? 'Duitse' : 'buitenlandse'} btw (factuur 0%)`;
      res.nlBtw = netto * nl;
      res.tips.push('Meld de dealer vóór de koop dat de auto naar Nederland gaat. Dan factureert hij 0% btw en betaal je de 21% in Nederland.');
    } else if (e.seller === 'dealer-margin') {
      res.nlBtw = prijs * nl;
      res.tips.push('Een ‘nieuwe’ auto via de margeregeling is ongunstig: in Nederland betaal je 21% over de volle prijs. Vraag om een factuur met btw (0%-levering).');
    } else {
      res.nlBtw = prijs * nl;
      res.tips.push('Particuliere verkoper: eventueel betaalde buitenlandse btw krijg je niet terug. Toch 21% Nederlandse btw over de koopprijs.');
    }
    return res;
  }

  // Ondernemer met btw-nummer
  const aftrek = (b) => (b * aftrekPct) / 100;
  if (e.seller === 'dealer-vat' || (nv.nieuw && e.seller !== 'private')) {
    res.route = e.seller === 'dealer-vat' ? 'zakelijk-icv' : 'zakelijk-icv-marge-nieuw';
    res.aankoop = e.seller === 'dealer-vat' ? netto : prijs;
    if (e.seller === 'dealer-vat') res.aankoopLabel = 'Koopprijs zonder btw (factuur 0%, met jouw btw-id)';
    res.nlBtw = res.aankoop * nl; res.verlegd = true; res.aftrekbaar = aftrek(res.nlBtw);
    res.uitleg = 'Intracommunautaire verwerving: de verkoper factureert 0% op jouw geldige btw-identificatienummer. Jij geeft 21% Nederlandse btw aan in rubriek 4b en trekt die in dezelfde aangifte af in rubriek 5b, voor zover je de auto gebruikt voor belaste omzet.' + (nv.nieuw ? ` ${nieuwTekst}` : '');
    res.tips.push('Controleer dat naam, adres en btw-id op de factuur exact kloppen met je KVK-gegevens; anders kan de verkoper geen 0% toepassen.');
    if (aftrekPct < 100) res.tips.push(`Je rekent met ${aftrekPct}% aftrek. Het niet-aftrekbare deel is een kostenpost.`);
    return res;
  }
  if (e.seller === 'dealer-margin') {
    res.route = 'zakelijk-marge';
    res.uitleg = 'Margeauto: op de factuur staat geen btw. Er is geen intracommunautaire verwerving, dus ook geen Nederlandse btw en geen aftrek. De btw over de marge zit verborgen in de prijs.';
    res.tips.push('Wil je de btw kunnen aftrekken? Vraag de dealer om een factuur met btw. Dan wordt het een intracommunautaire verwerving: factuur 0%, jij geeft de btw aan en trekt die af.');
    return res;
  }
  // particuliere verkoper
  if (nv.nieuw) {
    res.route = 'zakelijk-particulier-nieuw'; res.nlBtw = prijs * nl; res.verlegd = true; res.aftrekbaar = aftrek(res.nlBtw);
    res.uitleg = `${nieuwTekst} Ook van een particulier koop je een nieuw vervoermiddel met Nederlandse btw. Als ondernemer neem je die btw mee in je gewone btw-aangifte (en trek je hem af voor zover je de auto zakelijk gebruikt voor belaste omzet).`;
    res.tips.push('Vraag de verkoper om een factuur; die moet je bewaren.');
    return res;
  }
  res.route = 'zakelijk-particulier-gebruikt';
  res.uitleg = 'Gebruikte auto van een particulier: geen btw op de koop, dus ook niets aan te geven of af te trekken.';
  return res;
}

/* ---------- transport ---------- */
export function route(e, land, data) {
  if (isGetal(e.customKm) && e.customKm > 0) return { km: e.customKm, geschat: false, bekend: true };
  if (!land) return { km: 0, geschat: true, bekend: false };
  const van = land.steden.find((s) => s.id === e.fromCity) ?? land.steden.find((s) => s.id === land.standaardStad) ?? land.steden[0];
  const naar = data.landen.nl.find((s) => s.id === e.toCity) ?? data.landen.nl.find((s) => s.id === data.landen.standaardNl);
  if (land.overzee) return { km: 0, geschat: true, bekend: false, van, naar };
  const ind = jaarVoor(e.importDate, data).cijfers.indicaties;
  if (!van || !naar) return { km: ind.routeOnbekendKm, geschat: true, bekend: true };
  return { km: Math.round(afstandHemelsbreed(van, naar) * ind.routeFactor), geschat: true, bekend: true, van, naar };
}

export function berekenTransport(e, km, land, data, geschat, bekend) {
  const ind = jaarVoor(e.importDate, data).cijfers.indicaties, Y = ind.label;
  const routeTekst = geschat ? ', geschatte wegroute' : '';
  const tol = nul(e.tollEuro) > 0 ? e.tollEuro : 0;
  const eigen = isGetal(e.customTransportCost) && e.customTransportCost > 0;
  if (e.transportMode === 'self') {
    const regels = [];
    if (!bekend && !(isGetal(e.customKm) && e.customKm > 0)) {
      // overzee zonder eigen afstand: geen brandstofschatting
    } else regels.push({ label: `Brandstof (~€ ${ind.brandstofPerKm.toLocaleString('nl-NL')} per km, ${Math.round(km)} km${routeTekst})`, bedrag: km * ind.brandstofPerKm, soort: 'indicatie', hint: Y });
    if (land?.code === 'DE') {
      const lang = e.exportPlateDays !== 5, d = ind.duitsland;
      regels.push({ label: 'WA-verzekering bij exportkenteken', bedrag: lang ? d.verzekeringLang : d.verzekeringKort, soort: 'indicatie', hint: Y });
      if (e.includeExportPlates)
        regels.push(lang
          ? { label: 'Ausfuhrkennzeichen (geldig zolang de verzekering loopt, max. 1 jaar)', bedrag: d.ausfuhr, soort: 'indicatie', hint: Y }
          : { label: 'Kurzzeitkennzeichen (5 dagen, gele rand)', bedrag: d.kurzzeit, soort: 'indicatie', hint: `Alleen voor ritten binnen Duitsland. ${Y}` });
    } else if (e.includeExportPlates && nul(e.exportPlateCost) > 0) {
      regels.push({ label: `Tijdelijk exportkenteken en verzekering (${land?.naam ?? 'eigen invoer'}, eigen bedrag)`, bedrag: e.exportPlateCost, soort: 'eigen' });
    }
    if (tol) regels.push({ label: 'Tol en veerboot', bedrag: tol, soort: 'eigen' });
    const s = regels.reduce((a, b) => a + b.bedrag, 0);
    return { modus: 'self', km, netto: s, btw: 0, bruto: s, regels, bekend: bekend || eigen };
  }
  if (eigen) {
    const regels = [{ label: `Transport (eigen offerte, ${e.transportMode === 'enclosed' ? 'gesloten' : 'open'})`, bedrag: e.customTransportCost, soort: 'eigen' }];
    if (tol) regels.push({ label: 'Tol en veerboot', bedrag: tol, soort: 'eigen' });
    const s = regels.reduce((a, b) => a + b.bedrag, 0);
    return { modus: e.transportMode, km, netto: s, btw: 0, bruto: s, regels, bekend: true };
  }
  if (!bekend) return { modus: e.transportMode, km: 0, netto: 0, btw: 0, bruto: 0, regels: [], bekend: false };
  const t = e.transportMode === 'enclosed' ? ind.gesloten : ind.open;
  const prijs = Math.max(t.min, t.basis + t.perKm * km);
  const btw = e.includeTransportVat ? prijs * 0.21 : 0;
  const regels = [{ label: `${e.transportMode === 'enclosed' ? 'Gesloten transport' : 'Open autotransporter'} (${Math.round(km)} km${routeTekst})`, bedrag: prijs, soort: 'indicatie', hint: Y }];
  if (e.includeTransportVat) regels.push({ label: 'Btw 21% over transport', bedrag: btw, soort: 'indicatie' });
  if (tol) regels.push({ label: 'Tol en veerboot', bedrag: tol, soort: 'eigen' });
  const netto = prijs + tol;
  return { modus: e.transportMode, km, netto, btw, bruto: netto + btw, regels, bekend: true };
}

/* ---------- RDW, platen, eendagskenteken ---------- */
export function berekenRdw(e, data) {
  const jd = jaarVoor(e.importDate, data), f = jd.cijfers.rdw, ind = jd.cijfers.indicaties;
  const r = [
    { label: 'RDW identificatie (≤ 3.500 kg)', bedrag: f.identificatie, soort: 'officieel' },
    { label: 'Kentekenbewijs', bedrag: f.kentekenbewijs, soort: 'officieel' },
    { label: 'Tenaamstelling via RDW', bedrag: f.tenaamstelling, soort: 'officieel' },
    { label: 'Recyclingbijdrage', bedrag: f.recycling, soort: 'officieel' },
  ];
  if (e.includeControlekeuring) r.push({ label: 'Controlekeuring RDW', bedrag: f.controlekeuring, soort: 'officieel' });
  if (e.includeApk) r.push({ label: 'APK (geen geldige buitenlandse APK)', bedrag: ind.apk, soort: 'indicatie', hint: ind.label });
  return { regels: r, totaal: r.reduce((a, b) => a + b.bedrag, 0), status: jd.status.rdw?.status ?? 'vastgesteld' };
}
export function berekenPlaten(e, data) {
  const ind = jaarVoor(e.importDate, data).cijfers.indicaties, Y = ind.label;
  const luxe = e.plateStyle === 'luxe', stuk = luxe ? ind.plaatLuxe : ind.plaatStandaard, naam = luxe ? 'luxe / 3D' : 'standaard';
  const r = [];
  if (e.includePlates) {
    r.push({ label: `Gele voorplaat (${naam})`, bedrag: stuk, soort: 'indicatie', hint: `Incl. 21% btw, alleen bij een RDW-erkende fabrikant. Kentekencard en ID meenemen. ${Y}` });
    r.push({ label: `Gele achterplaat (${naam})`, bedrag: stuk, soort: 'indicatie' });
  }
  if (e.includeBikeCarrierPlate) r.push({ label: 'Fietsendragerplaat', bedrag: ind.fietsdrager, soort: 'indicatie', hint: Y });
  return { regels: r, totaal: r.reduce((a, b) => a + b.bedrag, 0) };
}
export function berekenEendags(e, data) {
  if (!e.includeEendagskenteken) return { regels: [], totaal: 0 };
  const ind = jaarVoor(e.importDate, data).cijfers.indicaties, Y = ind.label, r = [];
  if (e.eendagsPlateMode === 'diy') r.push({ label: 'Witte eendagsplaten (zelf maken, karton)', bedrag: ind.witKarton, soort: 'indicatie', hint: `RDW staat karton toe, als het kenteken bij regen leesbaar blijft. ${Y}` });
  else {
    r.push({ label: 'Witte voorplaat eendagskenteken', bedrag: ind.witPlaat, soort: 'indicatie', hint: `Het eendagskenteken zelf is gratis bij de RDW. ${Y}` });
    r.push({ label: 'Witte achterplaat eendagskenteken', bedrag: ind.witPlaat, soort: 'indicatie' });
  }
  if (e.includeEendagsInsurance) r.push({ label: 'WA-verzekering eendagskenteken', bedrag: ind.eendagsVerzekering, soort: 'indicatie', hint: `Verplicht om naar de RDW te rijden. ${Y}` });
  return { regels: r, totaal: r.reduce((a, b) => a + b.bedrag, 0) };
}

/* ---------- totaal ---------- */
export function bereken(invoer, data) {
  const e = { ...STANDAARD, ...invoer };
  const land = data.landen.landen.find((l) => l.code === e.country) || null;
  const jd = jaarVoor(e.importDate, data), ind = jd.cijfers.indicaties;
  const rt = route(e, land, data);
  const bpm = berekenBpm(e, data);
  const btw = berekenBtw(e, data, land);
  const transport = berekenTransport(e, rt.km, land, data, rt.geschat, rt.bekend);
  const rdw = berekenRdw(e, data), platen = berekenPlaten(e, data), eendags = berekenEendags(e, data);
  const meldingen = [];
  const regels = [{ id: 'purchase', groep: 'aankoop', label: btw.aankoopLabel, bedrag: btw.aankoop, soort: 'eigen' }];
  if (btw.landBtw > 0) regels.push({ id: 'de-vat', groep: 'btw', label: `${land.code === 'DE' ? 'Duitse' : 'Buitenlandse'} btw (${land.btw}%, niet terug te vragen)`, bedrag: btw.landBtw, soort: 'berekend', hint: 'De prijs was exclusief btw. Als particulier krijg je die niet terug; er komt geen Nederlandse btw bij.' });
  if (btw.nlBtw > 0) regels.push({ id: 'nl-vat', groep: 'btw', label: btw.verlegd ? 'Nederlandse btw 21% (verlegd, rubriek 4b)' : 'Nederlandse btw 21%', bedrag: btw.nlBtw, soort: 'officieel', hint: btw.uitleg });
  if (btw.zakelijk) {
    const tAftrek = transport.btw > 0 ? (transport.btw * btw.aftrekPct) / 100 : 0;
    const totaalAftrek = btw.aftrekbaar + tAftrek;
    if (totaalAftrek > 0) regels.push({ id: 'vat-deduct', groep: 'btw', label: `Aftrek voorbelasting (${btw.aftrekPct}%, rubriek 5b)`, bedrag: -totaalAftrek, soort: 'berekend', hint: tAftrek > 0 ? `Btw op de verwerving${btw.aftrekbaar > 0 ? '' : ' (geen)'} plus btw op het transport (${euro0(tAftrek)}). Krijg je via je btw-aangifte terug of verreken je met af te dragen btw.` : 'Krijg je via je btw-aangifte terug of verreken je met af te dragen btw.' });
  }
  regels.push({ id: 'bpm', groep: 'bpm', label: bpm.bekend ? `Rest-BPM (${bpm.methode}, ${bpm.leeftijd})` : 'Rest-BPM: nog niet te berekenen', bedrag: bpm.bekend ? bpm.rest : 0, soort: 'officieel', hint: bpm.bekend ? bpm.methodeNoot : bpm.tekst, onbekend: !bpm.bekend });
  for (const r of transport.regels) regels.push({ id: `tr-${r.label}`, groep: 'transport', ...r });
  for (const r of eendags.regels) regels.push({ id: `eendags-${r.label}`, groep: 'eendags', ...r });
  for (const r of rdw.regels) regels.push({ id: `rdw-${r.label}`, groep: 'rdw', ...r });
  for (const r of platen.regels) regels.push({ id: `plaat-${r.label}`, groep: 'platen', ...r });
  if (e.includeBpmService) regels.push({ id: 'bpm-service', groep: 'extra', label: 'BPM-aangifte door adviseur', bedrag: ind.bpmAdviseur, soort: 'indicatie', hint: `Zelf doen via DigiD is gratis (alleen forfaitair). ${ind.label}` });
  if (e.bpmMethod === 'taxatie') regels.push({ id: 'taxatie', groep: 'extra', label: 'BPM-taxatierapport', bedrag: ind.taxatierapport, soort: 'indicatie', hint: ind.label });

  if (jd.jaar >= 2027) meldingen.push({ soort: '2027', tekst: jd.status.melding });
  if (jd.jaar >= 2027 && jd.status.rdw?.tekst) meldingen.push({ soort: 'info', tekst: jd.status.rdw.tekst });
  if (!bpm.bekend) meldingen.push({ soort: bpm.reden === '2027' ? '2027' : 'let-op', tekst: bpm.tekst });
  for (const w of bpm.waarschuwingen ?? []) meldingen.push({ soort: 'info', tekst: w });
  if (!e.country) meldingen.push({ soort: 'let-op', tekst: 'Kies het land van aankoop. Zonder land kunnen we de buitenlandse btw en het transport niet berekenen. Een geplakte advertentielink vult het land zelf in.' });
  else if (!transport.bekend) meldingen.push({ soort: 'let-op', tekst: `Voor ${land.naam} schat de rekenhulp geen transport over de weg (overzee). Vul een eigen transportbedrag of afstand in.` });
  if (e.transportMode === 'self' && land && land.code !== 'DE' && e.includeExportPlates && !(nul(e.exportPlateCost) > 0))
    meldingen.push({ soort: 'let-op', tekst: `Zelf rijden vanuit ${land.naam}: de RDW geeft geen kenteken voor de rit naar Nederland. Regel een tijdelijk exportkenteken in ${land.naam} en vul de kosten in.` });
  if (btw.zakelijk) meldingen.push({ soort: 'info', tekst: 'Op naam van een bedrijf zetten kan bij de RDW alleen voor een rechtspersoon die in Nederland is gevestigd en bij de KVK staat ingeschreven (geen eenmanszaak). Een eenmanszaak zet de auto op de eigen naam.' });

  const aankoop = btw.aankoop;
  const totaal = regels.reduce((a, b) => a + b.bedrag, 0);
  const vergelijk = nul(e.nlComparePrice) > 0 ? { nlPrijs: e.nlComparePrice, verschil: e.nlComparePrice - totaal } : null;
  return {
    invoer: e, land, jaar: jd.jaar, jaarStatus: jd.status, bpm, btw, transport, rdw, platen, eendags, km: rt.km, routeGeschat: rt.geschat, route: rt,
    regels, aankoop, prijs: nul(e.price), importkosten: totaal - nul(e.price), totaal, compleet: bpm.bekend && transport.bekend, meldingen, vergelijk,
  };
}

/** Wat-als: zelfde invoer met wijzigingen, en het verschil in totaal. */
export function watAls(invoer, wijziging, data) {
  const a = bereken(invoer, data), b = bereken({ ...invoer, ...wijziging }, data);
  return { voor: a, na: b, verschil: b.totaal - a.totaal };
}
export { euro0 };
