// De 40 rekencontroles uit de vorige app (aangifte-tool-v16), letterlijk overgenomen; alleen namen van engine-functies aangepast.
import {
  standaardInvoer,
  box3Detail,
  tarieven2027Standaard,
  tarieven2027Kabinet,
  nieuweVerhuurdeWoning,
  IB,
  bereken,
  kbbToets,
  leegwaarderatio,
  verhuurdeWoningWaarde,
} from "../js/engine.js";
var na = [
    {
      id: `A`,
      label: `2026 loon 0 — AHK onbenut`,
      input: standaardInvoer(2026),
      expect: [
        {
          field: `ahk`,
          get: (e) => e.ahk,
          value: 3115,
          tol: 0.5,
        },
        {
          field: `inkomstenbelasting`,
          get: (e) => e.inkomstenbelasting,
          value: 0,
          tol: 0.01,
        },
        {
          field: `unusedCredits`,
          get: (e) => e.unusedCredits,
          value: 3115,
          tol: 0.5,
        },
        {
          field: `saldo`,
          get: (e) => e.saldo,
          value: 0,
          tol: 0.01,
        },
      ],
    },
    {
      id: `B`,
      label: `2026 loon 45.000`,
      input: {
        ...standaardInvoer(2026),
        loon: 45e3,
      },
      expect: [
        {
          field: `arbeidskorting`,
          get: (e) => e.arbeidskorting,
          value: 5673.5225,
          tol: 0.05,
        },
        {
          field: `box1Income`,
          get: (e) => e.box1Income,
          value: 45e3,
          tol: 0.05,
        },
      ],
    },
    {
      id: `C`,
      label: `2026 box 3 spaar 150.000 (BD-voorbeeld)`,
      input: {
        ...standaardInvoer(2026),
        bankSpaar: 15e4,
      },
      expect: [
        {
          field: `box3Rendementsgrondslag`,
          get: (e) => e.box3Rendementsgrondslag,
          value: 15e4,
          tol: 0.5,
        },
        {
          field: `box3Grondslag`,
          get: (e) => e.box3Grondslag,
          value: 90643,
          tol: 0.5,
        },
        {
          field: `box3Forfait`,
          get: (e) => e.box3Forfait,
          value: 1160.23,
          tol: 0.05,
        },
        {
          field: `box3Tax`,
          get: (e) => e.box3Tax,
          value: 417.68,
          tol: 0.5,
        },
      ],
    },
    {
      id: `D`,
      label: `2025 zzp starter winst 40.000`,
      input: {
        ...standaardInvoer(2025),
        winst: 4e4,
        urencriterium: !0,
        starter: !0,
      },
      expect: [
        {
          field: `ondernemersaftrek`,
          get: (e) => e.ondernemersaftrek,
          value: 4593,
          tol: 0.5,
        },
        {
          field: `winstNaOndernemersaftrek`,
          get: (e) => e.winstNaOndernemersaftrek,
          value: 35407,
          tol: 0.5,
        },
        {
          field: `mkbVrijstelling`,
          get: (e) => e.mkbVrijstelling,
          value: 4496.69,
          tol: 0.05,
        },
        {
          field: `belastbareWinst`,
          get: (e) => e.belastbareWinst,
          value: 30910.31,
          tol: 0.05,
        },
      ],
    },
    {
      id: `E`,
      label: `2026 zzp uren, geen starter, winst 40.000`,
      input: {
        ...standaardInvoer(2026),
        winst: 4e4,
        urencriterium: !0,
        starter: !1,
      },
      expect: [
        {
          field: `zelfstandigenaftrek`,
          get: (e) => e.zelfstandigenaftrek,
          value: 1200,
          tol: 0.5,
        },
        {
          field: `winstNaOndernemersaftrek`,
          get: (e) => e.winstNaOndernemersaftrek,
          value: 38800,
          tol: 0.5,
        },
        {
          field: `mkbVrijstelling`,
          get: (e) => e.mkbVrijstelling,
          value: 4927.6,
          tol: 0.05,
        },
      ],
    },
  ],
  ra = [
    {
      id: `1`,
      label: `2026 spaar 150.000 → €418`,
      input: {
        ...standaardInvoer(2026),
        bankSpaar: 15e4,
      },
      expect: [
        {
          field: `box3Rendement`,
          get: (e) => e.box3Rendement,
          value: 1920,
          tol: 0.05,
        },
        {
          field: `box3Forfait`,
          get: (e) => e.box3Forfait,
          value: 1160.2304,
          tol: 0.05,
        },
        {
          field: `box3Tax`,
          get: (e) => e.box3Tax,
          value: 417.6829,
          tol: 0.5,
        },
      ],
    },
    {
      id: `2`,
      label: `2026 spaar 100k + beleg 100k → €1.843`,
      input: {
        ...standaardInvoer(2026),
        bankSpaar: 1e5,
        beleggingen: 1e5,
      },
      expect: [
        {
          field: `box3Rendement`,
          get: (e) => e.box3Rendement,
          value: 7280,
          tol: 0.05,
        },
        {
          field: `box3Forfait`,
          get: (e) => e.box3Forfait,
          value: 5119.4052,
          tol: 0.05,
        },
        {
          field: `box3Tax`,
          get: (e) => e.box3Tax,
          value: 1842.9859,
          tol: 0.5,
        },
      ],
    },
    {
      id: `3`,
      label: `2026 partner, 100k/100k → €1.065`,
      input: {
        ...standaardInvoer(2026),
        fiscalePartner: !0,
        bankSpaar: 1e5,
        beleggingen: 1e5,
      },
      expect: [
        {
          field: `box3Heffingsvrij`,
          get: (e) => e.box3Heffingsvrij,
          value: 118714,
          tol: 0.5,
        },
        {
          field: `box3TaxHuishouden`,
          get: (e) => e.box3Tax + (e.partnerResult?.box3Tax ?? 0),
          value: 1065.1717,
          tol: 0.5,
        },
      ],
    },
    {
      id: `4`,
      label: `2026 spaar 20.000 onder HFV`,
      input: {
        ...standaardInvoer(2026),
        bankSpaar: 2e4,
      },
      expect: [
        {
          field: `box3Grondslag`,
          get: (e) => e.box3Grondslag,
          value: 0,
          tol: 0.01,
        },
        {
          field: `box3Tax`,
          get: (e) => e.box3Tax,
          value: 0,
          tol: 0.01,
        },
      ],
    },
    {
      id: `5`,
      label: `2026 beleg 80k + schuld 10k`,
      input: {
        ...standaardInvoer(2026),
        beleggingen: 8e4,
        box3Schulden: 1e4,
      },
      expect: [
        {
          field: `box3AftrekbareSchulden`,
          get: (e) => e.box3AftrekbareSchulden,
          value: 6200,
          tol: 0.5,
        },
        {
          field: `box3Tax`,
          get: (e) => e.box3Tax,
          value: 326.38,
          tol: 1,
        },
      ],
    },
    {
      id: `6`,
      label: `2026 groen beleg 20k onder vrijstelling`,
      input: {
        ...standaardInvoer(2026),
        groenBeleg: 2e4,
      },
      expect: [
        {
          field: `box3Tax`,
          get: (e) => e.box3Tax,
          value: 0,
          tol: 0.01,
        },
        {
          field: `groenKorting`,
          get: (e) => e.groenKorting,
          value: 20,
          tol: 0.05,
        },
      ],
    },
    {
      id: `7`,
      label: `tegenbewijs lager (400)`,
      input: {
        ...standaardInvoer(2026),
        bankSpaar: 15e4,
        wrRente: 400,
      },
      expect: [
        {
          field: `box3Income`,
          get: (e) => e.box3Income,
          value: 400,
          tol: 0.05,
        },
        {
          field: `box3Tax`,
          get: (e) => e.box3Tax,
          value: 144,
          tol: 0.05,
        },
      ],
    },
    {
      id: `8`,
      label: `tegenbewijs hoger dan fictief`,
      input: {
        ...standaardInvoer(2026),
        bankSpaar: 15e4,
        wrRente: 5e3,
      },
      expect: [
        {
          field: `box3Income`,
          get: (e) => e.box3Income,
          value: 1160.23,
          tol: 0.05,
        },
        {
          field: `box3Tax`,
          get: (e) => e.box3Tax,
          value: 417.68,
          tol: 0.5,
        },
      ],
    },
  ];
