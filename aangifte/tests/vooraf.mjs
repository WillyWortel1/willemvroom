// Zet de vooraf opgebouwde keuzekaarten in index.html (--schrijf) of controleert dat ze actueel zijn.
import { readFileSync, writeFileSync } from 'node:fs';
import { inventarisHtml } from '../js/weergave.js';
const pad = new URL('../index.html', import.meta.url);
export function vooraf(html) { return html.replace(/(<div id="inventaris-lijst" class="inv-lijst">)[\s\S]*?(<\/div><\/fieldset>)/, `$1${inventarisHtml()}$2`); }
if (process.argv.includes('--schrijf')) { const h = readFileSync(pad, 'utf8'); writeFileSync(pad, vooraf(h)); console.log('index.html bijgewerkt'); }
