import fs from 'node:fs';
import { laadTarieven } from '../js/engine.js';
const dir = new URL('../data/', import.meta.url);
export const JAREN = [2025, 2026, 2027, 2028];
export function laadAlles() {
  const d = {};
  for (const j of JAREN) d[j] = JSON.parse(fs.readFileSync(new URL(`${j}.json`, dir), 'utf8'));
  laadTarieven(d);
  return d;
}
