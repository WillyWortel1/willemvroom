// Deterministische willekeurige invoer voor regressietests (zelfde seed => zelfde cases).
export function prng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}
export function maakInvoer(standaardInvoer, rnd) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const jaar = pick([2025, 2026, 2027, 2028]);
  const e = standaardInvoer(jaar);
  const bedrag = (max) => (rnd() < 0.55 ? 0 : Math.round(rnd() * max));
  const nullOf = (max) => (rnd() < 0.7 ? null : Math.round((rnd() - 0.2) * max));
  for (const [k, v] of Object.entries(e)) {
    if (k === 'year') continue;
    if (typeof v === 'number' && !k.startsWith('share') && k !== 'box3AandeelA' && k !== 'eigenGebruikDagen' && k !== 'kotMaanden' && k !== 'bewoners21' && k !== 'aowMaand' && k !== 'bAowMaand')
      e[k] = bedrag(k.includes('loon') || k.includes('Loon') || k.includes('winst') || k.includes('Winst') ? 120000 : 300000);
    else if (typeof v === 'boolean') e[k] = rnd() < 0.25 ? !v : v;
    else if (v === null) e[k] = nullOf(20000);
  }
  for (const k of ['shareWoning', 'shareBox2', 'shareBox3', 'sharePga', 'box3AandeelA']) e[k] = pick([0, 25, 50, 75, 100]);
  e.aow = pick(['below', 'below', 'above']); e.aowMaand = e.aow === 'below' ? pick([0, 0, 0, 1, 6, 12]) : 0;
  e.bAow = pick(['below', 'above']); e.bAowMaand = e.bAow === 'below' ? pick([0, 0, 3]) : 0;
  e.eigenGebruikDagen = pick([365, 120, 0]); e.eigenGebruikModus = pick(['forfait', 'bedrag']);
  e.kotSoort = pick(['dag', 'bso', 'gastouder']); e.kotMaanden = pick([12, 6]); e.bewoners21 = pick([1, 2]);
  e.woonpositie = pick(['binnenlands', 'binnenlands', 'binnenlands', 'buitenlands', 'kbb']);
  e.woonlandgroep = pick(['eu', 'overig']); e.buitenlandMethode = pick(['vrijstelling', 'credit']);
  e.migratie = pick(['geen', 'geen', 'geen', 'emigratie', 'immigratie']);
  e.migratieDatum = e.migratie === 'geen' ? '' : `${jaar}-${String(1 + Math.floor(rnd() * 12)).padStart(2, '0')}-${String(1 + Math.floor(rnd() * 28)).padStart(2, '0')}`;
  if (rnd() < 0.2) e.buitenlandRegels = [{ soort: pick(['loon', 'winst', 'pensioen']), land: 'BE', bruto: bedrag(60000), belasting: bedrag(15000), methode: pick(['vrijstelling', 'credit']) }];
  if (rnd() < 0.2) e.verhuurdeWoningen = [{ woz: bedrag(600000), canon: bedrag(3000), kaleHuurMaand: bedrag(2000), duurzaam: rnd() < 0.7, huurbescherming: rnd() < 0.7, tijdelijk: rnd() < 0.2, gelieerdNietMarktconform: rnd() < 0.1, werkelijkeWaarde: rnd() < 0.2 ? bedrag(500000) : null, gebruikWerkelijke: rnd() < 0.2 }];
  return e;
}
export function maakTarieven2027(tarieven2027Standaard, rnd) {
  if (rnd() < 0.7) return null;
  const t = tarieven2027Standaard();
  for (const k of Object.keys(t)) if (rnd() < 0.3) t[k] = typeof t[k] === 'number' ? +(t[k] * (0.9 + rnd() * 0.2)).toFixed(t[k] < 1 ? 4 : 0) : t[k];
  return t;
}