function ia(e) {
  return e.map((e) => {
    let t = bereken(e.input),
      n = [],
      r = !0;
    for (let i of e.expect) {
      let a = i.get(t, e.input);
      if (typeof i.value == `string` || typeof a == `string`)
        String(a) === String(i.value)
          ? n.push(`${i.field}: ${a} ok`)
          : ((r = !1), n.push(`${i.field}: ${a} ≠ ${i.value}`));
      else {
        let e = i.tol ?? 0.5;
        Math.abs(a - i.value) <= e
          ? n.push(`${i.field}: ${a} ok`)
          : ((r = !1), n.push(`${i.field}: ${a} ≠ ${i.value} (±${e})`));
      }
    }
    return {
      id: e.id,
      label: e.label,
      ok: r,
      details: n,
    };
  });
}
function aa() {
  return ia(na);
}
function oa() {
  return ia(ra);
}
var sa = [
  {
    id: `T1`,
    label: `BD 2025 rente 1000 + aandelen −300`,
    input: {
      ...standaardInvoer(2025),
      wrRente: 1e3,
      belegWaarde1jan: 300,
      belegWaarde31dec: 0,
    },
    expect: [
      {
        field: `werkelijkBruto`,
        get: (e, t) => box3Detail(t).werkelijkBruto,
        value: 700,
        tol: 0.05,
      },
      {
        field: `werkelijkGrondslag`,
        get: (e, t) => box3Detail(t).werkelijkGrondslag,
        value: 700,
        tol: 0.05,
      },
    ],
  },
  {
    id: `T2`,
    label: `BD 2025 negatief 800 − 1200`,
    input: {
      ...standaardInvoer(2025),
      wrRente: 800,
      belegWaarde1jan: 1200,
      belegWaarde31dec: 0,
    },
    expect: [
      {
        field: `werkelijkBruto`,
        get: (e, t) => box3Detail(t).werkelijkBruto,
        value: -400,
        tol: 0.05,
      },
      {
        field: `werkelijkGrondslag`,
        get: (e, t) => box3Detail(t).werkelijkGrondslag,
        value: 0,
        tol: 0.05,
      },
    ],
  },
  {
    id: `T3`,
    label: `2026 vakantiewoning forfait eigen gebruik`,
    input: {
      ...standaardInvoer(2026),
      wozVoorgaand: 25e4,
      woningWaarde1jan: 25e4,
      woningWaarde31dec: 255e3,
      kaleHuur: 0,
      wrRenteSchulden: 5e3,
      eigenGebruik: !0,
      eigenGebruikModus: `forfait`,
      eigenGebruikDagen: 365,
    },
    expect: [
      {
        field: `bijtelling`,
        get: (e, t) => box3Detail(t).bijtellingEigenGebruik,
        value: 12650,
        tol: 0.05,
      },
      {
        field: `waardeΔ`,
        get: (e, t) => box3Detail(t).waardeveranderingWoning,
        value: 5e3,
        tol: 0.05,
      },
      {
        field: `werkelijkBruto`,
        get: (e, t) => box3Detail(t).werkelijkBruto,
        value: 12650,
        tol: 0.05,
      },
    ],
  },
  {
    id: `T4`,
    label: `tegenbewijs wint (rente 400 vs spaar 150k)`,
    input: {
      ...standaardInvoer(2026),
      bankSpaar: 15e4,
      wrRente: 400,
    },
    expect: [
      {
        field: `box3Income`,
        get: (e) => e.box3Income,
        value: 400,
        tol: 0.05,
      },
      {
        field: `box3Tax`,
        get: (e) => e.box3Tax,
        value: 144,
        tol: 0.05,
      },
      {
        field: `methode`,
        get: (e) => e.box3Methode,
        value: `werkelijk (voordeliger)`,
      },
    ],
  },
  {
    id: `T5`,
    label: `tegenbewijs verliest (rente 5000)`,
    input: {
      ...standaardInvoer(2026),
      bankSpaar: 15e4,
      wrRente: 5e3,
    },
    expect: [
      {
        field: `box3Income`,
        get: (e) => e.box3Income,
        value: 1160.23,
        tol: 0.05,
      },
      {
        field: `methode`,
        get: (e) => e.box3Methode,
        value: `fictief (werkelijk niet lager)`,
      },
    ],
  },
  {
    id: `T6`,
    label: `beleggingen met storting`,
    input: {
      ...standaardInvoer(2026),
      belegWaarde1jan: 1e4,
      belegStortingen: 5e3,
      belegWaarde31dec: 18e3,
      belegOnttrekkingen: 0,
      wrDividend: 0,
    },
    expect: [
      {
        field: `waardeΔ`,
        get: (e, t) => box3Detail(t).waardeveranderingBeleg,
        value: 3e3,
        tol: 0.05,
      },
    ],
  },
  {
    id: `T7`,
    label: `groen pro rata 2026`,
    input: {
      ...standaardInvoer(2026),
      groenBeleg: 4e4,
      wrGroen: 2e3,
    },
    expect: [
      {
        field: `groenMeetellend`,
        get: (e, t) => box3Detail(t).groenMeetellend,
        value: 664.25,
        tol: 0.05,
      },
    ],
  },
  {
    id: `T8`,
    label: `2025 eigen gebruik 0`,
    input: {
      ...standaardInvoer(2025),
      wozVoorgaand: 25e4,
      woningWaarde1jan: 25e4,
      woningWaarde31dec: 255e3,
      wrRenteSchulden: 5e3,
      eigenGebruik: !0,
      eigenGebruikModus: `forfait`,
      eigenGebruikDagen: 365,
    },
    expect: [
      {
        field: `bijtelling`,
        get: (e, t) => box3Detail(t).bijtellingEigenGebruik,
        value: 0,
        tol: 0.01,
      },
      {
        field: `werkelijkBruto`,
        get: (e, t) => box3Detail(t).werkelijkBruto,
        value: 0,
        tol: 0.05,
      },
    ],
  },
];
function ca() {
  return ia(sa);
}
var la = [
  {
    id: `P2`,
    label: `Box 3 partner 200k spaar 2026`,
    input: {
      ...standaardInvoer(2026),
      fiscalePartner: !0,
      bankSpaar: 2e5,
    },
    expect: [
      {
        field: `box3G`,
        get: (e) => e.box3Rendementsgrondslag,
        value: 2e5,
        tol: 0.5,
      },
      {
        field: `box3S`,
        get: (e) => e.box3Grondslag,
        value: 81286,
        tol: 0.5,
      },
      {
        field: `voordeelA`,
        get: (e) => e.box3Income,
        value: 520.23,
        tol: 0.5,
      },
      {
        field: `voordeelB`,
        get: (e) => e.partnerResult?.box3Income ?? 0,
        value: 520.23,
        tol: 0.5,
      },
    ],
  },
  {
    id: `B1a`,
    label: `KBB 90%`,
    input: {
      ...standaardInvoer(2026),
      woonpositie: `kbb`,
      woonlandgroep: `eu`,
      nlOnderworpen: 45e3,
      wereldinkomen: 5e4,
    },
    expect: [
      {
        field: `ratio`,
        get: (e, t) => kbbToets(t).ratio,
        value: 0.9,
        tol: 0.001,
      },
      {
        field: `kbb`,
        get: (e, t) => +!!kbbToets(t).kbb,
        value: 1,
        tol: 0.01,
      },
    ],
  },
  {
    id: `B1b`,
    label: `KBB uit onder 90%`,
    input: {
      ...standaardInvoer(2026),
      woonpositie: `buitenlands`,
      woonlandgroep: `eu`,
      nlOnderworpen: 45e3,
      wereldinkomen: 6e4,
    },
    expect: [
      {
        field: `ratio`,
        get: (e, t) => kbbToets(t).ratio,
        value: 0.75,
        tol: 0.001,
      },
      {
        field: `kbb`,
        get: (e, t) => +!!kbbToets(t).kbb,
        value: 0,
        tol: 0.01,
      },
      {
        field: `ahk`,
        get: (e) => e.ahk,
        value: 0,
        tol: 0.5,
      },
    ],
  },
  {
    id: `T1z`,
    label: `Zorg 2026 alleenstaand`,
    input: {
      ...standaardInvoer(2026),
      loon: 2e4,
      leeftijd18: !0,
      toeslagenMeenemen: !0,
    },
    expect: [
      {
        field: `zorg`,
        get: (e) => e.toeslagZorg,
        value: 1200,
        tol: 400,
      },
    ],
  },
  {
    id: `T1n`,
    label: `Zorg 2026 inkomen te hoog`,
    input: {
      ...standaardInvoer(2026),
      loon: 5e4,
      leeftijd18: !0,
      toeslagenMeenemen: !0,
    },
    expect: [
      {
        field: `zorg`,
        get: (e) => e.toeslagZorg,
        value: 0,
        tol: 0.5,
      },
    ],
  },
  {
    id: `B2`,
    label: `Vrijstelling progressie 40k + 20k`,
    input: {
      ...standaardInvoer(2026),
      loon: 4e4,
      buitenlandBruto: 2e4,
      buitenlandMethode: `vrijstelling`,
    },
    expect: [
      {
        field: `box1Income`,
        get: (e) => e.box1Income,
        value: 4e4,
        tol: 0.5,
      },
      {
        field: `box1Tax`,
        get: (e) => e.box1Tax,
        value: bereken({
          ...standaardInvoer(2026),
          loon: 4e4,
        }).box1Tax,
        tol: 0.5,
      },
    ],
  },
  {
    id: `M1`,
    label: `Emigratie 1 juli 2026 fractie`,
    input: {
      ...standaardInvoer(2026),
      migratie: `emigratie`,
      migratieDatum: `2026-07-01`,
      loon: 6e4,
    },
    expect: [
      {
        field: `fractie`,
        get: (e) => e.migratieFractie,
        value: 182 / 365,
        tol: 0.01,
      },
    ],
  },
  {
    id: `M2`,
    label: `Immigratie 15 maart 2025 hele dagen UTC`,
    input: {
      ...standaardInvoer(2025),
      migratie: `immigratie`,
      migratieDatum: `2025-03-15`,
      loon: 3e4,
    },
    expect: [
      {
        field: `fractie`,
        get: (e) => e.migratieFractie,
        value: 292 / 365,
        tol: 1e-9,
      },
    ],
  },
  {
    id: `D1`,
    label: `Dividendbelasting per partner naar eigen box 2-deel`,
    input: {
      ...standaardInvoer(2026),
      fiscalePartner: !0,
      loon: 4e4,
      bLoon: 3e4,
      box2Inkomen: 1e4,
      dividendbelasting: 1500,
      shareBox2: 40,
    },
    expect: [
      {
        field: `A`,
        get: (e) => e.withheld,
        value: 600,
        tol: 0.01,
      },
      {
        field: `B`,
        get: (e) => e.partnerResult?.withheld ?? 0,
        value: 900,
        tol: 0.01,
      },
      {
        field: `samen`,
        get: (e, t) =>
          bereken({
            ...t,
            dividendbelasting: 0,
          }).huishoudenSaldo - e.huishoudenSaldo,
        value: 1500,
        tol: 0.02,
      },
    ],
  },
  {
    id: `Z1`,
    label: `Zvw emigratie 1 juli 2026 één keer naar de fractie`,
    input: {
      ...standaardInvoer(2026),
      winst: 6e4,
      urencriterium: !0,
      migratie: `emigratie`,
      migratieDatum: `2026-07-01`,
    },
    expect: [
      {
        field: `zvw`,
        get: (e) => e.zvwBedrag,
        value: 121593 / 100,
        tol: 0.02,
      },
    ],
  },
  {
    id: `W27`,
    label: `2027 door Tweede Kamer aangenomen`,
    input: {
      ...standaardInvoer(2027),
      beleggingen: 15e4,
    },
    expect: [
      {
        field: `hfv`,
        get: (e, t) => bereken(t, tarieven2027Standaard()).box3Heffingsvrij,
        value: 60280,
        tol: 0.5,
      },
      {
        field: `box3Tax`,
        get: (e, t) => bereken(t, tarieven2027Standaard()).box3Tax,
        value: 205746 / 100,
        tol: 0.02,
      },
      {
        field: `schijf1`,
        get: () =>
          bereken(
            {
              ...standaardInvoer(2027),
              loon: 3e4,
            },
            tarieven2027Standaard(),
          ).box1Slices[0]?.rate ?? 0,
        value: 0.3584,
        tol: 1e-5,
      },
      {
        field: `zelfstandigenaftrek`,
        get: () =>
          bereken(
            {
              ...standaardInvoer(2027),
              winst: 2e4,
              urencriterium: !0,
            },
            tarieven2027Standaard(),
          ).zelfstandigenaftrek,
        value: 900,
        tol: 0.5,
      },
    ],
  },
  {
    id: `K27`,
    label: `2027 box 2 23,5/29% en kortingen (voorlopig)`,
    input: {
      ...standaardInvoer(2027),
      beleggingen: 15e4,
    },
    expect: [
      {
        field: `hfv`,
        get: (e, t) => bereken(t, tarieven2027Kabinet()).box3Heffingsvrij,
        value: 60280,
        tol: 0.5,
      },
      {
        field: `box3Tax`,
        get: (e, t) => bereken(t, tarieven2027Kabinet()).box3Tax,
        value: 205746 / 100,
        tol: 0.02,
      },
      {
        field: `schijf1`,
        get: () =>
          bereken(
            {
              ...standaardInvoer(2027),
              loon: 3e4,
            },
            tarieven2027Kabinet(),
          ).box1Slices[0]?.rate ?? 0,
        value: 0.3584,
        tol: 1e-5,
      },
      {
        field: `zelfde`,
        get: (e, t) => e.box3Tax - bereken(t, tarieven2027Standaard()).box3Tax,
        value: 0,
        tol: 0.001,
      },
      {
        field: `box2R1`,
        get: () => tarieven2027Standaard().box2R1,
        value: 0.235,
        tol: 1e-6,
      },
      {
        field: `box2R2`,
        get: () => tarieven2027Standaard().box2R2,
        value: 0.29,
        tol: 1e-6,
      },
      {
        field: `ahk`,
        get: () =>
          bereken({
            ...standaardInvoer(2027),
            loon: 0,
          }).ahk,
        value: 3164,
        tol: 0.5,
      },
      {
        field: `ouderenkorting`,
        get: () => IB[2027].ouderenkorting.max,
        value: 2100,
        tol: 0.5,
      },
    ],
  },
];
function ua() {
  return ia(la);
}
var da = [
  {
    id: `L1`,
    label: `Leegwaarderatio 4% → 90%`,
    input: {
      ...standaardInvoer(2026),
      verhuurdeWoningen: [
        {
          ...nieuweVerhuurdeWoning(),
          woz: 3e5,
          kaleHuurMaand: 1e3,
        },
      ],
    },
    expect: [
      {
        field: `ratio`,
        get: (e, t) => leegwaarderatio(12e3, 3e5),
        value: 0.9,
        tol: 0.001,
      },
      {
        field: `box3Overig`,
        get: (e) => e.box3Overig,
        value: 27e4,
        tol: 0.5,
      },
    ],
  },
  {
    id: `L2`,
    label: `Leegwaarderatio 2,667% → 84%`,
    input: {
      ...standaardInvoer(2026),
      verhuurdeWoningen: [
        {
          ...nieuweVerhuurdeWoning(),
          woz: 3e5,
          kaleHuurMaand: 8e3 / 12,
        },
      ],
    },
    expect: [
      {
        field: `box3Overig`,
        get: (e) => e.box3Overig,
        value: 252e3,
        tol: 0.5,
      },
    ],
  },
  {
    id: `L3`,
    label: `Gelieerd niet-marktconform → 100%`,
    input: {
      ...standaardInvoer(2026),
      verhuurdeWoningen: [
        {
          ...nieuweVerhuurdeWoning(),
          woz: 3e5,
          kaleHuurMaand: 1e3,
          gelieerdNietMarktconform: !0,
        },
      ],
    },
    expect: [
      {
        field: `box3Overig`,
        get: (e) => e.box3Overig,
        value: 3e5,
        tol: 0.5,
      },
    ],
  },
  {
    id: `L4`,
    label: `Erfpacht + LWR BD-voorbeeld`,
    input: {
      ...standaardInvoer(2026),
      verhuurdeWoningen: [
        {
          ...nieuweVerhuurdeWoning(),
          woz: 18e4,
          canon: 300,
          kaleHuurMaand: 450,
        },
      ],
    },
    expect: [
      {
        field: `waarde`,
        get: (e, t) => verhuurdeWoningWaarde(t.verhuurdeWoningen[0]).waarde,
        value: 157410,
        tol: 0.5,
      },
      {
        field: `box3Overig`,
        get: (e) => e.box3Overig,
        value: 157410,
        tol: 0.5,
      },
    ],
  },
  {
    id: `L5`,
    label: `Onderlinge vordering/schuld partner defiscaliseerd`,
    input: {
      ...standaardInvoer(2026),
      fiscalePartner: !0,
      vorderingen: 5e4,
      vorderingPartner: !0,
      schuldOnderling: 5e4,
      schuldOnderlingPartner: !0,
    },
    expect: [
      {
        field: `box3Overig`,
        get: (e) => e.box3Overig,
        value: 0,
        tol: 0.5,
      },
      {
        field: `box3G`,
        get: (e) => e.box3Rendementsgrondslag,
        value: 0,
        tol: 0.5,
      },
      {
        field: `defisc`,
        get: (e) => e.box3Defiscaliseerd,
        value: 1e5,
        tol: 0.5,
      },
    ],
  },
  {
    id: `L6`,
    label: `Schenking op papier meerderjarig kind telt mee`,
    input: {
      ...standaardInvoer(2026),
      schenkingPapier: 5e4,
    },
    expect: [
      {
        field: `box3Overig`,
        get: (e) => e.box3Overig,
        value: 5e4,
        tol: 0.5,
      },
    ],
  },
  {
    id: `L7`,
    label: `Canon box 1 bij eigen woning`,
    input: {
      ...standaardInvoer(2026),
      hasEigenWoning: !0,
      wozWaarde: 4e5,
      hypotheekrente: 800,
      erfpachtCanon: 300,
    },
    expect: [
      {
        field: `ewf`,
        get: (e) => e.eigenwoningforfait,
        value: 1400,
        tol: 0.5,
      },
      {
        field: `hillen`,
        get: (e) => e.hillenAftrek,
        value: 215.601,
        tol: 0.05,
      },
    ],
  },
];
function fa() {
  return ia(da);
}
export const ALLE_CASES = [...na, ...ra, ...sa, ...la, ...da];
export function controleer(cases = ALLE_CASES) {
  return ia(cases);
}
