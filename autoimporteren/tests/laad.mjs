import { readFileSync } from 'node:fs';
const lees = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
export function laadData() {
  return { bpm: lees('../data/bpm.json'), jaren: { 2026: lees('../data/2026.json'), 2027: lees('../data/2027.json') }, landen: lees('../data/landen.json') };
}
export { lees };
