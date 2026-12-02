// Opmaak die ook vooraf in index.html staat (geen verspringen bij laden). Na wijzigen: node aangifte/tests/vooraf.mjs --schrijf
import { STAPPEN } from './velden.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ICON = {
  werk: '<path d="M3 7h18v12H3z"/><path d="M8 7V5h8v2"/><path d="M3 12h18"/>',
  aow: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  onderneming: '<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>',
  woning: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
  vermogen: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  box2: '<path d="M4 19h16"/><path d="M7 16V9"/><path d="M12 16V5"/><path d="M17 16v-4"/>',
  aftrek: '<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/>',
  kind: '<circle cx="12" cy="7" r="3"/><path d="M7 21v-2a5 5 0 0 1 10 0v2"/>',
  partner: '<circle cx="8.5" cy="8" r="3"/><circle cx="15.5" cy="8" r="3"/><path d="M3 20a5.5 5.5 0 0 1 11 0"/><path d="M10 20a5.5 5.5 0 0 1 11 0"/>',
  toeslagen: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/><path d="M7 15h4"/>',
  buitenland: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18"/>',
  migratie: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  voorlopig: '<path d="M7 3h10v18l-5-3-5 3z"/>',
};
export const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[n] || ''}</svg>`;


export function inventarisHtml(gekozen = new Set()) {
  return STAPPEN.map((s) => `<label class="inv"><input type="checkbox" name="stap" value="${s.id}"${gekozen.has(s.id) ? ' checked' : ''}><span class="inv-ico">${svg(s.icoon)}</span><span class="inv-tekst"><strong>${esc(s.titel)}</strong><small>${esc(s.vraag)}</small></span><span class="inv-vink" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg></span></label>`).join('');
}
