/*
 * Aangifte — rekenkern (inkomstenbelasting box 1/2/3, kortingen, Zvw, partner, buitenland, migratie, toeslagen).
 * Gegenereerd uit de vorige versie van de app (aangifte-tool-v16, stand 12-11-2026) en daarna opgeschoond:
 * de rekenregels zijn ongewijzigd, alle bedragen en percentages staan in /aangifte/data/<jaar>.json met bron en status.
 * Regressietest: aangifte/tests/regressie.test.mjs vergelijkt elke uitkomst met de oude engine.
 * Interne namen van hulpfuncties zijn kort gebleven; de publieke API staat onderaan.
 */
var IB = {},
  AOW_MAANDTARIEF = {};
function qt(e) {
  return e < 1 || e > 12 ? 0 : (13 - e) / 12;
}
function Jt(e, t, n) {
  let r = ibTarieven(e).box1;
  return n >= 1 && n <= 12 ? AOW_MAANDTARIEF[e][n - 1] : t ? r.r1Aow : r.r1;
}
var actieveTarieven = null;
function ibTarieven(e) {
  return actieveTarieven && actieveTarieven.year === e
    ? actieveTarieven.rates
    : IB[e];
}
function metTarieven(e, t, n) {
  if (!t) return n();
  let r = actieveTarieven;
  actieveTarieven = {
    year: e,
    rates: t,
  };
  try {
    return n();
  } finally {
    actieveTarieven = r;
  }
}
function nul(e) {
  return e ?? 0;
}
function rr(...e) {
  return e.some((e) => e != null);
}
function ir(e, t) {
  return Math.max(0, Math.max(0, e) - 17 * Math.max(0, t));
}
function leegwaarderatio(e, t) {
  let n = e / Math.max(1, t);
  return n <= 0.01
    ? 0.73
    : n <= 0.02
      ? 0.79
      : n <= 0.03
        ? 0.84
        : n <= 0.04
          ? 0.9
          : n <= 0.05
            ? 0.95
            : 1;
}
function verhuurdeWoningWaarde(e) {
  let t = ir(e.woz, e.canon),
    n = 12 * Math.max(0, e.kaleHuurMaand),
    r = n / Math.max(1, t),
    i =
      e.duurzaam &&
      e.huurbescherming &&
      !e.tijdelijk &&
      !e.gelieerdNietMarktconform &&
      n > 0 &&
      t > 0,
    a = i ? leegwaarderatio(n, t) : 1,
    o = a * t,
    s = !1;
  return (
    e.gebruikWerkelijke &&
      e.werkelijkeWaarde != null &&
      o > 0 &&
      Math.abs(e.werkelijkeWaarde - o) / o >= 0.1 &&
      ((o = e.werkelijkeWaarde), (s = !0)),
    {
      wozAangepast: t,
      jaarhuur: n,
      ratioHuur: r,
      ratio: a,
      waarde: o,
      gebruikWerkelijk: s,
      qualifies: i,
    }
  );
}
function sr(e, t, n, r) {
  let i = Math.max(0, e);
  return t || n || r
    ? {
        mee: 0,
        uit: i,
      }
    : {
        mee: i,
        uit: 0,
      };
}
function cr(e) {
  return rr(
    e.wrRente,
    e.wrDividend,
    e.belegWaarde1jan,
    e.belegStortingen,
    e.belegOnttrekkingen,
    e.belegWaarde31dec,
    e.wozVoorgaand,
    e.woningWaarde1jan,
    e.woningWaarde31dec,
    e.woningVerbeteringWOZ,
    e.kaleHuur,
    e.overigDirect,
    e.overigWaarde,
    e.wrGroen,
    e.wrRenteSchulden,
    e.eigenGebruikBedrag,
    e.wrRenteOnderling,
  );
}
function box3Detail(e) {
  let t = ibTarieven(e.year).box3,
    n = e.fiscalePartner ? 2 : 1,
    r = t.groenVrij * n,
    i = e.groenBeleg + e.groenSpaar,
    a = rr(
      e.belegWaarde1jan,
      e.belegStortingen,
      e.belegOnttrekkingen,
      e.belegWaarde31dec,
    )
      ? nul(e.belegWaarde31dec) -
        nul(e.belegWaarde1jan) -
        nul(e.belegStortingen) +
        nul(e.belegOnttrekkingen)
      : 0,
    o = rr(e.woningWaarde1jan, e.woningWaarde31dec, e.woningVerbeteringWOZ)
      ? nul(e.woningWaarde31dec) -
        nul(e.woningVerbeteringWOZ) -
        nul(e.woningWaarde1jan)
      : 0,
    s = 0;
  if (e.year === 2026 && e.eigenGebruik) {
    if (e.eigenGebruikModus === `forfait`) {
      let n = Math.min(365, Math.max(0, e.eigenGebruikDagen || 365));
      s = t.eigenGebruikPct * nul(e.wozVoorgaand) * (n / 365);
    } else s = Math.max(0, nul(e.eigenGebruikBedrag));
  }
  let c = 0,
    l = 0;
  if (e.wrGroen !== null) {
    let t = i > 0 ? Math.min(1, r / i) : 0;
    ((l = t * e.wrGroen), (c = (1 - t) * e.wrGroen));
  }
  let u = nul(e.wrRente),
    d = nul(e.wrDividend),
    f = nul(e.kaleHuur),
    p = nul(e.overigDirect),
    m = nul(e.overigWaarde),
    h = nul(e.wrRenteSchulden),
    g = u + d + a + f + s + o + p + m + c - h;
  return {
    active: cr(e),
    renteBank: u,
    dividend: d,
    waardeveranderingBeleg: a,
    kaleHuur: f,
    bijtellingEigenGebruik: s,
    waardeveranderingWoning: o,
    overigDirect: p,
    overigWaarde: m,
    groenMeetellend: c,
    groenVrijgesteld: l,
    renteBox3Schulden: h,
    werkelijkBruto: g,
    werkelijkGrondslag: Math.max(0, g),
  };
}
function lr(e) {
  let t = sr(
      e.vorderingen,
      e.vorderingPartner,
      e.vorderingKind,
      e.vorderingLangstlevende,
    ),
    n = sr(
      e.schenkingPapier,
      e.schenkingPartner,
      e.schenkingKind,
      e.schenkingLangstlevende,
    ),
    r = sr(
      e.schuldSchenkingPapier,
      e.schuldSchenkingPartner,
      e.schuldSchenkingKind,
      e.schuldSchenkingLangstlevende,
    ),
    i = sr(
      e.schuldOnderling,
      e.schuldOnderlingPartner,
      e.schuldOnderlingKind,
      e.schuldOnderlingLangstlevende,
    ),
    a = ir(e.tweedeWoning, e.tweedeWoningCanon),
    o = ir(e.overigOnroerend, e.overigOnroerendCanon),
    s = (e.verhuurdeWoningen ?? []).map(verhuurdeWoningWaarde);
  return {
    vord: t,
    schenk: n,
    schuldSchenk: r,
    schuldOnder: i,
    tweedeWoningWaarde: a,
    overigOnroerendWaarde: o,
    verhuurd: s,
    verhuurdWaarde: s.reduce((e, t) => e + t.waarde, 0),
    duo: e.duoOmzetbaarGift ? 0 : Math.max(0, e.studieschuld),
    rc: e.schuldRcBv > 17500 ? e.schuldRcBv : 0,
    defiscaliseerd: t.uit + n.uit + r.uit + i.uit,
  };
}
function box3Grondslag(e) {
  let t = ibTarieven(e.year).box3,
    n = e.fiscalePartner ? 2 : 1,
    r = t.hfv * n,
    i = t.groenVrij * n,
    a = t.contantVrij * n,
    o = t.schuldendrempel * n,
    s = lr(e),
    c = Math.max(0, e.contant - a),
    l = Math.max(0, e.groenBeleg - i),
    u = Math.max(0, i - e.groenBeleg),
    d = Math.max(0, e.groenSpaar - u),
    f = Math.min(i, e.groenBeleg + e.groenSpaar),
    p =
      e.bankSpaar +
      (e.bankBuitenland ?? 0) +
      e.premieVveNotaris +
      (e.premieDepots ?? 0) +
      (e.vveAandeel ?? 0) +
      (e.notarisDerdengeld ?? 0) +
      c +
      d,
    m =
      e.beleggingen +
      (e.crypto ?? 0) +
      l +
      s.tweedeWoningWaarde +
      s.verhuurdWaarde +
      s.overigOnroerendWaarde +
      s.vord.mee +
      s.schenk.mee +
      (e.kapitaalverzekering ?? 0) +
      (e.periodiekeUitkeringen ?? 0) +
      (e.vruchtgebruik ?? 0) +
      (e.onverdeeldeBoedel ?? 0) +
      (e.overigOverig ?? 0) +
      e.overigeBezittingen,
    h =
      e.box3Schulden +
      (e.schuldConsumptief ?? 0) +
      (e.schuldHypotheek2e ?? 0) +
      (e.schuldBelegging ?? 0) +
      s.duo +
      (e.schuldErfbelasting ?? 0) +
      s.schuldSchenk.mee +
      (e.schuldToeslagen ?? 0) +
      s.rc +
      s.schuldOnder.mee,
    g = Math.max(0, h - o),
    _ = Math.max(0, p * t.bank + m * t.overige - g * t.schulden),
    v = Math.max(0, p + m - g),
    y = Math.max(0, v - r),
    b = _ * (v > 0 ? y / v : 0),
    x = y === 0,
    S = box3Detail(e),
    ee = `fictief`,
    C = b;
  S.active &&
    ((C = Math.min(b, S.werkelijkGrondslag)),
    (ee =
      S.werkelijkGrondslag < b - 1e-9
        ? `werkelijk (voordeliger)`
        : `fictief (werkelijk niet lager)`));
  let w = (t.heffingsvrijResultaat ?? 0) * n,
    te = Math.min(w, C),
    ne = C - te,
    re = ``;
  return (
    S.active &&
      (re = x
        ? `Geen box 3-heffing over het forfait. Tegenbewijs verandert de IB niet, behalve als je het alleen ter controle invult.`
        : S.werkelijkBruto < 0
          ? `Negatief rendement wordt € 0; je krijgt via box 3 geen teruggave.`
          : S.werkelijkGrondslag < b
            ? `Tegenbewijs is voordeliger. In de echte aangifte geef je het werkelijk rendement op.`
            : `Tegenbewijs loont hier niet. Dien geen hoger werkelijk rendement in.`),
    {
      bank: p,
      overig: m,
      aftrekbareSchulden: g,
      schuldendrempel: o,
      schuldenMeetellend: h,
      R: _,
      G: v,
      S: y,
      hfv: r,
      voordeelFictief: b,
      werkelijk: S.active ? S.werkelijkGrondslag : null,
      werkelijkBruto: S.active ? S.werkelijkBruto : null,
      voordeelGebruikt: ne,
      vrijResultaat: te,
      belasting: t.rate * ne,
      usedWerkelijk: ee.startsWith(`werkelijk`),
      onderHfv: x,
      groenKorting: t.groenKortingPct * f,
      benutteGroenVrijstelling: f,
      methode: ee,
      advies: re,
      wr: S,
      defiscaliseerd: s.defiscaliseerd,
      tweedeWoningWaarde: s.tweedeWoningWaarde,
      verhuurdWaarde: s.verhuurdWaarde,
    }
  );
}
function dr(e, t, n) {
  let r = n ?? 0,
    i = t !== `above` && r >= 1 && r <= 12,
    a = t === `above`,
    o = a ? 1 : i ? qt(r) : 0;
  return {
    heelJaar: a,
    inJaar: i,
    maand: i ? r : 0,
    creditWeight: o,
    ondernemerFactor: 1 - 0.5 * o,
    r1: Jt(e, a, i ? r : 0),
  };
}
function fr(e) {
  return dr(e.year, e.aow, e.aowMaand);
}
function pr(e, t = 0, n = 1 / 0) {
  return Math.min(n, Math.max(t, e));
}
function afronden(e) {
  return Math.round(e * 100) / 100;
}
function mr(e, t, n, r, i, a) {
  let o = Math.max(0, e),
    s = Math.min(o, t),
    c = Math.min(Math.max(0, o - t), r - t),
    l = Math.max(0, o - r),
    u = [
      {
        label: `Schijf 1`,
        rate: n,
        base: s,
        tax: s * n,
      },
      {
        label: `Schijf 2`,
        rate: i,
        base: c,
        tax: c * i,
      },
      {
        label: `Schijf 3`,
        rate: a,
        base: l,
        tax: l * a,
      },
    ].filter((e) => e.base > 0);
  return {
    tax: u.reduce((e, t) => e + t.tax, 0),
    slices: u,
  };
}
function hr(e, t) {
  let n = ibTarieven(t).woning;
  if (e <= 0) return 0;
  if (e > n.ewfCap) return n.ewfCapBase + (e - n.ewfCap) * n.ewfCapPct;
  for (let t of n.ewfBands) if (e <= t.upTo) return e * t.pct;
  return e * 0.0035;
}
function gr(e, t) {
  let n = ibTarieven(t).zorg;
  return Math.max(n.minDrempel, Math.max(0, e) * n.pct);
}
function _r(e, t, n) {
  let r = ibTarieven(t).ak,
    i = Math.max(0, e);
  return n
    ? i <= r.t1
      ? i * r.p1Aow
      : i <= r.t2
        ? r.a1Aow + (i - r.t1) * r.p2Aow
        : i <= r.t3
          ? r.a2Aow + (i - r.t2) * r.p3Aow
          : i > r.zero
            ? 0
            : Math.max(0, r.maxAow - (i - r.t3) * r.pDownAow)
    : i <= r.t1
      ? i * r.p1
      : i <= r.t2
        ? r.a1 + (i - r.t1) * r.p2
        : i <= r.t3
          ? r.a2 + (i - r.t2) * r.p3
          : i > r.zero
            ? 0
            : Math.max(0, r.max - (i - r.t3) * r.pDown);
}
function vr(e, t, n) {
  let r = ibTarieven(t).ahk,
    i = Math.max(0, e);
  if (i >= r.zero) return 0;
  let a = n ? r.maxAow : r.max;
  if (i <= r.start) return a;
  let o = n ? r.pctAow : r.pct;
  return Math.max(0, a - (i - r.start) * o);
}
function yr(e = {}) {
  return {
    heeftPartner: !1,
    partnerSaldo: 0,
    huishoudenSaldo: 0,
    kbbRatio: 0,
    kbb: !1,
    buitenlandVrijstelling: 0,
    buitenlandCredit: 0,
    progressieTarief: 0,
    migratieFractie: 1,
    toeslagZorg: 0,
    toeslagHuur: 0,
    toeslagKgb: 0,
    toeslagKot: 0,
    toeslagTotaal: 0,
    toeslagRedenen: [],
    liquiditeit: 0,
    optimizeVoordeel: 0,
    partnerResult: null,
    ...e,
  };
}
function berekenPersoon(e, t = {}) {
  let n = e.year,
    r = ibTarieven(n),
    i = fr(e),
    a = i.ondernemerFactor,
    o = t.creditFraction ?? 1,
    s = 0,
    c = 0;
  e.urencriterium &&
    e.winst > 0 &&
    ((s = Math.min(r.onderneming.zelfstandigenaftrek * a, e.winst)),
    e.starter && (c = Math.min(r.onderneming.startersaftrek * a, e.winst - s)));
  let l = s + c,
    u = e.winst - l,
    d = u * r.onderneming.mkb,
    f = u - d,
    p = 0,
    m = 0,
    h = 0,
    g = 0;
  if (!t.skipWoning && e.hasEigenWoning && e.wozWaarde > 0) {
    p = hr(e.wozWaarde, n);
    let t = p - e.hypotheekrente - (e.erfpachtCanon ?? 0);
    t > 0 ? ((m = t * r.woning.hillen), (g = t - m)) : ((h = -t), (g = t));
  }
  t.forcedNettoWoning !== void 0 &&
    ((g = t.forcedNettoWoning), g < 0 && (h = -g));
  let _ = Math.max(0, e.loon + e.uitkeringPensioen + f + g),
    v = Math.max(r.giften.minDrempel, r.giften.pct * _),
    y = pr(e.giftenOverig - v, 0, _ * r.giften.maxPct),
    b = e.giftenPeriodiek + y,
    x = gr(_, n),
    S = pr(e.zorgkosten - x),
    ee = b + S + e.partneralimentatie + (e.restantPga ?? 0);
  t.forcedPga !== void 0 && (ee = t.forcedPga);
  let C = t.extraBox1 ?? 0,
    w = Math.max(0, e.loon + e.uitkeringPensioen + f + g - ee),
    te = Math.max(0, w + C),
    ne =
      (i.heelJaar || i.inJaar) && e.bornBefore1946
        ? r.box1.b1BornBefore1946
        : r.box1.b1,
    re = i.r1,
    ie = mr(te, ne, re, r.box1.b2, r.box1.r2, r.box1.r3),
    ae = mr(w, ne, re, r.box1.b2, r.box1.r2, r.box1.r3),
    oe = ie.tax,
    T = 0,
    se = 0;
  if (t.vrijstellingBox1 && C > 0) ((T = ie.tax - ae.tax), (oe = ae.tax));
  else if (t.foreignMethode === `credit` && C > 0) {
    let e = ie.tax - ae.tax;
    ((se = Math.min(t.foreignPaid ?? 0, e)), (oe = ie.tax - se));
  }
  let ce = (t.vrijstellingBox1 ? ae : ie).slices,
    le = t.vrijstellingBox1 ? w : te,
    E = h + ee + l,
    ue = Math.max(0, le + E - r.box1.b2),
    de = Math.min(E, ue) * (r.box1.r3 - r.woning.aftrekMaxRate);
  oe += de;
  let fe = Math.min(Math.max(0, le), ne),
    pe = fe * r.volks.aow * (1 - i.creditWeight),
    D = fe * r.volks.anw,
    O = fe * r.volks.wlz,
    me = Math.max(0, t.forcedBox2 === void 0 ? e.box2Inkomen : t.forcedBox2);
  e.partieleBuitenland && (me = 0);
  let he = Math.min(me, r.box2.b1),
    k = Math.max(0, me - r.box2.b1),
    ge = he * r.box2.r1 + k * r.box2.r2,
    _e = t.forcedBox3Share ?? 1,
    A = t.skipBox3 && t.forcedBox3 ? xr(t.forcedBox3, _e) : box3Grondslag(e),
    ve = A.voordeelGebruikt,
    ye = A.belasting,
    j = le + me + ve,
    be = t.iack ?? e.iack,
    xe = t.alleenstaandeOudere ?? e.alleenstaandeOudere,
    Se = i.creditWeight,
    Ce = vr(j, n, !1) * (1 - Se) + vr(j, n, !0) * Se,
    we = _r(e.loon + f, n, !1) * (1 - Se) + _r(e.loon + f, n, !0) * Se,
    Te = be
      ? pr(
          e.loon + f <= r.iack.start
            ? 0
            : (e.loon + f - r.iack.start) * r.iack.pct,
          0,
          r.iack.max,
        )
      : 0,
    Ee =
      Se *
      (j >= r.ouderenkorting.zero
        ? 0
        : j <= r.ouderenkorting.start
          ? r.ouderenkorting.max
          : Math.max(
              0,
              r.ouderenkorting.max -
                (j - r.ouderenkorting.start) * r.ouderenkorting.pct,
            )),
    De = Se > 0 && xe ? r.alleenstaandeOuderenkorting * Se : 0,
    Oe = Se === 0 && e.jonggehandicapten ? r.jonggehandicapten : 0;
  (t.geenKortingen && ((Ce = 0), (we = 0), (Te = 0), (Ee = 0), (De = 0)),
    (Ce *= o),
    (we *= o),
    (Te *= o),
    (Ee *= o),
    (De *= o));
  let M = e.loon + f,
    N = Ce + we + Te + Ee + De + Oe + A.groenKorting * _e,
    ke = oe + ge + ye,
    Ae = Math.min(N, ke),
    je = Math.max(0, ke - Ae),
    Me =
      e.loonheffing +
      e.uitkeringHeffing +
      e.dividendbelasting * (t.dividendShare ?? 1) +
      e.voorlopigeAanslag,
    Ne = je - Me,
    Pe = j > 0 ? je / j : 0,
    Fe = te > 0 ? ie.tax / te : 0,
    Ie = e.winst !== 0,
    Le = t.zvwFraction ?? 1,
    Re = Ie ? Math.min(r.zvw.max, Math.max(0, f)) * Le : 0,
    P = Ie ? Re * r.zvw.pct : 0,
    ze = e.loon > 0 && !Ie;
  return {
    year: n,
    arbeidsinkomen: afronden(M),
    winstNaOndernemersaftrek: afronden(u),
    belastbareWinst: afronden(f),
    zelfstandigenaftrek: afronden(s),
    startersaftrek: afronden(c),
    ondernemersaftrek: afronden(l),
    mkbVrijstelling: afronden(d),
    eigenwoningforfait: afronden(p),
    hillenAftrek: afronden(m),
    hypotheekAftrek: afronden(h),
    nettoWoning: afronden(g),
    giftenDrempel: afronden(v),
    giftenOverigAftrek: afronden(y),
    giftenAftrek: afronden(b),
    zorgDrempel: afronden(x),
    zorgAftrek: afronden(S),
    persoonsgebondenAftrek: afronden(ee),
    box1Income: afronden(le),
    box1Tax: afronden(oe),
    box1Ib: afronden(
      afronden(oe) - afronden(afronden(pe) + afronden(D) + afronden(O)),
    ),
    box1Slices: ce.map((e) => ({
      ...e,
      tax: afronden(e.tax),
      base: afronden(e.base),
    })),
    tariefsaanpassing: afronden(de),
    premieGrondslag: afronden(fe),
    premieAow: afronden(pe),
    premieAnw: afronden(D),
    premieWlz: afronden(O),
    premieVolksverzekeringen: afronden(
      afronden(pe) + afronden(D) + afronden(O),
    ),
    box2Income: afronden(me),
    box2Tax: afronden(ge),
    box3Bank: afronden(A.bank),
    box3Overig: afronden(A.overig),
    box3Schulddrempel: afronden(A.schuldendrempel),
    box3AftrekbareSchulden: afronden(A.aftrekbareSchulden),
    box3Rendement: afronden(A.R),
    box3Rendementsgrondslag: afronden(A.G),
    box3Heffingsvrij: afronden(A.hfv),
    box3Grondslag: afronden(A.S),
    box3Forfait: afronden(A.voordeelFictief),
    box3Werkelijk: A.werkelijk === null ? null : afronden(A.werkelijk),
    box3WerkelijkBruto:
      A.werkelijkBruto === null ? null : afronden(A.werkelijkBruto),
    box3Income: afronden(ve),
    box3VrijResultaat: afronden(A.vrijResultaat * _e),
    box3Tax: afronden(ye),
    usedWerkelijkRendement: A.usedWerkelijk,
    box3OnderHfv: A.onderHfv,
    box3Methode: A.methode,
    box3Advies: A.advies,
    box3EigenGebruik: afronden(A.wr.bijtellingEigenGebruik),
    box3RenteSchulden: afronden(A.wr.renteBox3Schulden),
    box3GroenVrijgesteld: afronden(A.wr.groenVrijgesteld),
    box3Defiscaliseerd: afronden(A.defiscaliseerd),
    groenKorting: afronden(A.groenKorting * _e),
    verzamelinkomen: afronden(j),
    ahk: afronden(Ce),
    arbeidskorting: afronden(we),
    iack: afronden(Te),
    ouderenkorting: afronden(Ee),
    alleenstaandeOuderenkorting: afronden(De),
    jonggehandicaptenkorting: afronden(Oe),
    totalCredits: afronden(N),
    creditsUsed: afronden(Ae),
    unusedCredits: afronden(N - Ae),
    taxBeforeCredits: afronden(ke),
    inkomstenbelasting: afronden(je),
    withheld: afronden(Me),
    saldo: afronden(Ne),
    effectiveRate: Pe,
    isRefund: Ne < -0.5,
    zvwGrondslag: afronden(Re),
    zvwBedrag: afronden(P),
    zvwViaWerkgever: ze,
    ...yr({
      huishoudenSaldo: afronden(Ne),
      liquiditeit: afronden(Ne),
      buitenlandVrijstelling: afronden(T),
      buitenlandCredit: afronden(se),
      progressieTarief: Fe,
      migratieFractie: o,
    }),
  };
}
function xr(e, t) {
  return {
    ...e,
    voordeelFictief: e.voordeelFictief * t,
    voordeelGebruikt: e.voordeelGebruikt * t,
    vrijResultaat: e.vrijResultaat * t,
    belasting: e.belasting * t,
    werkelijk: e.werkelijk === null ? null : e.werkelijk * t,
    werkelijkBruto: e.werkelijkBruto === null ? null : e.werkelijkBruto * t,
  };
}
var Sr = 0.01,
  Cr = 5e-7,
  wr = new Set([
    `box1R1`,
    `box1R2`,
    `box1R3`,
    `ahkPct`,
    `box2R1`,
    `box2R2`,
    `box3Bank`,
    `box3Overige`,
    `box3Schulden`,
    `box3Rate`,
    `mkb`,
  ]);
