// Welke stappen en velden de app toont. Labels en uitleg komen uit de vorige versie van de app.
// Een stap telt alleen mee in de berekening als hij in "Wat geldt voor jou?" is aangevinkt.
// type: bedrag | bedragLeeg (leeg = niet opgegeven) | janee | aantal | keuze | maand | datum | verdeling

const eur = (n) => new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);

export const STAPPEN = [
  {
    id: 'werk', titel: 'Werk, uitkering of pensioen', vraag: 'Loon, een uitkering of pensioen', icoon: 'werk',
    intro: 'Vul de bedragen van je jaaropgaaf in. Loonheffing is wat je werkgever of uitkeringsinstantie al heeft ingehouden.',
    velden: [
      { key: 'loon', label: 'Bruto loon', hint: 'Kolom 14 op de jaaropgaaf, inclusief vakantiegeld en bijtelling.', type: 'bedrag' },
      { key: 'loonheffing', label: 'Ingehouden loonheffing', hint: 'Kolom 15. Dit verrekenen we met de eindheffing.', type: 'bedrag' },
      { key: 'uitkeringPensioen', label: 'Uitkering of pensioen', hint: 'AOW, WIA, WW of pensioen. Telt niet mee voor de arbeidskorting.', type: 'bedrag' },
      { key: 'uitkeringHeffing', label: 'Heffing op uitkering', type: 'bedrag' },
      { key: 'jonggehandicapten', label: 'Jonggehandicaptenkorting', hint: 'Als je recht hebt op een Wajong-uitkering. Niet combineren met ouderenkorting.', type: 'janee' },
    ],
  },
  {
    id: 'aow', titel: 'AOW-leeftijd', vraag: 'Je hebt de AOW-leeftijd bereikt, of bereikt die dit jaar', icoon: 'aow',
    velden: [
      { id: 'aowStatus', label: 'Wanneer bereikte je de AOW-leeftijd?', type: 'keuze',
        hint: (c) => `In ${c.jaar} is de AOW-leeftijd ${c.tarieven.aowLeeftijd}. Dan geen AOW-premie, wel Anw en Wlz.`,
        opties: [['voor', 'Vóór 1 januari'], ['dit', (c) => `In de loop van ${c.jaar}`]],
        get: (w) => (w.aow === 'above' ? 'voor' : w.aowMaand >= 1 ? 'dit' : ''),
        set: (v, w) => (v === 'voor' ? { aow: 'above', aowMaand: 0 } : { aow: 'below', aowMaand: Math.max(1, w.aowMaand || 1) }),
        keys: ['aow', 'aowMaand'] },
      { key: 'aowMaand', label: 'Maand waarin de AOW-leeftijd ingaat', type: 'maand', toon: (w) => w.aow !== 'above' && w.aowMaand >= 1,
        hint: 'In het jaar waarin de AOW-leeftijd ingaat geldt een maandtarief voor schijf 1. AOW-premie alleen over de maanden ervoor. Anw en Wlz lopen door.' },
      { key: 'bornBefore1946', label: 'Geboren vóór 1 januari 1946', hint: 'Dan loopt de eerste schijf iets langer.', type: 'janee', toon: (w) => w.aow === 'above' || w.aowMaand >= 1 },
      { key: 'alleenstaandeOudere', label: 'Alleenstaande AOW', hint: 'Recht op de alleenstaande-ouderenkorting.', type: 'janee', toon: (w, g) => (w.aow === 'above' || w.aowMaand >= 1) && !g.has('partner') },
    ],
  },
  {
    id: 'onderneming', titel: 'Eigen onderneming', vraag: 'Winst uit een eenmanszaak, vof, maatschap of als zzp’er', icoon: 'onderneming',
    intro: 'Winst uit een eenmanszaak, vof of maatschap, vóór ondernemersaftrek.',
    velden: [
      { key: 'winst', label: 'Winst vóór ondernemersaftrek', hint: 'Negatief mag: een verlies. De mkb-vrijstelling verkleint dat verlies.', type: 'bedrag', negatief: true },
      { key: 'urencriterium', label: 'Ik voldoe aan het urencriterium (1.225 uur)', hint: 'Nodig voor zelfstandigenaftrek en startersaftrek.', type: 'janee', set: (v) => (v ? { urencriterium: true } : { urencriterium: false, starter: false }) },
      { key: 'starter', label: 'Starter: recht op startersaftrek dit jaar', hint: 'Maximaal drie keer in de eerste vijf jaar.', type: 'janee', toon: (w) => w.urencriterium },
    ],
  },
  {
    id: 'woning', titel: 'Koopwoning', vraag: 'Je woont in een eigen koopwoning', icoon: 'woning', zet: { hasEigenWoning: true },
    intro: 'Eigenwoningforfait minus hypotheekrente, met Hillen-aftrek.',
    velden: [
      { key: 'wozWaarde', label: 'WOZ-waarde eigen woning', hint: 'Waardepeildatum 1 januari van het jaar ervoor.', type: 'bedrag' },
      { key: 'hypotheekrente', label: 'Aftrekbare hypotheekrente + kosten', hint: 'Rente en kosten van de eigenwoningschuld.', type: 'bedrag' },
      { key: 'erfpachtCanon', label: 'Jaarlijkse erfpacht-, opstal- of beklemmingscanon', hint: 'Periodieke canon eigen woning is aftrekbaar (art. 3.120). Afkoopsom ineens niet via deze regel.', type: 'bedrag' },
    ],
  },
  {
    id: 'vermogen', titel: 'Spaargeld en beleggingen', vraag: 'Spaargeld, beleggingen, een tweede huis of schulden (box 3)', icoon: 'vermogen',
    intro: 'Stand op 1 januari. Het heffingsvrij vermogen verlaagt de grondslag evenredig; het forfait wordt over het hele vermogen berekend.',
    groepen: [
      { titel: 'Bank en spaargeld', open: true, velden: [
        { key: 'bankSpaar', label: 'Bank- en spaartegoeden NL', type: 'bedrag' },
        { key: 'bankBuitenland', label: 'Bank- en spaartegoeden buitenland', type: 'bedrag' },
        { key: 'contant', label: 'Contant geld en cadeaubonnen', hint: (c) => `Bruto; vrijstelling ${eur(c.tarieven.box3.contantVrij * c.personen)} rekenen wij.`, type: 'bedrag' },
        { key: 'groenSpaar', label: 'Groene spaartegoeden (erkend)', type: 'bedrag' },
        { key: 'premieDepots', label: 'Premiedepots', type: 'bedrag' },
        { key: 'vveAandeel', label: 'Aandeel reservefonds VvE', type: 'bedrag' },
        { key: 'notarisDerdengeld', label: 'Geld op derdenrekening notaris / gerechtsdeurwaarder', type: 'bedrag' },
      ] },
      { titel: 'Beleggingen', velden: [
        { key: 'beleggingen', label: 'Aandelen, obligaties, fondsen, opties', hint: 'Geen aanmerkelijk belang (dat is box 2).', type: 'bedrag' },
        { key: 'crypto', label: 'Cryptovaluta', type: 'bedrag' },
        { key: 'groenBeleg', label: 'Groene beleggingen (erkend)', hint: (c) => `Vrijstelling ${eur(c.tarieven.box3.groenVrij * c.personen)}, eerst op beleggingen.`, type: 'bedrag' },
      ] },
      { titel: 'Overige bezittingen', velden: [
        { key: 'kapitaalverzekering', label: 'Kapitaalverzekering, niet-vrijgesteld deel', type: 'bedrag' },
        { key: 'periodiekeUitkeringen', label: 'Rechten op periodieke uitkeringen buiten box 1', type: 'bedrag' },
        { key: 'vruchtgebruik', label: 'Vruchtgebruik / blote eigendom (waarde)', type: 'bedrag' },
        { key: 'onverdeeldeBoedel', label: 'Onverdeelde boedel — jouw aandeel', type: 'bedrag' },
        { key: 'overigOverig', label: 'Overig (lot, crowdfunding, nabetaling toeslag)', type: 'bedrag' },
      ] },
      { titel: 'Tweede woning en vastgoed', velden: [
        { kop: 'Tweede woning eigen gebruik' },
        { key: 'tweedeWoning', label: 'WOZ (of WEV buitenland)', type: 'bedrag' },
        { key: 'tweedeWoningCanon', label: 'Jaarlijkse canon die jij verschuldigd bent', hint: 'Vuistregel Belastingdienst: 17 × jaarcannon van de WOZ af. Geen taxatie.', type: 'bedrag' },
        { key: 'tweedeWoningErfpachtRecht', label: 'Ik heb alleen het erfpachtrecht', hint: 'Zelfde vuistregel: WOZ − 17 × jaarcannon.', type: 'janee' },
        { lijst: 'verhuurdeWoningen' },
        { kop: 'Overige onroerende zaken' },
        { key: 'overigOnroerend', label: 'WOZ of WEV', type: 'bedrag' },
        { key: 'overigOnroerendCanon', label: 'Jaarlijkse canon', type: 'bedrag' },
      ] },
      { titel: 'Vorderingen en schenkingen', velden: [
        { key: 'vorderingen', label: 'Overige vorderingen / uitgeleend geld', type: 'bedrag' },
        { key: 'vorderingPartner', label: 'Onderling met fiscale partner', type: 'janee', toon: (w) => w.vorderingen > 0 },
        { key: 'vorderingKind', label: 'Onderling ouder ↔ minderjarig kind', type: 'janee', toon: (w) => w.vorderingen > 0 },
        { key: 'vorderingLangstlevende', label: 'Niet-opeisbare vordering wettelijke verdeling / langstlevende', type: 'janee', toon: (w) => w.vorderingen > 0 },
        { key: 'schenkingPapier', label: 'Schenking op papier (vordering op schenker)', type: 'bedrag' },
        { key: 'schenkingPartner', label: 'Onderling met fiscale partner', type: 'janee', toon: (w) => w.schenkingPapier > 0 },
        { key: 'schenkingKind', label: 'Onderling ouder ↔ minderjarig kind', type: 'janee', toon: (w) => w.schenkingPapier > 0 },
        { key: 'schenkingLangstlevende', label: 'Niet-opeisbaar / langstlevende', type: 'janee', toon: (w) => w.schenkingPapier > 0 },
      ] },
      { titel: 'Schulden', velden: [
        { key: 'schuldConsumptief', label: 'Consumptief / auto / vakantie / roodstand', type: 'bedrag' },
        { key: 'schuldHypotheek2e', label: 'Hypotheek of lening 2e woning / box 3-vastgoed', type: 'bedrag' },
        { key: 'schuldBelegging', label: 'Beleggingslening', type: 'bedrag' },
        { key: 'studieschuld', label: 'Studieschuld DUO / levenlanglerenkrediet', type: 'bedrag' },
        { key: 'duoOmzetbaarGift', label: 'Nog omzetbaar in gift', hint: 'Dan hoort de studieschuld niet in box 3.', type: 'janee', toon: (w) => w.studieschuld > 0 },
        { key: 'schuldErfbelasting', label: 'Erfbelasting openstaand', type: 'bedrag' },
        { key: 'schuldSchenkingPapier', label: 'Schuld schenking op papier', type: 'bedrag' },
        { key: 'schuldSchenkingPartner', label: 'Schenkingsschuld onderling met partner', type: 'janee', toon: (w) => w.schuldSchenkingPapier > 0 },
        { key: 'schuldSchenkingKind', label: 'Schenkingsschuld ouder ↔ minderjarig kind', type: 'janee', toon: (w) => w.schuldSchenkingPapier > 0 },
        { key: 'schuldSchenkingLangstlevende', label: 'Niet-opeisbaar / langstlevende', type: 'janee', toon: (w) => w.schuldSchenkingPapier > 0 },
        { key: 'schuldToeslagen', label: 'Terug te betalen toeslagen', type: 'bedrag' },
        { key: 'schuldRcBv', label: 'Rekening-courant eigen BV', hint: 'Onder € 17.500 niet opgeven; daarboven het hele bedrag.', type: 'bedrag' },
        { key: 'schuldOnderling', label: 'Onderlinge schuld partner / minderjarig kind', type: 'bedrag' },
        { key: 'schuldOnderlingPartner', label: 'Onderlinge schuld met fiscale partner', type: 'janee', toon: (w) => w.schuldOnderling > 0 },
        { key: 'schuldOnderlingKind', label: 'Onderlinge schuld ouder ↔ minderjarig kind', type: 'janee', toon: (w) => w.schuldOnderling > 0 },
        { key: 'schuldOnderlingLangstlevende', label: 'Niet-opeisbaar / langstlevende', type: 'janee', toon: (w) => w.schuldOnderling > 0 },
      ] },
      { titel: 'Werkelijk rendement (tegenbewijs, optioneel)', intro: 'Alleen nodig als je denkt lager uit te komen dan het forfait. Het werkelijk rendement gaat over héél je box 3-vermogen, zonder heffingsvrij vermogen. Kosten zijn niet aftrekbaar. Laat leeg wat je niet weet.', velden: [
        { kop: 'Banktegoeden — direct' },
        { key: 'wrRente', label: 'Ontvangen rente', hint: 'Bruto, vóór bronbelasting. Rente op een gedefiscaliseerde onderlinge lening hoort hier niet.', type: 'bedragLeeg' },
        { kop: 'Beleggingen', tekst: 'Ongerealiseerde winst telt mee. Transactiekosten niet aftrekbaar.' },
        { key: 'wrDividend', label: 'Dividend / coupon', hint: 'Bruto. Ingehouden dividendbelasting vul je bij Box 2/voorheffing, niet hier.', type: 'bedragLeeg' },
        { key: 'belegWaarde1jan', label: 'Waarde 1 januari', type: 'bedragLeeg' },
        { key: 'belegStortingen', label: 'Stortingen / aankopen in het jaar', type: 'bedragLeeg' },
        { key: 'belegOnttrekkingen', label: 'Onttrekkingen / verkopen (verkoopopbrengst)', type: 'bedragLeeg' },
        { key: 'belegWaarde31dec', label: 'Waarde 31 december', type: 'bedragLeeg' },
        { kop: 'Tweede woning / box 3-vastgoed', tekst: 'Vul de volle WOZ/WEV in, niet de LWR-waarde.' },
        { key: 'wozVoorgaand', label: 'WOZ voorgaand jaar', hint: 'Voor 2026-forfait eigen gebruik: WOZ peildatum 1 jan van het jaar ervoor.', type: 'bedragLeeg' },
        { key: 'woningWaarde1jan', label: 'WOZ of WEV 1 januari', type: 'bedragLeeg' },
        { key: 'woningWaarde31dec', label: 'WOZ of WEV 31 december', type: 'bedragLeeg' },
        { key: 'woningVerbeteringWOZ', label: 'Gemelde verbetering die de WOZ verhoogde', type: 'bedragLeeg' },
        { key: 'kaleHuur', label: 'Ontvangen kale huur', hint: 'Geen servicekosten.', type: 'bedragLeeg' },
        { key: 'eigenGebruik', label: 'Deels of geheel zelf beschikbaar / eigen gebruik', hint: 'In 2025 is bijtelling eigen gebruik 0.', type: 'janee' },
        { key: 'eigenGebruikDagen', label: 'Dagen beschikbaar', hint: 'Ook dagen dat je er niet was tellen als beschikbaar. Onderhoud is niet aftrekbaar.', type: 'aantal', max: 366, toon: (w) => w.eigenGebruik },
        { key: 'eigenGebruikModus', label: 'Forfait 5,06% × WOZ voorgaand jaar', hint: 'Uit = economische huurwaarde (eigen bedrag).', type: 'janee', toon: (w) => w.eigenGebruik,
          get: (w) => w.eigenGebruikModus === 'forfait', set: (v) => ({ eigenGebruikModus: v ? 'forfait' : 'bedrag' }) },
        { key: 'eigenGebruikBedrag', label: 'Economische huurwaarde', type: 'bedragLeeg', toon: (w) => w.eigenGebruik && w.eigenGebruikModus !== 'forfait' },
        { kop: 'Overige bezittingen' },
        { key: 'overigDirect', label: 'Ontvangen rente/vergoeding', type: 'bedragLeeg' },
        { key: 'overigWaarde', label: 'Waardeverandering', type: 'bedragLeeg', negatief: true },
        { kop: 'Groene producten (erkend)' },
        { key: 'wrGroen', label: 'Werkelijk rendement groene producten', hint: 'Vrijstelling groen werkt pro rata op de waarde 1 januari, ook bij tegenbewijs.', type: 'bedragLeeg', negatief: true },
        { kop: 'Box 3-schulden' },
        { key: 'wrRenteSchulden', label: 'Betaalde rente op box 3-schulden', hint: 'Geen schulddrempel. Hypotheek eigen woning hoort hier niet (box 1). Rente op een gedefiscaliseerde onderlinge lening telt niet mee.', type: 'bedragLeeg' },
      ] },
    ],
  },
  {
    id: 'box2', titel: 'Aanmerkelijk belang', vraag: 'Je hebt 5% of meer van een bv (box 2)', icoon: 'box2',
    intro: (c) => `Aanmerkelijk belang ${c.jaar}: ${pct(c.tarieven.box2.r1)} tot ${eur(c.tarieven.box2.b1)}, daarna ${pct(c.tarieven.box2.r2)}.`,
    velden: [
      { key: 'box2Inkomen', label: 'Dividend of vervreemdingsvoordeel', hint: 'Reguliere voordelen en vervreemdingsvoordelen uit aanmerkelijk belang.', type: 'bedrag' },
      { key: 'dividendbelasting', label: 'Ingehouden dividendbelasting', hint: 'Wordt verrekend met de eindheffing.', type: 'bedrag' },
    ],
  },
  {
    id: 'aftrek', titel: 'Zorgkosten, giften of alimentatie', vraag: 'Zorgkosten, giften of betaalde partneralimentatie', icoon: 'aftrek',
    velden: [
      { key: 'zorgkosten', label: 'Zorgkosten', hint: 'Vereenvoudigde drempel: 1,65% van het drempelinkomen, minstens € 153. De officiële tabel is inkomensafhankelijk en wijkt af bij partners/AOW. Specifieke zorgkosten hebben extra voorwaarden.', type: 'bedrag' },
      { key: 'giftenPeriodiek', label: 'Periodieke giften', hint: 'Schriftelijke schenking voor minstens vijf jaar, volledig aftrekbaar.', type: 'bedrag' },
      { key: 'giftenOverig', label: 'Overige giften', hint: 'Drempel 1% van het drempelinkomen (minstens € 60), max 10%.', type: 'bedrag' },
      { key: 'partneralimentatie', label: 'Partneralimentatie', type: 'bedrag' },
    ],
  },
  {
    id: 'kinderen', titel: 'Kind jonger dan 12', vraag: 'Je hebt een kind jonger dan 12 en werkt', icoon: 'kind', zet: { iack: true },
    intro: (c) => (c.gekozen.has('partner')
      ? 'Kind jonger dan 12 (combinatiekorting). IACK gaat naar de partner met het laagste arbeidsinkomen. Nooit allebei.'
      : 'Kind jonger dan 12, jij hebt het laagste arbeidsinkomen. Inkomensafhankelijke combinatiekorting.'),
    velden: [],
  },
  {
    id: 'partner', titel: 'Fiscale partner', vraag: 'Je had een fiscale partner', icoon: 'partner', zet: { fiscalePartner: true },
    intro: 'Fiscale partner: verdeling van woning, box 2, box 3 en persoonsgebonden aftrek (art. 2.17). Loon, uitkering en winst blijven bij wie ze verdient. Verdubbelt de box 3-vrijstelling.',
    velden: [
      { kop: 'Inkomen van je partner' },
      { key: 'bLoon', label: 'Bruto loon partner', type: 'bedrag' },
      { key: 'bLoonheffing', label: 'Loonheffing partner', type: 'bedrag' },
      { key: 'bUitkering', label: 'Uitkering/pensioen partner', type: 'bedrag' },
      { key: 'bUitkeringHeffing', label: 'Heffing uitkering partner', type: 'bedrag' },
      { key: 'bWinst', label: 'Winst onderneming partner', type: 'bedrag', negatief: true },
      { key: 'bUrencriterium', label: 'Urencriterium partner', type: 'janee', toon: (w) => w.bWinst !== 0 },
      { key: 'bStarter', label: 'Starter partner', type: 'janee', toon: (w) => w.bWinst !== 0 && w.bUrencriterium },
      { kop: 'Over je partner' },
      { id: 'bAowStatus', label: 'AOW-leeftijd partner', type: 'keuze',
        opties: [['', 'Nog niet'], ['voor', 'Vóór 1 januari'], ['dit', (c) => `In de loop van ${c.jaar}`]],
        get: (w) => (w.bAow === 'above' ? 'voor' : w.bAowMaand >= 1 ? 'dit' : ''),
        set: (v, w) => (v === 'voor' ? { bAow: 'above', bAowMaand: 0 } : v === 'dit' ? { bAow: 'below', bAowMaand: Math.max(1, w.bAowMaand || 1) } : { bAow: 'below', bAowMaand: 0 }),
        keys: ['bAow', 'bAowMaand'] },
      { key: 'bAowMaand', label: 'Maand waarin de AOW-leeftijd van je partner ingaat', hint: 'Eigen maandtarief schijf 1. AOW-premie alleen over de maanden ervoor. Anw en Wlz lopen door.', type: 'maand', toon: (w) => w.bAow !== 'above' && w.bAowMaand >= 1 },
      { key: 'bBornBefore1946', label: 'Partner geboren vóór 1 januari 1946', type: 'janee', toon: (w) => w.bAow === 'above' || w.bAowMaand >= 1 },
      { key: 'bJonggehandicapten', label: 'Jonggehandicaptenkorting partner', type: 'janee' },
      { kop: 'Verdeling (aandeel voor jou)', tekst: 'Combinatiekorting gaat automatisch naar wie het laagste arbeidsinkomen heeft — nooit allebei.' },
      { key: 'shareWoning', label: 'Saldo eigen woning', type: 'verdeling' },
      { key: 'shareBox2', label: 'Box 2', type: 'verdeling' },
      { id: 'shareBox3', label: 'Box 3', type: 'verdeling',
        get: (w, g) => (migratieZonderHeelJaar(w, g) ? w.box3AandeelA : w.shareBox3),
        set: (v, w, g) => (migratieZonderHeelJaar(w, g) ? { box3AandeelA: v } : { shareBox3: v }), keys: ['shareBox3', 'box3AandeelA'],
        hint: (c) => (migratieZonderHeelJaar(c.waarden, c.gekozen) ? 'In een migratiejaar is box 3 niet vrij verdeelbaar — slider volgt eigendom, tenzij je heel jaar partner kiest.' : '') },
      { key: 'sharePga', label: 'Persoonsgebonden aftrek', type: 'verdeling' },
      { key: 'restantPga', label: 'Restant PGA vorige jaren', type: 'bedrag' },
      { actie: 'verdeling' },
    ],
  },
  {
    id: 'toeslagen', titel: 'Toeslagen', vraag: 'Indicatie van zorgtoeslag, huurtoeslag, kindgebonden budget of kinderopvangtoeslag', icoon: 'toeslagen', zet: { toeslagenMeenemen: true },
    intro: 'Indicatie toeslagen — Dienst Toeslagen, niet de IB-aanslag. Aanvragen of wijzigen via Mijn toeslagen.',
    velden: [
      { key: 'leeftijd18', label: '18 jaar of ouder (zorgtoeslag)', type: 'janee' },
      { key: 'geenToeslagpartner', label: 'Geen toeslagpartner', hint: 'Standaard gelijk aan fiscale partner. Zet aan als je niet het hele jaar toeslagpartner was.', type: 'janee', toon: (w, g) => g.has('partner') },
      { key: 'zorgPartnerOnverzekerd', label: 'Toeslagpartner heeft geen Nederlandse zorgverzekering', hint: 'Dan de helft van de zorgtoeslag (Dienst Toeslagen).', type: 'janee', toon: (w, g) => g.has('partner') && !w.geenToeslagpartner },
      { key: 'vermogenKinderen', label: 'Vermogen minderjarige kinderen', type: 'bedrag' },
      { kop: 'Kindgebonden budget' },
      { key: 'kgbKinderen', label: 'Aantal kinderen (KGB, onder 18)', type: 'aantal', max: 20 },
      { key: 'kgbKind12', label: 'Daarvan 12 t/m 15 jaar', type: 'aantal', max: 20, toon: (w) => w.kgbKinderen > 0 },
      { key: 'kgbKind16', label: 'Daarvan 16 of 17 jaar', type: 'aantal', max: 20, toon: (w) => w.kgbKinderen > 0 },
      { kop: 'Huurtoeslag' },
      { key: 'huurMaand', label: 'Kale huur per maand', type: 'bedrag' },
      { key: 'huurService', label: (c) => (c.jaar === 2026 ? 'Servicekosten per maand (vanaf 2026 niet in de rekenhuur)' : 'Servicekosten per maand (max 4 × € 12)'), type: 'bedrag', toon: (w) => w.huurMaand > 0 },
      { key: 'bewoners21', label: 'Bewoners 21+', type: 'aantal', max: 20, toon: (w) => w.huurMaand > 0 },
      { key: 'medebewoners', label: 'Medebewoners', type: 'aantal', max: 20, toon: (w) => w.huurMaand > 0 },
      { key: 'huurInkomenMede', label: 'Toetsingsinkomen medebewoners', hint: 'Telt bij de huurtoeslag. Kind tot 23: alleen boven de vrijstelling.', type: 'bedrag', toon: (w) => w.huurMaand > 0 && w.medebewoners > 0 },
      { kop: 'Kinderopvangtoeslag' },
      { key: 'kotKosten', label: 'Kosten kinderopvang per jaar', type: 'bedrag' },
      { key: 'kotUren', label: 'Uren opvang (totaal)', type: 'aantal', max: 100000, toon: (w) => w.kotKosten > 0 },
      { key: 'kotUrenEerste', label: 'Uren eerste kind (meeste uren)', type: 'aantal', max: 100000, toon: (w) => w.kotKosten > 0 && w.kotKinderen > 1 },
      { key: 'kotKinderen', label: 'Kinderen opvang', type: 'aantal', max: 20, toon: (w) => w.kotKosten > 0 },
      { key: 'kotSoort', label: 'Soort opvang', type: 'keuze', opties: [['dag', 'Dagopvang'], ['bso', 'Buitenschoolse opvang'], ['gastouder', 'Gastouder']], toon: (w) => w.kotKosten > 0 },
      { key: 'kotMaanden', label: 'Maanden opvang (max 230 uur/maand)', type: 'aantal', max: 12, toon: (w) => w.kotKosten > 0 },
      { tekst: 'Zorgtoeslag, kindgebonden budget en KOT volgen de toeslagenkaart. Huurtoeslag 2025: officiële inkomensparabool. 2026: staffel 100 / 65 / 40% plus inkomenscorrectie. Max 230 uur per kind per maand.' },
    ],
  },
  {
    id: 'buitenland', titel: 'Buitenland', vraag: 'Je woonde in het buitenland of had buitenlands inkomen', icoon: 'buitenland',
    intro: '90%-toets KBB en max. drie inkomensregels. Geen verdragsdatabank, geen conserverende aanslag.',
    velden: [
      { key: 'woonpositie', label: 'Belastingplicht', type: 'keuze', opties: [['binnenlands', 'Binnenlands belastingplichtig'], ['buitenlands', 'Buitenlands belastingplichtig'], ['kbb', 'Kwalificerend buitenlands (KBB)']] },
      { key: 'woonlandgroep', label: 'Woonland EU/EER/Zwitserland/BES', type: 'janee', toon: (w) => w.woonpositie !== 'binnenlands', get: (w) => w.woonlandgroep === 'eu', set: (v) => ({ woonlandgroep: v ? 'eu' : 'overig' }) },
      { key: 'nlOnderworpen', label: 'In Nederland onderworpen inkomen', type: 'bedrag', toon: (w) => w.woonpositie !== 'binnenlands' },
      { key: 'wereldinkomen', label: 'Wereldinkomen (NL-maatstaf)', hint: 'Indicatie: som van inkomens in deze app plus buitenlandregels.', type: 'bedrag', toon: (w) => w.woonpositie !== 'binnenlands' },
      { key: 'inkomensverklaring', label: 'Inkomensverklaring woonland beschikbaar', type: 'janee', toon: (w) => w.woonpositie !== 'binnenlands' },
      { lijst: 'buitenlandRegels' },
      { key: 'box3Wereldvermogen', label: 'Wereldvermogen in box 3', hint: 'Standaard uit: alleen NL-onroerend + rechten daarop. Aanvinken telt het hele vermogen.', type: 'janee', toon: (w) => w.woonpositie !== 'binnenlands' },
      { key: 'partieleBuitenland', label: 'Overgangsrecht partiële buitenlandse plicht (expat, max t/m 2026)', hint: 'Keuze is per 2025 afgeschaft voor nieuwe gevallen; alleen overgangsrecht. Box 2/3 alsof buitenlands.', type: 'janee' },
    ],
  },
  {
    id: 'migratie', titel: 'Verhuisd naar of uit Nederland', vraag: 'Je bent dit jaar naar Nederland gekomen of vertrokken', icoon: 'migratie',
    intro: 'Migratiejaar = M-aangifte. Officieel via Mijn Belastingdienst, kop ‘deel van het jaar buiten Nederland’. Deze split is een hulpmiddel.',
    velden: [
      { key: 'migratie', label: 'Wat gebeurde er?', type: 'keuze', opties: [['immigratie', 'Naar Nederland gekomen (immigratie)'], ['emigratie', 'Uit Nederland vertrokken (emigratie)']], leeg: 'geen' },
      { key: 'migratieDatum', label: 'Datum vestiging / vertrek', type: 'datum', toon: (w) => w.migratie !== 'geen' },
      { tekst: 'Ruwe splitsing naar dagen als je hieronder niets invult.', toon: (w) => w.migratie !== 'geen' },
      { key: 'inkomenInwoner', label: 'Inkomen terwijl inwoner', type: 'bedragLeeg', toon: (w) => w.migratie !== 'geen' },
      { key: 'inkomenNietInwoner', label: 'NL-bron terwijl niet-inwoner', type: 'bedragLeeg', toon: (w) => w.migratie !== 'geen' },
      { key: 'heelJaarPartner', label: 'Heel jaar fiscaal partner gekozen', hint: 'Anders geen vrije box 3-verdeling in een migratiejaar.', type: 'janee', toon: (w, g) => w.migratie !== 'geen' && g.has('partner') },
      { tekst: 'Emigratie vóór 2 januari kan box 3 anders laten lopen. We rekenen standaard met peildatum 1 januari als je dan inwoner was.', toon: (w) => w.migratie === 'emigratie' },
    ],
  },
  {
    id: 'voorlopig', titel: 'Voorlopige aanslag', vraag: 'Je hebt dit jaar al een voorlopige aanslag betaald', icoon: 'voorlopig',
    velden: [{ key: 'voorlopigeAanslag', label: 'Betaalde voorlopige aanslag', hint: 'Wat je dit jaar al aan de Belastingdienst hebt overgemaakt.', type: 'bedrag' }],
  },
];

