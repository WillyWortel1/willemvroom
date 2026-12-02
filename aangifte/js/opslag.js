// Sleutels waarin de Aangifte-app invoer bewaart (huidige en gemigreerde).
export const OPSLAG = 'wv-aangifte-v1';
export const OUD = 'aangifte-tool-v16';
export const OUD_2027 = 'aangifte-2027-instellingen-v5';
export const OPSLAG_SLEUTELS = [OPSLAG, OUD, OUD_2027];

function opslagOf(naam, meegegeven) {
  if (meegegeven !== undefined) return meegegeven;
  try { return naam === 'session' ? sessionStorage : localStorage; } catch { return null; }
}

/** Verwijdert alle Aangifte-sleutels uit localStorage en sessionStorage. Laat thema en tekstgrootte staan. */
export function wisOpslag(ls, ss) {
  const lijsten = [opslagOf('local', ls), opslagOf('session', ss)];
  for (const opslag of lijsten) {
    if (!opslag) continue;
    for (const k of OPSLAG_SLEUTELS) {
      try { opslag.removeItem(k); } catch {}
    }
  }
}
