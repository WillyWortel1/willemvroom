(function () {
  "use strict";

  // Remove any legacy v1 service worker so returning visitors always get Emigreren 2.0
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then(function (regs) {
      regs.forEach(function (reg) {
        if (reg.scope && reg.scope.indexOf("/emigreren") !== -1) {
          reg.unregister().catch(function () {});
        }
      });
    }).catch(function () {});
  }

  var STORAGE_KEY = "wv-emigreren-v2";

  var COUNTRY_TIPS = {
    es: "Spanje: vraag op tijd je NIE-nummer aan en schrijf je na aankomst in bij de gemeente (empadronamiento) voor zorg en bankzaken.",
    pt: "Portugal: regel eerst je Portugese belastingnummer (NIF) en daarna je inschrijving bij de gemeente (CRUE binnen 3 maanden voor EU-burgers).",
    ch: "Zwitserland: schrijf je binnen 14 dagen na aankomst in bij de gemeente (verblijfsvergunning B/L) en sluit binnen 3 maanden een verplichte Zwitserse basiszorgverzekering af.",
    be: "België: meld je binnen 8 werkdagen na aankomst bij de Belgische gemeente voor je verblijfsdocument en kies direct een ziekenfonds (mutualiteit).",
    de: "Duitsland: doe binnen 14 dagen je Anmeldung bij het Bürgeramt; met dat bewijs krijg je automatisch je Steuer-ID en kun je een Duitse bankrekening openen.",
    us: "Verenigde Staten: controleer ruim vooraf welk visum geldt, vraag na aankomst je Social Security Number (SSN) aan en let op de Amerikaanse aangifteplicht (IRS).",
    ae: "VAE (Dubai/Abu Dhabi): regel je residence visa en Emirates ID via werkgever of eigen bedrijf. De VAE kent geen inkomstenbelasting, maar let wel op Nederlandse conserverende aanslagen en een particuliere zorgverzekering.",
    gb: "Verenigd Koninkrijk: sinds de Brexit geldt het vrije verkeer niet meer. Voor wonen, werken of studeren heb je als EU-burger meestal vooraf een visum nodig; een ETA is alleen voor korte bezoeken."
  };

  // Landen per groep; de groep bepaalt automatisch de Bestemming (EU / EER / Zwitserland vs. Buiten de EU)
  var COUNTRY_GROUPS = {
    eu: ["be", "bg", "cy", "dk", "de", "ee", "fi", "fr", "gr", "hu", "ie", "is", "it", "hr", "lv", "li", "lt", "lu", "mt", "no", "at", "pl", "pt", "ro", "si", "sk", "es", "cz", "se", "ch"],
    "non-eu": ["al", "ad", "ba", "xk", "md", "mc", "me", "mk", "ua", "sm", "rs", "tr", "va", "gb", "by", "us", "ae", "other"]
  };

  function countryRegion(code) {
    if (!code) return "";
    if (COUNTRY_GROUPS.eu.indexOf(code) !== -1) return "eu";
    if (COUNTRY_GROUPS["non-eu"].indexOf(code) !== -1) return "non-eu";
    return "";
  }

  function countryLabel(code) {
    if (!elCountry) return "";
    for (var i = 0; i < elCountry.options.length; i++) {
      if (elCountry.options[i].value === code) return elCountry.options[i].text;
    }
    return "";
  }

  // Nederlandse landnaam (met lidwoord waar dat hoort) voor de voorbeeldmails, per landcode uit de landenkiezer
  var COUNTRY_MAIL_NAMES = {
    be: "België", bg: "Bulgarije", cy: "Cyprus", dk: "Denemarken", de: "Duitsland", ee: "Estland",
    fi: "Finland", fr: "Frankrijk", gr: "Griekenland", hu: "Hongarije", ie: "Ierland", is: "IJsland",
    it: "Italië", hr: "Kroatië", lv: "Letland", li: "Liechtenstein", lt: "Litouwen", lu: "Luxemburg",
    mt: "Malta", no: "Noorwegen", at: "Oostenrijk", pl: "Polen", pt: "Portugal", ro: "Roemenië",
    si: "Slovenië", sk: "Slowakije", es: "Spanje", cz: "Tsjechië", se: "Zweden", ch: "Zwitserland",
    al: "Albanië", ad: "Andorra", ba: "Bosnië en Herzegovina", xk: "Kosovo", md: "Moldavië",
    mc: "Monaco", me: "Montenegro", mk: "Noord-Macedonië", ua: "Oekraïne", sm: "San Marino",
    rs: "Servië", tr: "Turkije", va: "Vaticaanstad", gb: "het Verenigd Koninkrijk", by: "Wit-Rusland",
    us: "de Verenigde Staten", ae: "de Verenigde Arabische Emiraten"
  };

  // Bestemming voor de voorbeeldmails: gekozen land uit de landenkiezer; zonder land of bij
  // "Ander land buiten Europa" een zelf ingevuld nieuw adres, anders "het buitenland". Nooit "Nederland".
  function mailDestination() {
    var code = state.country;
    if (code && Object.prototype.hasOwnProperty.call(COUNTRY_MAIL_NAMES, code)) {
      return COUNTRY_MAIL_NAMES[code];
    }
    var custom = (state.profile.newAddr || "").trim();
    if (custom && !/^(nl|nederland|the netherlands|netherlands)$/i.test(custom)) {
      return custom;
    }
    return "het buitenland";
  }

  // Nederlandse postcode netjes schrijven: "6211we" -> "6211 WE" (1 spatie, hoofdletters)
  function formatPostcode(pc) {
    var raw = (pc || "").trim().replace(/\s+/g, " ");
    var compact = raw.replace(/\s+/g, "");
    var m = /^(\d{4})([A-Za-z]{2})$/.exec(compact);
    if (m) return m[1] + " " + m[2].toUpperCase();
    return raw;
  }

  // Oud enkel adresveld ("Straat 12, 1234 AB Plaats") opsplitsen in straat, postcode en plaats
  function splitLegacyAddress(text) {
    var t = (text || "").replace(/\s+/g, " ").trim();
    if (!t) return { street: "", postcode: "", city: "" };
    var m = /^(.*?)[,\s]*\b(\d{4})\s*([A-Za-z]{2})\b[,\s]*(.*)$/.exec(t);
    if (m && m[1].replace(/[,\s]/g, "")) {
      return {
        street: m[1].replace(/[,\s]+$/, "").trim(),
        postcode: m[2] + " " + m[3].toUpperCase(),
        city: m[4].replace(/^[,\s]+/, "").trim()
      };
    }
    var parts = t.split(",").map(function (x) { return x.trim(); }).filter(Boolean);
    if (parts.length >= 2) {
      return { street: parts[0], postcode: "", city: parts.slice(1).join(", ") };
    }
    return { street: t, postcode: "", city: "" };
  }

  function oldAddressParts() {
    var pr = state.profile;
    return {
      street: (pr.oldStreet || "").trim(),
      postcode: formatPostcode(pr.oldPostcode),
      city: (pr.oldCity || "").trim()
    };
  }

  // Oud adres op één regel (voor in een zin of onderwerp): "Kerkstraat 12-A, 6211 WE Maastricht"
  function oldAddressInline() {
    var a = oldAddressParts();
    var pcCity = [a.postcode, a.city].filter(Boolean).join(" ");
    return [a.street, pcCity].filter(Boolean).join(", ");
  }

  // Nieuw adres zoals ingevuld; een per ongeluk ingevuld "Nederland" telt niet als buitenlands adres
  function newAddressText() {
    var v = (state.profile.newAddr || "").trim();
    if (!v || /^(nl|nederland|the netherlands|netherlands)$/i.test(v)) return "";
    return v;
  }

  // Adresblok onder de ondertekening, in Nederlandse adresnotatie:
  //   Oud adres:
  //   Straat en huisnummer
  //   1234 AB Plaats
  //
  //   Nieuw adres:
  //   <nieuw adres>
  function addressBlockLines() {
    var a = oldAddressParts();
    var lines = ["Oud adres:"];
    if (a.street) lines.push(a.street);
    var pcCity = [a.postcode, a.city].filter(Boolean).join(" ");
    if (pcCity) lines.push(pcCity);
    if (lines.length === 1) lines[0] = "Oud adres: [Oud Nederlands adres]";
    var nieuw = newAddressText();
    if (nieuw) {
      lines.push("", "Nieuw adres:");
      nieuw.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (x) {
        lines.push(x);
      });
    }
    return lines;
  }

  // Onbekend land of land dat niet bij de gekozen Bestemming hoort: land leegmaken
  function dropConflictingCountry() {
    if (!state.country) return;
    var cr = countryRegion(state.country);
    if (!cr || cr !== state.region) state.country = "";
  }

  var PHASES = [
    { id: "p1", title: "6 tot 3 maanden vooraf", sub: "Oriëntatie, papieren & grote keuzes", startDays: -180, endDays: -90 },
    { id: "p2", title: "3 tot 1 maand vooraf", sub: "Opzeggen, zorg, bank & vervoer", startDays: -90, endDays: -30 },
    { id: "p3", title: "Laatste 2 weken & vertrek", sub: "Uitschrijven & afronden in Nederland", startDays: -14, endDays: 0 },
    { id: "p4", title: "Eerste 30 dagen na aankomst", sub: "Inschrijven & opstarten in je nieuwe land", startDays: 1, endDays: 30 },
    { id: "p5", title: "Eerste jaar na vertrek", sub: "Belasting, AOW & stemrecht", startDays: 31, endDays: 365 }
  ];

  var TASKS = [
    // Fase 1: 6 tot 3 maanden vooraf
    {
      id: "paspoort-visum",
      phase: "p1",
      title: "Paspoort, verblijfsrecht & apostille checken",
      desc: "Controleer of paspoorten nog ruim geldig zijn en vraag voor niet-EU-landen op tijd je visum of werkvergunning aan. Regel indien nodig meertalige uittreksels of apostille bij de gemeente of rechtbank.",
      sourceLabel: "NederlandWereldwijd",
      sourceUrl: "https://www.nederlandwereldwijd.nl/brp/wanneer-uitschrijven-gemeente",
      offsetDays: -150,
      when: function () { return true; }
    },
    {
      id: "woning-koop",
      phase: "p1",
      title: "Koopwoning verkopen of verhuren regelen",
      desc: "Schakel een makelaar in of vraag je hypotheekverstrekker schriftelijk toestemming voor verhuur. Check ook de fiscale gevolgen voor de eigenwoningregeling en box 3.",
      sourceLabel: "Belastingdienst",
      sourceUrl: "https://www.belastingdienst.nl/wps/wcm/connect/nl/buitenland/content/emigreren-checklist",
      offsetDays: -150,
      when: function (s) { return s.flags.ownHome; }
    },
    {
      id: "belasting-bv",
      phase: "p1",
      title: "Fiscale check: conserverende aanslag & BV",
      desc: "Bij een BV (aanmerkelijk belang ≥5%) of opgebouwd pensioen/lijfrente kan de Belastingdienst een conserverende aanslag opleggen (meestal 10 jaar geldig; bij aanmerkelijk belang onbeperkt). Laat dit vooraf doorrekenen.",
      badge: "Let op",
      sourceLabel: "Belastingdienst",
      sourceUrl: "https://www.belastingdienst.nl/wps/wcm/connect/nl/buitenland/content/conserverende-aanslag-bij-emigratie",
      offsetDays: -120,
      when: function (s) { return s.flags.business || s.flags.pension; }
    },
    {
      id: "school-kinderen",
      phase: "p1",
      title: "School & kinderopvang uit- en inschrijven",
      desc: "Meld je vertrek op tijd bij de Nederlandse school (vraag een onderwijskundig rapport op) en regel een plek in het nieuwe land. Controleer de opzegtermijn van kinderopvang.",
      sourceLabel: "SVB Kinderbijslag",
      sourceUrl: "https://www.svb.nl/nl/kinderbijslag/hoe-vraagt-u-kinderbijslag-aan/kinderbijslag-aanvragen-buiten-nederland",
      mailId: "school",
      offsetDays: -120,
      when: function (s) { return s.flags.kids; }
    },
    {
      id: "cak-pensioen",
      phase: "p1",
      title: "Zorg via CAK (S1-formulier) voorbereiden",
      desc: "Ontvang je Nederlands pensioen of AOW en verhuis je naar een verdragsland (o.a. EU/EER/Zwitserland)? Geef dit ~3 maanden vooraf door aan je pensioenfonds/SVB en meld je aan bij het CAK.",
      badge: "3 mnd vooraf",
      sourceLabel: "CAK",
      sourceUrl: "https://www.hetcak.nl/zorgverzekering-buitenland/pensioen-uitkering/emigreren/",
      offsetDays: -90,
      when: function (s) { return s.flags.pension; }
    },

    // Fase 2: 3 tot 1 maand vooraf
    {
      id: "huur-opzeggen",
      phase: "p2",
      title: "Huurwoning schriftelijk opzeggen",
      desc: "Zeg je huur op volgens de afgesproken opzegtermijn (meestal 1 kalendermaand) en plan direct de voor- en eindinspectie voor de teruggaaf van je borg.",
      sourceLabel: "Belastingdienst checklist",
      sourceUrl: "https://www.belastingdienst.nl/wps/wcm/connect/nl/buitenland/content/emigreren-checklist",
      mailId: "huur",
      offsetDays: -60,
      when: function (s) { return s.flags.rentHome; }
    },
    {
      id: "werkgever-opdracht",
      phase: "p2",
      title: "Werkgever of opdrachtgevers informeren",
      desc: "Spreek je einddatum of afspraken voor werken op afstand zwart-op-wit af. Werk je in loondienst voor een NL-werkgever vanuit het buitenland, check dan waar je sociaal verzekerd en belastingplichtig bent.",
      sourceLabel: "Belastingdienst checklist",
      sourceUrl: "https://www.belastingdienst.nl/wps/wcm/connect/nl/buitenland/content/emigreren-checklist",
      mailId: "werk",
      offsetDays: -60,
      when: function (s) { return !s.flags.pension; }
    },
    {
      id: "kvk-onderneming",
      phase: "p2",
      title: "KvK-inschrijving aanpassen of uitschrijven",
      desc: "Verhuist je onderneming volledig mee naar het buitenland zonder Nederlandse vestiging? Schrijf je bedrijf dan uit bij de KvK en rond de btw-aangiften netjes af.",
      sourceLabel: "KVK",
      sourceUrl: "https://www.kvk.nl/veilig-zakendoen/zzpen-vanuit-het-buitenland-5-voorbeelden/",
      offsetDays: -45,
      when: function (s) { return s.flags.business; }
    },
    {
      id: "zorgverzekering-stop",
      phase: "p2",
      title: "Nederlandse zorgverzekering opzeggen & nieuwe zorg regelen",
      desc: "Zodra je niet meer in Nederland woont én werkt, vervalt meestal je Nederlandse basisverzekering per vertrekdatum. Zeg op met kopie BRP-uitschrijving en zorg voor aansluitende dekking in je nieuwe land.",
      badge: "Belangrijk",
      sourceLabel: "NederlandWereldwijd",
      sourceUrl: "https://www.nederlandwereldwijd.nl/zorgverzekering-buitenland",
      mailId: "zorg",
      offsetDays: -45,
      when: function () { return true; }
    },
    {
      id: "bank-informeren",
      phase: "p2",
      title: "Nederlandse bank(en) & verzekeraars informeren",
      desc: "Check of je je Nederlandse betaal- of beleggingsrekening kunt aanhouden in je nieuwe woonland (buiten de EU rekenen banken soms extra kosten of sluiten rekeningen) en zeg NL-schadeverzekeringen op.",
      sourceLabel: "Belastingdienst checklist",
      sourceUrl: "https://www.belastingdienst.nl/wps/wcm/connect/nl/buitenland/content/emigreren-checklist",
      mailId: "bank",
      offsetDays: -45,
      when: function () { return true; }
    },
    {
      id: "auto-rdw",
      phase: "p2",
      title: "Auto uitvoeren bij RDW & BPM-teruggaaf checken",
      desc: "Meld je auto af voor export bij een RDW-balie of erkend exportbedrijf; pas daarna stoppen wegenbelasting, APK en verzekeringsplicht. Bij registratie in een ander EU/EER-land binnen 13 weken kun je (voor auto's vanaf 16 okt 2006) mogelijk rest-BPM terugvragen.",
      sourceLabel: "RDW Voertuig exporteren",
      sourceUrl: "https://www.rdw.nl/invoeren-exporteren-doorvoeren/voertuig-exporteren",
      offsetDays: -30,
      when: function (s) { return s.flags.car && !s.flags.camper; }
    },
    {
      id: "camper-papieren",
      phase: "p1",
      title: "Papieren van de camper verzamelen",
      desc: "Vraag in het land van bestemming welke documenten je nodig hebt voordat je de camper bij de RDW afmeldt. Een Certificaat van Overeenstemming (CvO) vraag je bij de fabrikant, niet bij de RDW. Bij een omgebouwde camper kan dat land ook papieren van de opbouw vragen.",
      sourceLabel: "RDW Certificaat van Overeenstemming",
      sourceUrl: "https://www.rdw.nl/paginas/certificaat-van-overeenstemming-aanvragen",
      offsetDays: -140,
      when: function (s) { return s.flags.camper; }
    },
    {
      id: "camper-rdw",
      phase: "p2",
      title: "Camper uitvoeren bij de RDW",
      desc: "Meld de camper af bij een RDW-balie of erkend exportbedrijf en lever de kentekenplaten in. Pas daarna stoppen verzekeringsplicht, APK-plicht en wegenbelasting. Daarna mag je nog 14 dagen in Nederland rijden met een wit exportkenteken; voor een kampeerauto zijn dan verzekering en een geldige APK nodig. Gaat het voertuig naar een land buiten de EU of de EVA? Doe dan ook aangifte van uitvoer bij de Douane.",
      sourceLabel: "RDW Voertuig exporteren",
      sourceUrl: "https://www.rdw.nl/invoeren-exporteren-doorvoeren/voertuig-exporteren",
      offsetDays: -30,
      when: function (s) { return s.flags.camper && !s.flags.car; }
    },
    {
      id: "camper-en-auto-rdw",
      phase: "p2",
      title: "Camper en auto uitvoeren bij de RDW",
      desc: "Meld beide voertuigen af bij een RDW-balie of erkend exportbedrijf en lever de kentekenplaten in. Pas daarna stoppen verzekeringsplicht, APK-plicht en wegenbelasting. Daarna mag je nog 14 dagen in Nederland rijden met een wit exportkenteken; voor een personen-, bedrijfs- of kampeerauto zijn dan verzekering en een geldige APK nodig. Gaan ze naar een land buiten de EU of de EVA? Doe dan ook aangifte van uitvoer bij de Douane.",
      sourceLabel: "RDW Voertuig exporteren",
      sourceUrl: "https://www.rdw.nl/invoeren-exporteren-doorvoeren/voertuig-exporteren",
      offsetDays: -30,
      when: function (s) { return s.flags.camper && s.flags.car; }
    },
    {
      id: "camper-verzekering",
      phase: "p2",
      title: "Camperverzekering nagaan en schadevrije jaren vastleggen",
      desc: "Vraag je verzekeraar wat er met de camperverzekering gebeurt als je emigreert, en vraag een verklaring van je schadevrije jaren voor de verzekeraar in je nieuwe land. Zeg de polis pas op als de dekking in het buitenland rond is, en niet eerder dan nodig als je na de RDW-export nog met een exportkenteken rijdt.",
      sourceLabel: "RDW Voertuig exporteren",
      sourceUrl: "https://www.rdw.nl/invoeren-exporteren-doorvoeren/voertuig-exporteren",
      mailId: "voertuig",
      offsetDays: -40,
      when: function (s) { return s.flags.camper; }
    },
    {
      id: "abo-energie",
      phase: "p2",
      title: "Abonnementen, internet, energie & water opzeggen",
      desc: "Zeg energie, water, internet, tv, sportschool en losse abonnementen op per sleuteloverdracht. Regel eventueel doorzendservice voor post of een Nederlands contactadres.",
      sourceLabel: "Belastingdienst checklist",
      sourceUrl: "https://www.belastingdienst.nl/wps/wcm/connect/nl/buitenland/content/emigreren-checklist",
      mailId: "abonnementen",
      offsetDays: -30,
      when: function () { return true; }
    },

    // Fase 3: Laatste 2 weken & vertrek
    {
      id: "digid-check",
      phase: "p3",
      title: "DigiD-app + ID-check + sms-controle activeren",
      desc: "Activeer vóór vertrek de DigiD-app met ID-check en voeg je mobiele nummer toe. Vanuit het buitenland blijft je DigiD werken en heb je hem nodig voor o.a. de M-aangifte en SVB.",
      badge: "Vóór vertrek",
      sourceLabel: "DigiD buitenland",
      sourceUrl: "https://www.digid.nl/aanvragen-en-activeren/ik-woon-caribisch-nederland-het-buitenland",
      offsetDays: -14,
      when: function () { return true; }
    },
    {
      id: "toeslagen-stop",
      phase: "p3",
      title: "Toeslagen aanpassen of stopzetten",
      desc: "Geef je verhuizing naar het buitenland direct door via Mijn Toeslagen zodat je geen zorg-, huur- of kinderopvangtoeslag te veel ontvangt en later moet terugbetalen.",
      badge: "Voorkom terugbetalen",
      sourceLabel: "Dienst Toeslagen",
      sourceUrl: "https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/toeslagen/wijzigingen_doorgeven/welke_wijzigingen_moet_ik_doorgeven/wonen/ik_verhuis_naar_het_buitenland/ik_verhuis_naar_het_buitenland",
      offsetDays: -10,
      when: function (s) { return s.flags.benefits; }
    },
    {
      id: "brp-uitschrijven",
      phase: "p3",
      title: "Uitschrijven uit de BRP bij je gemeente",
      desc: "Verblijf je in 12 maanden langer dan 8 maanden buiten Nederland? Dan ben je verplicht je uit te schrijven vanaf 5 dagen vóór vertrek tot uiterlijk op je vertrekdag (weekenden tellen mee). Vraag direct een internationaal bewijs van uitschrijving; je gegevens verhuizen automatisch naar de RNI.",
      badge: "Verplicht (5 dgn vooraf)",
      sourceLabel: "NederlandWereldwijd",
      sourceUrl: "https://www.nederlandwereldwijd.nl/brp/hoe-uitschrijven-brp",
      offsetDays: -5,
      when: function () { return true; }
    },
    {
      id: "meterstanden",
      phase: "p3",
      title: "Meterstanden fotograferen & sleuteloverdracht",
      desc: "Maak op de laatste dag foto's van gas-, water- en elektrameters en bewaar het ondertekende opleverrapport of transportakte.",
      sourceLabel: "Belastingdienst checklist",
      sourceUrl: "https://www.belastingdienst.nl/wps/wcm/connect/nl/buitenland/content/emigreren-checklist",
      offsetDays: 0,
      when: function (s) { return s.flags.rentHome || s.flags.ownHome; }
    },

    // Fase 4: Eerste 30 dagen na aankomst
    {
      id: "inschrijven-nieuw-land",
      phase: "p4",
      title: "Inschrijven bij gemeente & belastingdienst nieuw land",
      desc: "Registreer je woonadres en lokaal belastingnummer in je nieuwe land. Neem paspoort, bewijs van uitschrijving uit NL en huur- of koopcontract mee.",
      sourceLabel: "Belastingdienst checklist",
      sourceUrl: "https://www.belastingdienst.nl/wps/wcm/connect/nl/buitenland/content/emigreren-checklist",
      offsetDays: 14,
      when: function () { return true; }
    },
    {
      id: "lokale-bank-zorg",
      phase: "p4",
      title: "Lokale zorgverzekering, bankrekening & nieuw adres doorgeven",
      desc: "Rond je lokale zorgverzekering en bankrekening af. Stond je definitieve buitenlandse adres bij BRP-uitschrijving nog niet vast? Geef het nu alsnog door aan de Belastingdienst en RNI.",
      sourceLabel: "Belastingdienst checklist",
      sourceUrl: "https://www.belastingdienst.nl/wps/wcm/connect/nl/buitenland/content/emigreren-checklist",
      offsetDays: 21,
      when: function () { return true; }
    },
    {
      id: "auto-invoeren-rijbewijs",
      phase: "p4",
      title: "Auto op buitenlands kenteken zetten & rijbewijs checken",
      desc: "Zet je geëxporteerde auto binnen de lokale termijn (en binnen 13 weken voor EU/EER BPM-teruggaaf) op lokaal kenteken. Woon je buiten de EU/EER, check dan de voorwaarden voor rijbewijs omwisselen of verlengen via RDW.",
      sourceLabel: "RDW & BPM-teruggaaf",
      sourceUrl: "https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/themaoverstijgend/programmas_en_formulieren/verzoek-teruggaaf-bpm-motorrijtuig-status-export-rdw",
      offsetDays: 30,
      when: function (s) { return !s.flags.camper && (s.flags.car || s.region === "non-eu"); }
    },
    {
      id: "camper-registreren",
      phase: "p4",
      title: "Camper in het buitenland registreren",
      desc: "Zet de camper op het kenteken van je nieuwe land en neem het exportbewijs en de kentekencard mee. Voor mogelijke BPM-teruggaaf moet een gebruikt voertuig binnen 13 weken na de RDW-exportstatus zijn geregistreerd in een ander EU-land of in IJsland, Liechtenstein of Noorwegen. De Belastingdienst noemt personenauto, bestelauto of motor: check of jouw camper daaronder valt.",
      sourceLabel: "Belastingdienst BPM-teruggaaf",
      sourceUrl: "https://www.belastingdienst.nl/wps/wcm/connect/nl/bpm/content/teruggaaf-bpm-export-gebruikt-motorrijtuig",
      offsetDays: 30,
      when: function (s) { return s.flags.camper && !s.flags.car && s.region !== "non-eu"; }
    },
    {
      id: "camper-registreren-rijbewijs",
      phase: "p4",
      title: "Camper in het buitenland registreren & rijbewijs checken",
      desc: "Zet de camper op het kenteken van je nieuwe land en neem het exportbewijs en de kentekencard mee. BPM-teruggaaf geldt alleen bij registratie in een ander EU-land of in IJsland, Liechtenstein of Noorwegen, binnen 13 weken. Woon je buiten de EU/EER, check dan via de RDW of je je Nederlandse rijbewijs moet omwisselen of verlengen.",
      sourceLabel: "RDW rijbewijs buitenland",
      sourceUrl: "https://www.rdw.nl/het-rijbewijs/aanvragen-of-verlengen/nederlands-rijbewijs-verlengen-vanuit-het-buitenland",
      offsetDays: 30,
      when: function (s) { return s.flags.camper && !s.flags.car && s.region === "non-eu"; }
    },
    {
      id: "camper-auto-registreren",
      phase: "p4",
      title: "Camper en auto in het buitenland registreren",
      desc: "Zet beide voertuigen op het kenteken van je nieuwe land en neem per voertuig het exportbewijs en de kentekencard mee. Voor mogelijke BPM-teruggaaf moet een gebruikt voertuig binnen 13 weken na de RDW-exportstatus zijn geregistreerd in een ander EU-land of in IJsland, Liechtenstein of Noorwegen. De Belastingdienst noemt personenauto, bestelauto of motor: check of de camper daaronder valt.",
      sourceLabel: "Belastingdienst BPM-teruggaaf",
      sourceUrl: "https://www.belastingdienst.nl/wps/wcm/connect/nl/bpm/content/teruggaaf-bpm-export-gebruikt-motorrijtuig",
      offsetDays: 30,
      when: function (s) { return s.flags.camper && s.flags.car && s.region !== "non-eu"; }
    },
    {
      id: "camper-auto-registreren-rijbewijs",
      phase: "p4",
      title: "Camper en auto registreren & rijbewijs checken",
      desc: "Zet beide voertuigen op het kenteken van je nieuwe land. BPM-teruggaaf geldt alleen bij registratie in een ander EU-land of in IJsland, Liechtenstein of Noorwegen, binnen 13 weken. Check via de RDW of je je Nederlandse rijbewijs vanuit het buitenland moet omwisselen of verlengen.",
      sourceLabel: "RDW rijbewijs buitenland",
      sourceUrl: "https://www.rdw.nl/het-rijbewijs/aanvragen-of-verlengen/nederlands-rijbewijs-verlengen-vanuit-het-buitenland",
      offsetDays: 30,
      when: function (s) { return s.flags.camper && s.flags.car && s.region === "non-eu"; }
    },

    // Fase 5: Eerste jaar na vertrek
    {
      id: "m-aangifte",
      phase: "p5",
      title: "M-aangifte doen over je emigratiejaar",
      desc: "In het voorjaar na je emigratie doe je over het emigratiejaar de M-aangifte. Dat kan gewoon online via Mijn Belastingdienst met je DigiD (of op papier met formulier M).",
      badge: "Volgend voorjaar",
      sourceLabel: "Belastingdienst M-aangifte",
      sourceUrl: "https://www.belastingdienst.nl/wps/wcm/connect/nl/buitenland/content/deels-niet-in-nederland-wonen-m-aangifte-doen",
      offsetDays: 180,
      when: function () { return true; }
    },
    {
      id: "aow-vrijwillig",
      phase: "p5",
      title: "AOW-opbouw checken (vrijwillig verzekeren binnen 1 jaar)",
      desc: "Voor elk jaar dat je niet in Nederland verzekerd bent, bouw je 2% minder AOW op. Wil je je vrijwillig verzekeren voor AOW/Anw, meld je dan uiterlijk binnen 1 jaar na je vertrek aan bij de SVB.",
      badge: "Binnen 1 jaar",
      sourceLabel: "SVB Vrijwillige verzekering",
      sourceUrl: "https://www.svb.nl/nl/vv/wonen-werken-buiten-nederland/u-gaat-buiten-nederland-wonen-of-werken",
      offsetDays: 240,
      when: function (s) { return !s.flags.pension; }
    },
    {
      id: "kiezer-buitenland",
      phase: "p5",
      title: "Registreren als kiezer buiten Nederland",
      desc: "Wil je vanuit het buitenland blijven stemmen voor de Tweede Kamer, het Europees Parlement en het kiescollege? Registreer je één keer gratis bij de gemeente Den Haag.",
      sourceLabel: "Gemeente Den Haag",
      sourceUrl: "https://www.denhaag.nl/nl/verkiezingen/kiezers-buiten-nederland/registreren-als-kiezer-buiten-nederland/",
      offsetDays: 90,
      when: function () { return true; }
    }
  ];

  var TEMPLATES = [
    {
      id: "huur",
      label: "Huur opzeggen",
      subject: function (d) { return "Opzegging huurovereenkomst" + (d.oldAddrInline ? " " + d.oldAddrInline : ""); },
      body: function (d) {
        return ["Geachte verhuurder,", "", "Hierbij zeg ik de huurovereenkomst voor de woning aan " + d.oldAddr + " op in verband met emigratie, met inachtneming van de geldende opzegtermijn, per " + d.date + ".", "", "Graag ontvang ik een schriftelijke bevestiging van deze opzegging en maak ik een afspraak voor de eindinspectie, sleuteloverdracht en terugbetaling van de borg.", "", "Met vriendelijke groet,", d.name].concat(d.addressBlock).join("\n");
      }
    },
    {
      id: "zorg",
      label: "Zorgverzekering",
      subject: function (d) { return "Opzegging zorgverzekering wegens emigratie per " + d.date; },
      body: function (d) {
        return ["Geachte heer/mevrouw,", "", "Per " + d.date + " emigreer ik vanuit Nederland naar " + d.newAddr + ". Hierdoor vervalt mijn Nederlandse verzekeringsplicht.", "", "Graag zeg ik mijn basisverzekering (en eventuele aanvullende verzekeringen) op per " + d.date + ". Zodra ik het bewijs van uitschrijving uit de BRP van mijn gemeente heb ontvangen, stuur ik dit mee als bijlage.", "", "Kunt u de beëindiging en eventuele premieverrekening schriftelijk bevestigen?", "", "Met vriendelijke groet,", d.name].concat(d.addressBlock).join("\n");
      }
    },
    {
      id: "bank",
      label: "Bank informeren",
      subject: function (d) { return "Adreswijziging naar buitenland per " + d.date; },
      body: function (d) {
        return ["Geachte heer/mevrouw,", "", "Graag informeer ik u dat ik per " + d.date + " verhuis naar " + d.newAddr + ".", "", "Kunt u mij laten weten of ik mijn huidige betaal- en spaarrekening(en) ongewijzigd kan aanhouden in dit land, of welke stappen en eventuele kosten hiervoor gelden?", "", "Met vriendelijke groet,", d.name].concat(d.addressBlock).join("\n");
      }
    },
    {
      id: "school",
      label: "School / opvang",
      subject: function (d) { return "Uitschrijving wegens emigratie per " + d.date; },
      body: function (d) {
        return ["Beste directie / administratie,", "", "In verband met onze emigratie naar " + d.newAddr + " schrijven wij ons kind / onze kinderen uit per " + d.date + ".", "", "Zouden jullie ons een onderwijskundig rapport / bevestiging van uitschrijving kunnen verstrekken voor de nieuwe school? Alvast veel dank voor de fijne tijd.", "", "Met vriendelijke groet,", d.name].concat(d.addressBlock).join("\n");
      }
    },
    {
      id: "abonnementen",
      label: "Abonnementen & energie",
      subject: function (d) { return "Opzegging overeenkomst wegens emigratie per " + d.date; },
      body: function (d) {
        var dest = d.newAddr === "het buitenland" ? "naar het buitenland" : "naar het buitenland (" + d.newAddr + ")";
        return ["Geachte heer/mevrouw,", "", "Per " + d.date + " verhuis ik " + dest + ". Hierbij zeg ik mijn overeenkomst voor het adres " + d.oldAddr + " op per bovengenoemde datum.", "", "Graag ontvang ik een bevestiging van de opzegging en de eindafrekening.", "", "Met vriendelijke groet,", d.name].concat(d.addressBlock).join("\n");
      }
    },
    {
      id: "voertuig",
      label: "Voertuigverzekering",
      subject: function (d) { return "Opzegging voertuigverzekering wegens emigratie en verklaring schadevrije jaren"; },
      body: function (d) {
        return ["Geachte heer/mevrouw,", "", "Per " + d.date + " emigreer ik naar " + d.newAddr + ". Graag hoor ik wat dit betekent voor mijn verzekering van de camper en/of auto, en per welke datum de polis kan eindigen.", "", "Wilt u mij een verklaring van mijn schadevrije jaren sturen, zodat ik die aan de verzekeraar in mijn nieuwe land kan geven?", "", "Met vriendelijke groet,", d.name].concat(d.addressBlock).join("\n");
      }
    },
    {
      id: "werk",
      label: "Werkgever / opdrachtgevers",
      subject: function (d) { return "Verhuizing naar het buitenland per " + d.date; },
      body: function (d) {
        return ["Beste [Naam],", "", "Zoals besproken verhuis ik per " + d.date + " naar " + d.newAddr + ".", "", "Graag stem ik op tijd met je af hoe we de overdracht, einddatum of eventuele afspraken voor werken op afstand (inclusief fiscale en administratieve gegevens) netjes vastleggen.", "", "Met vriendelijke groet,", d.name].concat(d.addressBlock).join("\n");
      }
    }
  ];

  var defaultState = function () {
    return {
      region: "eu",
      country: "",
      departureDate: "",
      flags: {
        partner: false,
        kids: false,
        business: false,
        pension: false,
        ownHome: false,
        rentHome: true,
        car: false,
        camper: false,
        benefits: false
      },
      checked: {},
      filter: "all",
      activeTpl: "huur",
      profile: {
        name: "",
        oldAddr: "",
        oldStreet: "",
        oldPostcode: "",
        oldCity: "",
        newAddr: ""
      },
      customSteps: []
    };
  };

  var state = defaultState();

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;
      state.region = parsed.region === "non-eu" ? "non-eu" : "eu";
      state.country = typeof parsed.country === "string" ? parsed.country : "";
      state.departureDate = typeof parsed.departureDate === "string" ? parsed.departureDate : "";
      state.filter = ["all", "todo", "done"].indexOf(parsed.filter) !== -1 ? parsed.filter : "all";
      state.activeTpl = typeof parsed.activeTpl === "string" ? parsed.activeTpl : "huur";
      if (parsed.flags && typeof parsed.flags === "object") {
        Object.keys(state.flags).forEach(function (k) {
          if (typeof parsed.flags[k] === "boolean") state.flags[k] = parsed.flags[k];
        });
      }
      if (parsed.checked && typeof parsed.checked === "object") {
        state.checked = parsed.checked;
      }
      if (parsed.profile && typeof parsed.profile === "object") {
        state.profile.name = typeof parsed.profile.name === "string" ? parsed.profile.name : "";
        state.profile.oldAddr = typeof parsed.profile.oldAddr === "string" ? parsed.profile.oldAddr : "";
        state.profile.newAddr = typeof parsed.profile.newAddr === "string" ? parsed.profile.newAddr : "";
        var pf = parsed.profile;
        var hasSplit = typeof pf.oldStreet === "string" || typeof pf.oldPostcode === "string" || typeof pf.oldCity === "string";
        if (hasSplit) {
          state.profile.oldStreet = typeof pf.oldStreet === "string" ? pf.oldStreet : "";
          state.profile.oldPostcode = typeof pf.oldPostcode === "string" ? pf.oldPostcode : "";
          state.profile.oldCity = typeof pf.oldCity === "string" ? pf.oldCity : "";
        } else {
          // Vóór deze update stond het oude adres in één veld (oldAddr); netjes opsplitsen zodat niets verloren gaat
          var legacy = state.profile.oldAddr || (typeof pf.oldAddress === "string" ? pf.oldAddress : "");
          var split = splitLegacyAddress(legacy);
          state.profile.oldStreet = split.street;
          state.profile.oldPostcode = split.postcode;
          state.profile.oldCity = split.city;
        }
      }
      if (Array.isArray(parsed.customSteps)) {
        state.customSteps = parsed.customSteps.filter(function (step) {
          return step && typeof step.id === "string" && typeof step.title === "string" && step.title.trim() && ["p1", "p2", "p3", "p4", "p5"].indexOf(step.phase) !== -1;
        }).map(function (step) {
          return {
            id: step.id,
            title: step.title.trim().slice(0, 120),
            phase: step.phase,
            note: typeof step.note === "string" ? step.note.trim().slice(0, 240) : "",
            custom: true
          };
        });
      }
    } catch (e) {}
    dropConflictingCountry();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  var MONTHS_NL = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

  function parseISODate(str) {
    if (!str || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
    var p = str.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }

  function addDays(dateObj, days) {
    var d = new Date(dateObj.getTime());
    d.setDate(d.getDate() + days);
    return d;
  }

  function fmtShortDate(dateObj) {
    return dateObj.getDate() + " " + MONTHS_NL[dateObj.getMonth()] + " " + dateObj.getFullYear();
  }

  function fmtDayMonth(dateObj) {
    return dateObj.getDate() + " " + MONTHS_NL[dateObj.getMonth()];
  }

  function getActiveTasks() {
    var base = TASKS.filter(function (t) { return t.when(state); });
    var own = (state.customSteps || []).map(function (step) {
      return {
        id: step.id,
        phase: step.phase,
        title: step.title,
        desc: step.note || "",
        custom: true
      };
    });
    return base.concat(own);
  }

  // DOM refs
  var elDate = document.getElementById("emig-date");
  var elDateMirror = document.getElementById("tpl-date-mirror");
  var elCountry = document.getElementById("emig-country");
  var elCountryTip = document.getElementById("country-tip");
  var elSummary = document.getElementById("plan-summary");
  var elPct = document.getElementById("plan-pct");
  var elBarFill = document.getElementById("plan-bar-fill");
  var elPhasesRoot = document.getElementById("phases-root");
  var elEmptyMsg = document.getElementById("empty-filter-msg");
  var elTplTabs = document.getElementById("tpl-tabs");
  var elTplSubject = document.getElementById("tpl-subject");
  var elTplBody = document.getElementById("tpl-body");
  var elCopyStatus = document.getElementById("copy-status");
  var elName = document.getElementById("tpl-name");
  var elOldStreet = document.getElementById("tpl-old-street");
  var elOldPostcode = document.getElementById("tpl-old-postcode");
  var elOldCity = document.getElementById("tpl-old-city");
  var elNewAddr = document.getElementById("tpl-new-addr");
  var elReset = document.getElementById("btn-reset");

  function syncControls() {
    document.querySelectorAll(".emig-seg-btn").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.dataset.region === state.region ? "true" : "false");
    });
    document.querySelectorAll(".emig-chip").forEach(function (btn) {
      var k = btn.dataset.flag;
      btn.setAttribute("aria-pressed", state.flags[k] ? "true" : "false");
    });
    document.querySelectorAll(".emig-filter-btn").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.dataset.filter === state.filter ? "true" : "false");
    });
    elDate.value = state.departureDate;
    elDateMirror.value = state.departureDate;
    elCountry.value = state.country;
    elName.value = state.profile.name;
    elOldStreet.value = state.profile.oldStreet;
    elOldPostcode.value = state.profile.oldPostcode;
    elOldCity.value = state.profile.oldCity;
    elNewAddr.value = state.profile.newAddr;

    renderCountryTip();
  }

  function renderCountryTip() {
    var code = state.country;
    elCountryTip.textContent = "";
    if (!code || !countryRegion(code)) {
      elCountryTip.hidden = true;
      return;
    }
    var tip = COUNTRY_TIPS[code];
    if (tip) {
      elCountryTip.textContent = tip;
      elCountryTip.hidden = false;
      return;
    }
    var label = countryLabel(code);
    var text;
    if (countryRegion(code) === "eu") {
      text = label + ": regel na aankomst je inschrijving bij de gemeente, je lokale belastingnummer en je zorgverzekering. Bekijk de actuele landeninformatie op ";
    } else if (code === "other") {
      text = "Controleer vooraf welke verblijfsvergunning of welk visum je nodig hebt, en regel je zorgverzekering en een eventuele apostille. Bekijk de actuele landeninformatie op ";
    } else {
      text = label + ": controleer vooraf welke verblijfsvergunning of welk visum je nodig hebt, en regel je zorgverzekering en een eventuele apostille. Bekijk de actuele landeninformatie op ";
    }
    elCountryTip.appendChild(document.createTextNode(text));
    var link = document.createElement("a");
    link.href = "https://www.nederlandwereldwijd.nl/";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "NederlandWereldwijd";
    elCountryTip.appendChild(link);
    elCountryTip.appendChild(document.createTextNode("."));
    elCountryTip.hidden = false;
  }

  function renderPlan() {
    var active = getActiveTasks();
    var total = active.length;
    var doneCount = active.filter(function (t) { return !!state.checked[t.id]; }).length;
    var pct = total ? Math.round((doneCount / total) * 100) : 0;

    elSummary.textContent = "Jouw plan: " + total + " stappen (" + doneCount + " afgevinkt)";
    elPct.textContent = pct + "%";
    elBarFill.style.width = pct + "%";

    var depDate = parseISODate(state.departureDate);
    elPhasesRoot.textContent = "";

    var visibleCount = 0;

    PHASES.forEach(function (phase) {
      var phaseTasks = active.filter(function (t) { return t.phase === phase.id; });
      if (!phaseTasks.length) return;

      var phaseDone = phaseTasks.filter(function (t) { return !!state.checked[t.id]; }).length;
      var filtered = phaseTasks.filter(function (t) {
        var isDone = !!state.checked[t.id];
        if (state.filter === "todo") return !isDone;
        if (state.filter === "done") return isDone;
        return true;
      });

      if (!filtered.length) return;
      visibleCount += filtered.length;

      var sec = document.createElement("section");
      sec.className = "emig-phase";

      var head = document.createElement("div");
      head.className = "emig-phase-head";

      var h3 = document.createElement("h3");
      h3.className = "emig-phase-title";
      h3.textContent = phase.title;
      head.appendChild(h3);

      var meta = document.createElement("div");
      meta.className = "emig-phase-meta";

      if (depDate) {
        var dSpan = document.createElement("span");
        dSpan.className = "emig-phase-date";
        var sD = addDays(depDate, phase.startDays);
        var eD = addDays(depDate, phase.endDays);
        dSpan.textContent = fmtDayMonth(sD) + " – " + fmtShortDate(eD);
        meta.appendChild(dSpan);
      }

      var cSpan = document.createElement("span");
      cSpan.textContent = phaseDone + "/" + phaseTasks.length + " klaar";
      meta.appendChild(cSpan);
      head.appendChild(meta);
      sec.appendChild(head);

      var list = document.createElement("div");
      list.className = "emig-task-list";

      filtered.forEach(function (task) {
        var isDone = !!state.checked[task.id];
        var card = document.createElement("article");
        card.className = "emig-task" + (isDone ? " is-done" : "");

        var checkId = "chk-" + task.id;
        var wrap = document.createElement("label");
        wrap.className = "emig-check-wrap";
        wrap.setAttribute("for", checkId);

        var cb = document.createElement("input");
        cb.type = "checkbox";
        cb.id = checkId;
        cb.className = "emig-check";
        cb.checked = isDone;
        cb.setAttribute("aria-label", "Afvinken: " + task.title);
        cb.addEventListener("change", function () {
          state.checked[task.id] = cb.checked;
          saveState();
          renderPlan();
        });
        wrap.appendChild(cb);
        card.appendChild(wrap);

        var body = document.createElement("div");
        body.className = "emig-task-body";

        var top = document.createElement("div");
        top.className = "emig-task-top";

        var lbl = document.createElement("label");
        lbl.className = "emig-task-title";
        lbl.setAttribute("for", checkId);
        lbl.textContent = task.title;
        top.appendChild(lbl);

        var badgeText = "";
        if (depDate && typeof task.offsetDays === "number") {
          var targetD = addDays(depDate, task.offsetDays);
          badgeText = task.offsetDays <= 0 ? "Rond " + fmtDayMonth(targetD) : "Na " + fmtDayMonth(targetD);
        } else if (task.badge) {
          badgeText = task.badge;
        }
        if (badgeText) {
          var bSpan = document.createElement("span");
          bSpan.className = "emig-task-badge";
          bSpan.textContent = badgeText;
          top.appendChild(bSpan);
        }
        body.appendChild(top);

        if (task.custom) {
          var own = document.createElement("span");
          own.className = "emig-own-label";
          own.textContent = "Eigen stap";
          top.appendChild(own);
        }

        if (task.desc) {
          var desc = document.createElement("p");
          desc.className = "emig-task-desc";
          desc.textContent = task.desc;
          body.appendChild(desc);
        }

        var links = document.createElement("div");
        links.className = "emig-task-links";

        if (!task.custom && task.sourceUrl) {
          var a = document.createElement("a");
          a.className = "emig-task-link";
          a.href = task.sourceUrl;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = task.sourceLabel + " ↗";
          links.appendChild(a);
        }

        if (task.custom) {
          var del = document.createElement("button");
          del.type = "button";
          del.className = "emig-task-delete";
          del.textContent = "Verwijderen";
          del.setAttribute("aria-label", "Verwijder eigen stap: " + task.title);
          del.addEventListener("click", function () {
            state.customSteps = (state.customSteps || []).filter(function (step) { return step.id !== task.id; });
            delete state.checked[task.id];
            saveState();
            renderPlan();
          });
          links.appendChild(del);
        }

        if (task.mailId) {
          var mBtn = document.createElement("button");
          mBtn.type = "button";
          mBtn.className = "emig-task-mail";
          mBtn.textContent = "Voorbeeldmail";
          mBtn.addEventListener("click", function () {
            state.activeTpl = task.mailId;
            saveState();
            renderTemplates();
            var secBrieven = document.getElementById("brieven");
            if (secBrieven) secBrieven.scrollIntoView({ behavior: "smooth", block: "start" });
          });
          links.appendChild(mBtn);
        }

        body.appendChild(links);
        card.appendChild(body);
        list.appendChild(card);
      });

      sec.appendChild(list);
      elPhasesRoot.appendChild(sec);
    });

    elEmptyMsg.hidden = visibleCount > 0;
  }

  function getTplData() {
    var dep = parseISODate(state.departureDate);
    return {
      name: state.profile.name.trim() || "[Jouw naam]",
      oldAddr: oldAddressInline() || "[Oud Nederlands adres]",
      oldAddrInline: oldAddressInline(),
      newAddr: mailDestination(),
      addressBlock: addressBlockLines(),
      date: dep ? fmtShortDate(dep) : "[Vertrekdatum]"
    };
  }

  function renderTemplates() {
    elTplTabs.textContent = "";
    var current = TEMPLATES[0];

    TEMPLATES.forEach(function (tpl) {
      if (tpl.id === state.activeTpl) current = tpl;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.role = "tab";
      btn.className = "emig-tpl-tab";
      btn.setAttribute("aria-selected", tpl.id === state.activeTpl ? "true" : "false");
      btn.textContent = tpl.label;
      btn.addEventListener("click", function () {
        state.activeTpl = tpl.id;
        saveState();
        elCopyStatus.textContent = "";
        renderTemplates();
      });
      elTplTabs.appendChild(btn);
    });

    var data = getTplData();
    elTplSubject.textContent = current.subject(data);
    elTplBody.textContent = current.body(data);
  }

  // Event wiring
  document.querySelectorAll(".emig-seg-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.region = btn.dataset.region === "non-eu" ? "non-eu" : "eu";
      dropConflictingCountry();
      saveState();
      syncControls();
      renderPlan();
    });
  });

  document.querySelectorAll(".emig-chip").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var k = btn.dataset.flag;
      state.flags[k] = !state.flags[k];
      saveState();
      syncControls();
      renderPlan();
    });
  });

  document.querySelectorAll(".emig-filter-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.filter = btn.dataset.filter;
      saveState();
      syncControls();
      renderPlan();
    });
  });

  function onDateChange(val) {
    state.departureDate = val;
    saveState();
    syncControls();
    renderPlan();
    renderTemplates();
  }

  elDate.addEventListener("change", function () { onDateChange(elDate.value); });
  elDateMirror.addEventListener("change", function () { onDateChange(elDateMirror.value); });

  elCountry.addEventListener("change", function () {
    state.country = elCountry.value;
    var cr = countryRegion(state.country);
    if (cr) state.region = cr;
    saveState();
    syncControls();
    renderPlan();
    renderTemplates();
  });

  [
    [elName, "name"],
    [elOldStreet, "oldStreet"],
    [elOldPostcode, "oldPostcode"],
    [elOldCity, "oldCity"],
    [elNewAddr, "newAddr"]
  ].forEach(function (pair) {
    pair[0].addEventListener("input", function () {
      state.profile[pair[1]] = pair[0].value;
      // Het oude enkele veld bijhouden (één regel) voor compatibiliteit
      state.profile.oldAddr = oldAddressInline();
      saveState();
      renderTemplates();
    });
  });

  // Postcode bij verlaten van het veld netjes tonen: "6211we" -> "6211 WE"
  elOldPostcode.addEventListener("blur", function () {
    var formatted = formatPostcode(elOldPostcode.value);
    if (formatted !== elOldPostcode.value) {
      elOldPostcode.value = formatted;
      state.profile.oldPostcode = formatted;
      state.profile.oldAddr = oldAddressInline();
      saveState();
      renderTemplates();
    }
  });

  document.getElementById("btn-copy-tpl").addEventListener("click", function () {
    var fullText = "Onderwerp: " + elTplSubject.textContent + "\n\n" + elTplBody.textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(fullText).then(function () {
        elCopyStatus.textContent = "Gekopieerd naar klembord.";
      }).catch(function () {
        elCopyStatus.textContent = "Kopiëren mislukt — selecteer de tekst handmatig.";
      });
    } else {
      elCopyStatus.textContent = "Klembord niet beschikbaar — selecteer de tekst handmatig.";
    }
  });

  document.getElementById("btn-print").addEventListener("click", function () {
    window.print();
  });

  var resetArmed = false;
  var resetTimer = null;
  elReset.addEventListener("click", function () {
    if (!resetArmed) {
      resetArmed = true;
      elReset.textContent = "Zeker? Klik nogmaals";
      resetTimer = setTimeout(function () {
        resetArmed = false;
        elReset.textContent = "Reset";
      }, 4000);
      return;
    }
    clearTimeout(resetTimer);
    resetArmed = false;
    elReset.textContent = "Reset";
    state = defaultState();
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    syncControls();
    renderPlan();
    renderTemplates();
  });


  var customToggle = document.getElementById("btn-custom-toggle");
  var customForm = document.getElementById("custom-form");
  var customTitle = document.getElementById("custom-title");
  var customPhase = document.getElementById("custom-phase");
  var customNote = document.getElementById("custom-note");
  var customStatus = document.getElementById("custom-status");
  var customCancel = document.getElementById("btn-custom-cancel");

  function setCustomFormOpen(open) {
    customForm.hidden = !open;
    customToggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) customTitle.focus();
  }

  customToggle.addEventListener("click", function () {
    setCustomFormOpen(customForm.hidden);
  });
  customCancel.addEventListener("click", function () {
    customForm.reset();
    customStatus.textContent = "";
    setCustomFormOpen(false);
    customToggle.focus();
  });
  customForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var title = customTitle.value.trim();
    if (!title) {
      customStatus.textContent = "Vul eerst in wat je wilt regelen.";
      customTitle.focus();
      return;
    }
    var phase = ["p1", "p2", "p3", "p4", "p5"].indexOf(customPhase.value) !== -1 ? customPhase.value : "p1";
    var id = "eigen-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
    state.customSteps = state.customSteps || [];
    state.customSteps.push({
      id: id,
      title: title.slice(0, 120),
      phase: phase,
      note: customNote.value.trim().slice(0, 240),
      custom: true
    });
    saveState();
    customForm.reset();
    customStatus.textContent = "Eigen stap toegevoegd.";
    renderPlan();
    var added = document.getElementById("chk-" + id);
    if (added) added.focus();
  });

  loadState();
  syncControls();
  renderPlan();
  renderTemplates();
})();