function tarieven2027Standaard() {
  let e = IB[2027];
  return {
    box1R1: e.box1.r1,
    box1B1: e.box1.b1,
    box1R2: e.box1.r2,
    box1B2: e.box1.b2,
    box1R3: e.box1.r3,
    ahkMax: e.ahk.max,
    ahkStart: e.ahk.start,
    ahkPct: e.ahk.pct,
    akMax: e.ak.max,
    box2R1: e.box2.r1,
    box2B1: e.box2.b1,
    box2R2: e.box2.r2,
    box3Hfv: e.box3.hfv,
    box3Bank: e.box3.bank,
    box3Overige: e.box3.overige,
    box3Schulden: e.box3.schulden,
    box3Rate: e.box3.rate,
    box3Schuldendrempel: e.box3.schuldendrempel,
    zelfstandigenaftrek: e.onderneming.zelfstandigenaftrek,
    mkb: e.onderneming.mkb,
  };
}
function tarieven2027Kabinet() {
  return tarieven2027Standaard();
}
function tarieven2027Basis() {
  return tarieven2027Standaard();
}
function tarieven2027Voor(e) {
  return e === `wet` ? tarieven2027Standaard() : tarieven2027Kabinet();
}
function tarief2027Gewijzigd(e, t, n = tarieven2027Basis()) {
  let r = wr.has(e) ? Cr : Sr;
  return Math.abs(t - n[e]) > r;
}
function tarieven2027Gewijzigd(e) {
  let t = tarieven2027Basis();
  return Object.keys(t).some((n) => tarief2027Gewijzigd(n, e[n], t));
}
function jr(e, t) {
  return Math.abs(e - t) <= Sr ? t : e;
}
function Mr(e, t) {
  return Math.abs(e - t) <= Cr ? t : e;
}
function tarieven2027Eigen(e) {
  if (!tarieven2027Gewijzigd(e)) return IB[2027];
  let t = IB[2027],
    n = Mr(e.box1R1, t.box1.r1),
    r = jr(e.box1B1, t.box1.b1),
    i = Mr(e.box1R2, t.box1.r2),
    a = Math.max(jr(e.box1B2, t.box1.b2), r + 1),
    o = Mr(e.box1R3, t.box1.r3),
    s = jr(e.ahkMax, t.ahk.max),
    c = jr(e.ahkStart, t.ahk.start),
    l = Mr(e.ahkPct, t.ahk.pct),
    u = t.ahk.zero,
    d = t.ahk.pctAow;
  if (s !== t.ahk.max || c !== t.ahk.start || l !== t.ahk.pct) {
    u = l > 0 ? c + s / l : t.ahk.zero;
    let e = u - c;
    d = e > 0 ? t.ahk.maxAow / e : t.ahk.pctAow;
  }
  let f = jr(e.akMax, t.ak.max),
    p = f - t.ak.max,
    m = t.ak.max === 0 ? 0 : p * (t.ak.maxAow / t.ak.max);
  return {
    ...t,
    box1: {
      ...t.box1,
      r1: n,
      b1: r,
      r2: i,
      b2: a,
      r3: o,
      r1Aow: t.box1.r1Aow + (n - t.box1.r1),
    },
    ahk: {
      ...t.ahk,
      max: s,
      start: c,
      pct: l,
      zero: u,
      pctAow: d,
    },
    ak: {
      ...t.ak,
      max: f,
      a2: t.ak.a2 + p,
      maxAow: t.ak.maxAow + m,
      a2Aow: t.ak.a2Aow + m,
    },
    box2: {
      ...t.box2,
      r1: Mr(e.box2R1, t.box2.r1),
      b1: jr(e.box2B1, t.box2.b1),
      r2: Mr(e.box2R2, t.box2.r2),
    },
    box3: {
      ...t.box3,
      hfv: jr(e.box3Hfv, t.box3.hfv),
      bank: Mr(e.box3Bank, t.box3.bank),
      overige: Mr(e.box3Overige, t.box3.overige),
      schulden: Mr(e.box3Schulden, t.box3.schulden),
      rate: Mr(e.box3Rate, t.box3.rate),
      schuldendrempel: jr(e.box3Schuldendrempel, t.box3.schuldendrempel),
    },
    onderneming: {
      ...t.onderneming,
      zelfstandigenaftrek: jr(
        e.zelfstandigenaftrek,
        t.onderneming.zelfstandigenaftrek,
      ),
      mkb: Mr(e.mkb, t.onderneming.mkb),
    },
  };
}
function tarievenVoorJaar(e, t) {
  return e === 2027 ? tarieven2027Eigen(t) : IB[e];
}
var TOESLAG = {};
function kotTabelFactor(e, t, n) {
  let r = KOT[e],
    i = Math.max(0, t),
    a = r.find((e) => i <= e[0]) ?? r[r.length - 1];
  return n ? a[2] : a[1];
}
function Br(e, t, n, r) {
  if (t === 2025 && e.huurA && e.huurB && e.huurTaak !== void 0) {
    if (n <= e.huurIjk[r]) return e.huurBasis[r];
    let t = e.huurA[r] * n * n + e.huurB[r] * n + e.huurTaak;
    return Math.max(e.huurBasis[r], t);
  }
  return e.huurBasis[r];
}
function berekenToeslagen(e, t, n, r) {
  let i = TOESLAG[e.year],
    a = r && !e.geenToeslagpartner ? 1 : 0,
    o = [],
    s = 0;
  if (!e.leeftijd18) o.push(`Zorgtoeslag: geen recht onder 18.`);
  else if (t > i.zorgInk[a]) o.push(`Zorgtoeslag: toetsingsinkomen te hoog.`);
  else if (n > i.zorgVerm[a]) o.push(`Zorgtoeslag: vermogen te hoog.`);
  else {
    let n = Math.max(0, t - i.zorgDrempel),
      r = i.zorgNormPct[a] * i.zorgDrempel + i.zorgAfbouw * n,
      o = i.zorgStandaard * (a === 1 ? 2 : 1);
    ((s = Math.max(0, o - r)),
      a === 1 && e.zorgPartnerOnverzekerd && (s *= 0.5));
  }
  let c = 0,
    l = Math.max(0, Math.min(8, Math.round(e.kgbKinderen))),
    u = Math.max(0, Math.min(l, Math.round(e.kgbKind12 ?? 0))),
    d = Math.max(0, Math.min(l - u, Math.round(e.kgbKind16 ?? 0)));
  if (!(l <= 0)) {
    if (n > i.kgbVerm[a]) o.push(`Kindgebonden budget: vermogen te hoog.`);
    else {
      let e =
          l * i.kgbKind + (a === 0 ? i.kgbAlo : 0) + u * i.kgb12 + d * i.kgb16,
        n = Math.max(0, t - i.kgbStart[a]);
      c = Math.max(0, e - n * i.kgbAfbouw);
    }
  }
  let f = 0;
  if (e.huurMaand > 0) {
    let r = 1 + a + Math.max(0, e.medebewoners),
      s = i.huurVerm * (1 + a + Math.max(0, e.medebewoners)),
      c = +(r >= 2),
      l = r >= 3,
      u = e.bewoners21 > 0,
      d = Math.max(0, t + Math.max(0, e.huurInkomenMede ?? 0));
    if (n > s) o.push(`Huurtoeslag: vermogen te hoog.`);
    else {
      let t =
          e.year === 2025
            ? Math.min(Math.max(0, e.huurService ?? 0), i.huurServiceMax)
            : 0,
        n = u ? i.huurMax : i.huurMaxJong,
        r = Math.min(e.huurMaand + t, n),
        a = Br(i, e.year, d, c);
      if (r <= a) o.push(`Huurtoeslag: huur niet boven de basishuur.`);
      else {
        let t = i.huurKwal,
          n = l ? i.huurAftop[1] : i.huurAftop[0],
          o = Math.max(0, Math.min(r, t) - a),
          s = 0,
          p = 0;
        u &&
          (r > t && (s = 0.65 * (Math.min(r, n) - t)),
          r > n && (p = 0.4 * (r - n)));
        let m = 0;
        e.year !== 2025 &&
          d > i.huurIjk[c] &&
          (m = ((d - i.huurIjk[c]) * i.huurAfbouw[c]) / 12);
        let h = Math.max(0, o + s + p - m);
        f = Math.floor(h) * 12;
      }
    }
  }
  let p = 0;
  if (e.kotKosten > 0 && e.kotUren > 0) {
    let n = Math.max(1, Math.round(e.kotKinderen) || 1),
      r = e.kotSoort ?? `dag`,
      a = e.kotUurtarief > 0 ? e.kotUurtarief : i.kotUur[r],
      o = Math.min(12, Math.max(1, Math.round(e.kotMaanden ?? 12))),
      s = Math.min(e.kotUren, i.kotUrenMaand * o * n),
      c = Math.min(e.kotKosten, a * s),
      l = kotTabelFactor(e.year, t, !1),
      u = kotTabelFactor(e.year, t, !0);
    if (n === 1) p = l * c;
    else {
      let t = e.kotUrenEerste ?? 0,
        r = t > 0 ? Math.min(s, t) : s / n,
        i = s > 0 ? r / s : 1 / n;
      p = l * c * i + u * c * (1 - i);
    }
  }
  return {
    zorg: Math.round(s),
    huur: Math.round(f),
    kgb: Math.round(c),
    kot: Math.round(p),
    totaal: Math.round(s + f + c + p),
    redenen: o,
  };
}
function nieuweBuitenlandRegel() {
  return {
    soort: `loon`,
    land: ``,
    bruto: 0,
    belasting: 0,
    methode: `vrijstelling`,
  };
}
function nieuweVerhuurdeWoning() {
  return {
    woz: 0,
    canon: 0,
    kaleHuurMaand: 0,
    duurzaam: !0,
    huurbescherming: !0,
    tijdelijk: !1,
    gelieerdNietMarktconform: !1,
    werkelijkeWaarde: null,
    gebruikWerkelijke: !1,
  };
}
var standaardInvoer = (e = 2025) => ({
  year: e,
  aow: `below`,
  aowMaand: 0,
  bornBefore1946: !1,
  fiscalePartner: !1,
  alleenstaandeOudere: !1,
  iack: !1,
  jonggehandicapten: !1,
  loon: 0,
  loonheffing: 0,
  uitkeringPensioen: 0,
  uitkeringHeffing: 0,
  winst: 0,
  urencriterium: !1,
  starter: !1,
  hasEigenWoning: !1,
  wozWaarde: 0,
  hypotheekrente: 0,
  erfpachtCanon: 0,
  giftenPeriodiek: 0,
  giftenOverig: 0,
  zorgkosten: 0,
  partneralimentatie: 0,
  box2Inkomen: 0,
  bankSpaar: 0,
  bankBuitenland: 0,
  premieVveNotaris: 0,
  premieDepots: 0,
  vveAandeel: 0,
  notarisDerdengeld: 0,
  contant: 0,
  groenSpaar: 0,
  beleggingen: 0,
  crypto: 0,
  groenBeleg: 0,
  tweedeWoning: 0,
  tweedeWoningCanon: 0,
  tweedeWoningErfpachtRecht: !1,
  overigeBezittingen: 0,
  box3Schulden: 0,
  vorderingen: 0,
  vorderingPartner: !1,
  vorderingKind: !1,
  vorderingLangstlevende: !1,
  schenkingPapier: 0,
  schenkingPartner: !1,
  schenkingKind: !1,
  schenkingLangstlevende: !1,
  verhuurdeWoningen: [],
  overigOnroerend: 0,
  overigOnroerendCanon: 0,
  kapitaalverzekering: 0,
  periodiekeUitkeringen: 0,
  vruchtgebruik: 0,
  onverdeeldeBoedel: 0,
  overigOverig: 0,
  schuldConsumptief: 0,
  schuldHypotheek2e: 0,
  schuldBelegging: 0,
  studieschuld: 0,
  duoOmzetbaarGift: !1,
  schuldErfbelasting: 0,
  schuldSchenkingPapier: 0,
  schuldSchenkingPartner: !1,
  schuldSchenkingKind: !1,
  schuldSchenkingLangstlevende: !1,
  schuldToeslagen: 0,
  schuldRcBv: 0,
  schuldOnderling: 0,
  schuldOnderlingPartner: !1,
  schuldOnderlingKind: !1,
  schuldOnderlingLangstlevende: !1,
  wrRenteOnderling: null,
  wrRente: null,
  wrDividend: null,
  belegWaarde1jan: null,
  belegStortingen: null,
  belegOnttrekkingen: null,
  belegWaarde31dec: null,
  wozVoorgaand: null,
  woningWaarde1jan: null,
  woningWaarde31dec: null,
  woningVerbeteringWOZ: null,
  kaleHuur: null,
  overigDirect: null,
  overigWaarde: null,
  wrRenteSchulden: null,
  wrGroen: null,
  eigenGebruik: !1,
  eigenGebruikDagen: 365,
  eigenGebruikModus: `forfait`,
  eigenGebruikBedrag: null,
  dividendbelasting: 0,
  voorlopigeAanslag: 0,
  restantPga: 0,
  shareWoning: 50,
  shareBox2: 50,
  shareBox3: 50,
  sharePga: 50,
  box3AandeelA: 50,
  heelJaarPartner: !1,
  bAow: `below`,
  bAowMaand: 0,
  bBornBefore1946: !1,
  bJonggehandicapten: !1,
  bLoon: 0,
  bLoonheffing: 0,
  bUitkering: 0,
  bUitkeringHeffing: 0,
  bWinst: 0,
  bUrencriterium: !1,
  bStarter: !1,
  woonpositie: `binnenlands`,
  woonlandgroep: `eu`,
  wereldinkomen: 0,
  nlOnderworpen: 0,
  inkomensverklaring: !1,
  buitenlandBruto: 0,
  buitenlandBelasting: 0,
  buitenlandMethode: `vrijstelling`,
  buitenlandSoort: `loon`,
  buitenlandRegels: [],
  partieleBuitenland: !1,
  box3Wereldvermogen: !1,
  migratie: `geen`,
  migratieDatum: ``,
  inkomenInwoner: null,
  inkomenNietInwoner: null,
  geenToeslagpartner: !1,
  zorgPartnerOnverzekerd: !1,
  vermogenKinderen: 0,
  leeftijd18: !0,
  kgbKinderen: 0,
  kgbKind12: 0,
  kgbKind16: 0,
  huurMaand: 0,
  huurService: 0,
  huurInkomenMede: 0,
  bewoners21: 1,
  medebewoners: 0,
  kotKosten: 0,
  kotUren: 0,
  kotKinderen: 0,
  kotUurtarief: 0,
  kotSoort: `dag`,
  kotMaanden: 12,
  kotUrenEerste: 0,
  toeslagenMeenemen: !1,
});
function heeftFiscalePartner(e) {
  return e.migratie === `geen` ? e.fiscalePartner : e.heelJaarPartner;
}
function qr(e) {
  return e % 4 == 0 && (e % 100 != 0 || e % 400 == 0) ? 366 : 365;
}
function migratieFractie(e) {
  if (e.migratie === `geen` || !e.migratieDatum) return 1;
  let t = e.year,
    n = /^(\d{4})-(\d{2})-(\d{2})$/.exec(e.migratieDatum);
  if (!n) return 1;
  let r = Number(n[1]),
    i = Number(n[2]),
    a = Number(n[3]);
  if (r !== t) return 1;
  let o = Date.UTC(r, i - 1, a),
    s = new Date(o);
  if (
    s.getUTCFullYear() !== r ||
    s.getUTCMonth() !== i - 1 ||
    s.getUTCDate() !== a
  )
    return 1;
  let c = qr(t),
    l = Date.UTC(t, 0, 1),
    u = Date.UTC(t, 11, 31),
    d = e.migratie === `immigratie` ? (u - o) / 864e5 + 1 : (o - l) / 864e5 + 1;
  return Math.min(1, Math.max(0, d / c));
}
function Yr(e) {
  return e.buitenlandRegels && e.buitenlandRegels.length > 0
    ? e.buitenlandRegels.filter((e) => e.bruto > 0 || e.belasting > 0)
    : e.buitenlandBruto > 0 || e.buitenlandBelasting > 0
      ? [
          {
            soort: e.buitenlandSoort,
            land: ``,
            bruto: e.buitenlandBruto,
            belasting: e.buitenlandBelasting,
            methode: e.buitenlandMethode,
          },
        ]
      : [];
}
function buitenlandTotaal(e) {
  let t = Yr(e);
  return {
    bruto: t.reduce((e, t) => e + t.bruto, 0),
    belasting: t.reduce((e, t) => e + t.belasting, 0),
    methode: t[0]?.methode ?? e.buitenlandMethode,
  };
}
function kbbToets(e) {
  if (e.woonpositie === `binnenlands`)
    return {
      kbb: !1,
      ratio: 0,
      apply: !1,
    };
  let t = buitenlandTotaal(e).bruto,
    n = Math.max(1, e.wereldinkomen || e.nlOnderworpen + t),
    r = e.nlOnderworpen / n,
    i = e.woonlandgroep === `eu`;
  return {
    kbb:
      e.woonpositie === `kbb` ||
      (i && (r >= 0.9 || (e.inkomensverklaring && t === 0))),
    ratio: r,
    apply: !0,
  };
}
function Qr(e) {
  if (!e.hasEigenWoning || e.wozWaarde <= 0) return 0;
  let t = hr(e.wozWaarde, e.year) - e.hypotheekrente - (e.erfpachtCanon ?? 0);
  return t > 0 ? t - t * ibTarieven(e.year).woning.hillen : t;
}
function $r(e) {
  let t = ibTarieven(e.year),
    n = e.winst,
    r = heeftFiscalePartner(e) ? e.bWinst : 0,
    i = Math.max(
      0,
      e.loon +
        e.uitkeringPensioen +
        n +
        (heeftFiscalePartner(e) ? e.bLoon + e.bUitkering + r : 0) +
        Qr(e),
    ),
    a = Math.max(t.giften.minDrempel, t.giften.pct * i),
    o = Math.min(Math.max(0, e.giftenOverig - a), i * t.giften.maxPct),
    s = Math.max(0, e.zorgkosten - gr(i, e.year));
  return e.giftenPeriodiek + o + s + e.partneralimentatie + e.restantPga;
}
function ei(e, t) {
  return t === `A`
    ? {
        ...e,
        fiscalePartner: !1,
        alleenstaandeOudere: !1,
        hasEigenWoning: !1,
        wozWaarde: 0,
        hypotheekrente: 0,
        giftenPeriodiek: 0,
        giftenOverig: 0,
        zorgkosten: 0,
        partneralimentatie: 0,
        restantPga: 0,
        box2Inkomen: 0,
        bankSpaar: 0,
        premieVveNotaris: 0,
        contant: 0,
        groenSpaar: 0,
        beleggingen: 0,
        groenBeleg: 0,
        tweedeWoning: 0,
        overigeBezittingen: 0,
        box3Schulden: 0,
      }
    : {
        ...standaardInvoer(e.year),
        year: e.year,
        aow: e.bAow,
        aowMaand: e.bAowMaand,
        bornBefore1946: e.bBornBefore1946,
        jonggehandicapten: e.bJonggehandicapten,
        loon: e.bLoon,
        loonheffing: e.bLoonheffing,
        uitkeringPensioen: e.bUitkering,
        uitkeringHeffing: e.bUitkeringHeffing,
        winst: e.bWinst,
        urencriterium: e.bUrencriterium,
        starter: e.bStarter,
        iack: !1,
        fiscalePartner: !1,
      };
}
function ti(e) {
  let t = buitenlandTotaal(e);
  return (e.woonpositie === `binnenlands` && t.bruto <= 0) || t.bruto <= 0
    ? {}
    : t.methode === `vrijstelling`
      ? {
          extraBox1: t.bruto,
          vrijstellingBox1: !0,
        }
      : t.methode === `credit`
        ? {
            extraBox1: t.bruto,
            foreignMethode: `credit`,
            foreignPaid: t.belasting,
          }
        : {
            extraBox1: t.bruto,
            foreignMethode: `volledig`,
          };
}
function ni(e) {
  let t = migratieFractie(e);
  return e.migratie === `geen`
    ? {
        creditFraction: 1,
        zvwFraction: 1,
      }
    : {
        creditFraction: t,
        zvwFraction: t,
      };
}
function ri(e) {
  let t = heeftFiscalePartner(e);
  return {
    ...e,
    fiscalePartner: t,
    partieleBuitenland: e.partieleBuitenland && !e.box3Wereldvermogen,
  };
}
function berekenMetPartner(e, t) {
  let n = box3Grondslag(ri(e)),
    r = Qr(e),
    i = $r(e),
    a = migratieFractie(e),
    o = kbbToets(e),
    s = o.apply && !o.kbb,
    c = ti(e),
    l = ni(e),
    u = e.loon + (e.winst > 0 ? e.winst : 0),
    d = e.bLoon + (e.bWinst > 0 ? e.bWinst : 0),
    f = e.iack && u <= d,
    p = e.iack && d < u,
    m =
      e.migratie !== `geen` && !e.heelJaarPartner
        ? e.box3AandeelA / 100
        : t.box3 / 100,
    h = {
      skipWoning: !0,
      skipBox3: !0,
      forcedNettoWoning: r * (t.woning / 100),
      forcedBox2: e.box2Inkomen * (t.box2 / 100),
      forcedBox3: n,
      forcedBox3Share: m,
      forcedPga: i * (t.pga / 100),
      iack: f,
      alleenstaandeOudere: !1,
      geenKortingen: s,
      dividendShare: t.box2 / 100,
      ...c,
      ...l,
    },
    g = {
      skipWoning: !0,
      skipBox3: !0,
      forcedNettoWoning: r * (1 - t.woning / 100),
      forcedBox2: e.box2Inkomen * (1 - t.box2 / 100),
      forcedBox3: n,
      forcedBox3Share: 1 - m,
      forcedPga: i * (1 - t.pga / 100),
      iack: p,
      alleenstaandeOudere: !1,
      geenKortingen: s,
      dividendShare: 1 - t.box2 / 100,
      creditFraction: a,
      zvwFraction: a,
    },
    _ = ei(e, `A`);
  e.migratie !== `geen` &&
    e.inkomenInwoner !== null &&
    (_.loon = e.inkomenInwoner);
  let v = ei(e, `B`);
  return (
    (v.dividendbelasting = e.dividendbelasting),
    {
      a: berekenPersoon(_, h),
      b: berekenPersoon(v, g),
    }
  );
}
function optimaliseerVerdeling(e) {
  let t = {
      woning: e.shareWoning,
      box2: e.shareBox2,
      box3: e.shareBox3,
      pga: e.sharePga,
    },
    n = 1 / 0,
    r = berekenMetPartner(e, {
      woning: 50,
      box2: 50,
      box3: 50,
      pga: 50,
    }),
    i = r.a.saldo + r.b.saldo;
  for (let r = 0; r <= 100; r += 10)
    for (let i = 0; i <= 100; i += 10)
      for (let a = 0; a <= 100; a += 10)
        for (let o = 0; o <= 100; o += 10) {
          let s = berekenMetPartner(e, {
              woning: r,
              box2: i,
              box3: a,
              pga: o,
            }),
            c = s.a.saldo + s.b.saldo;
          c < n - 0.01 &&
            ((n = c),
            (t = {
              woning: r,
              box2: i,
              box3: a,
              pga: o,
            }));
        }
  return {
    ...t,
    voordeel: afronden(i - n),
  };
}
function berekenHuishouden(e) {
  let t = migratieFractie(e),
    n = kbbToets(e),
    r = heeftFiscalePartner(e),
    i = box3Grondslag(ri(e)),
    a = Math.max(0, i.G) + e.vermogenKinderen;
  if (!r) {
    let r = ti(e),
      i = ni(e),
      o = {
        ...e,
      },
      s = e.migratie !== `geen` && e.inkomenInwoner === null && t < 1;
    s
      ? ((o.loon = e.loon * t),
        (o.uitkeringPensioen = e.uitkeringPensioen * t),
        (o.winst = e.winst * t))
      : e.inkomenInwoner !== null &&
        e.migratie !== `geen` &&
        (o.loon = e.inkomenInwoner);
    let c = berekenPersoon(o, {
        iack: e.iack,
        alleenstaandeOudere: e.alleenstaandeOudere && !e.fiscalePartner,
        geenKortingen: n.apply && !n.kbb,
        ...r,
        ...i,
        ...(s
          ? {
              zvwFraction: 1,
            }
          : {}),
      }),
      l = e.toeslagenMeenemen
        ? berekenToeslagen(e, c.verzamelinkomen, Math.max(0, a), !1)
        : {
            zorg: 0,
            huur: 0,
            kgb: 0,
            kot: 0,
            totaal: 0,
            redenen: [],
          };
    return {
      ...c,
      heeftPartner: !1,
      partnerSaldo: 0,
      huishoudenSaldo: c.saldo,
      kbbRatio: n.ratio,
      kbb: n.kbb,
      migratieFractie: t,
      toeslagZorg: l.zorg,
      toeslagHuur: l.huur,
      toeslagKgb: l.kgb,
      toeslagKot: l.kot,
      toeslagTotaal: l.totaal,
      toeslagRedenen: l.redenen,
      liquiditeit: afronden(-c.saldo + l.totaal),
      partnerResult: null,
    };
  }
  let o = berekenMetPartner(e, {
      woning: e.shareWoning,
      box2: e.shareBox2,
      box3: e.shareBox3,
      pga: e.sharePga,
    }),
    s = e.toeslagenMeenemen
      ? berekenToeslagen(
          e,
          o.a.verzamelinkomen + o.b.verzamelinkomen,
          Math.max(0, a),
          !0,
        )
      : {
          zorg: 0,
          huur: 0,
          kgb: 0,
          kot: 0,
          totaal: 0,
          redenen: [],
        },
    c = afronden(o.a.saldo + o.b.saldo);
  return {
    ...o.a,
    heeftPartner: !0,
    partnerSaldo: o.b.saldo,
    huishoudenSaldo: c,
    partnerResult: o.b,
    kbbRatio: n.ratio,
    kbb: n.kbb,
    migratieFractie: t,
    toeslagZorg: s.zorg,
    toeslagHuur: s.huur,
    toeslagKgb: s.kgb,
    toeslagKot: s.kot,
    toeslagTotaal: s.totaal,
    toeslagRedenen: s.redenen,
    liquiditeit: afronden(-c + s.totaal),
  };
}
function bereken(e, t) {
  return e.year !== 2027 || !t
    ? berekenHuishouden(e)
    : metTarieven(2027, tarieven2027Eigen(t), () => berekenHuishouden(e));
}
function saldoLabel(e) {
  return e < -0.5
    ? {
        label: `Terug te ontvangen`,
        amount: Math.abs(e),
        refund: !0,
        pay: !1,
      }
    : e > 0.5
      ? {
          label: `Te betalen`,
          amount: e,
          refund: !1,
          pay: !0,
        }
      : {
          label: `Nihil`,
          amount: 0,
          refund: !1,
          pay: !1,
        };
}
function isLeeg(e) {
  let t =
      e.box1Income === 0 &&
      e.box2Income === 0 &&
      e.box3Income === 0 &&
      e.withheld === 0 &&
      e.belastbareWinst === 0,
    n =
      !e.partnerResult ||
      (e.partnerResult.box1Income === 0 &&
        e.partnerResult.box2Income === 0 &&
        e.partnerResult.box3Income === 0 &&
        e.partnerResult.withheld === 0 &&
        e.partnerResult.belastbareWinst === 0);
  return t && n && e.buitenlandVrijstelling === 0;
}
const KOT = {};
/** Laad tarieven per jaar (inhoud van data/<jaar>.json). */
export function laadTarieven(perJaar) {
  for (const [jaar, d] of Object.entries(perJaar)) {
    IB[jaar] = d.inkomstenbelasting;
    AOW_MAANDTARIEF[jaar] = d.aowMaandtarieven;
    TOESLAG[jaar] = d.toeslagen;
    KOT[jaar] = d.kinderopvangTabel.map(([grens, a, b]) => [
      grens === null ? Infinity : grens,
      a,
      b,
    ]);
  }
}
export {
  IB,
  bereken,
  standaardInvoer,
  box3Detail,
  saldoLabel,
  isLeeg,
  tarieven2027Kabinet,
  leegwaarderatio,
  verhuurdeWoningWaarde,
  tarieven2027Standaard,
  tarieven2027Voor,
  tarieven2027Eigen,
  tarieven2027Gewijzigd,
  tarief2027Gewijzigd,
  tarievenVoorJaar,
  optimaliseerVerdeling,
  buitenlandTotaal,
  migratieFractie,
  kbbToets,
  nieuweVerhuurdeWoning,
  nieuweBuitenlandRegel,
  heeftFiscalePartner,
};