export const LIJSTEN = {
  verhuurdeWoningen: {
    titel: 'Verhuurde woning', toevoegen: '+ Verhuurde woning', max: 10,
    tekst: 'Leegwaarderatio alleen bij duurzame verhuur mét huurbescherming. Kale huur, geen service.',
    velden: [
      { key: 'woz', label: 'WOZ', type: 'bedrag' },
      { key: 'canon', label: 'Jaarlijkse canon', type: 'bedrag' },
      { key: 'kaleHuurMaand', label: 'Kale huur per maand', type: 'bedrag' },
      { key: 'duurzaam', label: 'Duurzaam verhuurd op 1 januari', type: 'janee' },
      { key: 'huurbescherming', label: 'Huurder heeft huurbescherming', type: 'janee' },
      { key: 'tijdelijk', label: 'Tijdelijke verhuur', hint: 'Geen leegwaarderatio: 100% WOZ.', type: 'janee' },
      { key: 'gelieerdNietMarktconform', label: 'Verhuur aan familie, eigen BV of gelieerde tegen niet-marktconforme huur', hint: 'Geen leegwaarderatio: 100% WOZ.', type: 'janee' },
      { key: 'werkelijkeWaarde', label: 'Werkelijke waarde in verhuurde staat', hint: 'Optioneel. Als het ≥ 10% afwijkt van de LWR-waarde kun je die kiezen.', type: 'bedragLeeg' },
      { key: 'gebruikWerkelijke', label: 'Gebruik werkelijke waarde i.p.v. LWR', hint: 'Alleen als het verschil minstens 10% is. Default uit.', type: 'janee', toon: (w) => w.werkelijkeWaarde != null },
    ],
  },
  buitenlandRegels: {
    titel: 'Buitenlands inkomen', toevoegen: '+ Inkomensregel', max: 3,
    velden: [
      { key: 'soort', label: 'Soort', type: 'keuze', select: true, opties: [['loon', 'Loon'], ['pensioen', 'Pensioen/uitkering'], ['onderneming', 'Onderneming'], ['onroerend', 'Onroerend'], ['vermogen', 'Vermogen'], ['overig', 'Overig']] },
      { key: 'land', label: 'Land', type: 'tekst' },
      { key: 'bruto', label: 'Brutobedrag', type: 'bedrag' },
      { key: 'belasting', label: 'Daar betaalde belasting', type: 'bedrag' },
      { key: 'methode', label: 'Methode', type: 'keuze', select: true, opties: [['vrijstelling', 'Vrijstelling + progressievoorbehoud'], ['credit', 'Verrekening (credit)'], ['volledig', 'Volledig belasten (geen verdrag)']] },
    ],
  },
};

export const TARIEVEN_2027 = [
  { titel: 'Box 1', velden: [['box1R1', 'Schijf 1 tarief', 'rate'], ['box1B1', 'Schijf 1 grens', 'euro'], ['box1R2', 'Schijf 2 tarief', 'rate'], ['box1B2', 'Schijf 2 grens', 'euro'], ['box1R3', 'Schijf 3 tarief', 'rate']] },
  { titel: 'Heffingskortingen · voorlopig (tabelcorrectiefactor 59,8%), tot de officiële tabel van Financiën', velden: [['ahkMax', 'Algemene heffingskorting max', 'euro'], ['ahkStart', 'Algemene heffingskorting afbouwgrens', 'euro'], ['ahkPct', 'Algemene heffingskorting afbouw', 'rate'], ['akMax', 'Arbeidskorting max', 'euro']] },
  { titel: 'Box 2 · verlaging tijdelijk 2027–2030; schijfgrens € 69.607 nog te controleren', velden: [['box2R1', 'Tarief schijf 1', 'rate'], ['box2B1', 'Schijfgrens', 'euro'], ['box2R2', 'Tarief schijf 2', 'rate']] },
  { titel: 'Box 3', velden: [['box3Hfv', 'Heffingsvrij vermogen', 'euro'], ['box3Bank', 'Forfait spaargeld', 'rate'], ['box3Overige', 'Forfait overige bezittingen', 'rate'], ['box3Schulden', 'Forfait schulden', 'rate'], ['box3Rate', 'Tarief', 'rate'], ['box3Schuldendrempel', 'Schuldendrempel', 'euro']] },
  { titel: 'Onderneming', velden: [['zelfstandigenaftrek', 'Zelfstandigenaftrek', 'euro'], ['mkb', 'Mkb-winstvrijstelling', 'rate']] },
];

function pct(r) { return new Intl.NumberFormat('nl-NL', { style: 'percent', maximumFractionDigits: 2 }).format(r); }
export function migratieZonderHeelJaar(w, g) { return g.has('migratie') && w.migratie !== 'geen' && !w.heelJaarPartner; }

/** Alle velden van een stap (ook in groepen), plat. */
export function veldenVan(stap) {
  return stap.groepen ? stap.groepen.flatMap((g) => g.velden) : stap.velden;
}
/** Invoersleutels die een veld beschrijft. */
export function sleutelsVan(v) { return v.keys ?? (v.key ? [v.key] : []); }
