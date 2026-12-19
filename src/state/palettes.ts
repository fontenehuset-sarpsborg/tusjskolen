import { honolulu } from '../engine/markers/honolulu.ts';
import type { SceneSettings } from '../scene/types';

// Unlit starting colours. The guide still matches the lit scene against the
// user's paper profile and marker budget, including paper and shadow areas.
const chips = new Map(honolulu.map(p => [p.code, p.hex.toLowerCase()]));
export function chip(code: string) {
  const value = chips.get(code);
  if (!value) throw Error('Ukjent Honolulu-kode '+code);
  return value;
}
export function pick<T>(items: readonly T[]) {
  return items[Math.floor(Math.random()*items.length)];
}

function palette(name: string, quilt: string, frame: string, pillow: string,
                 ribbon: string, wall: string, drape: string, wood: string) {
  return { name, quilt, frame, pillow, ribbon, wall, drape, wood };
}
export type Palette = ReturnType<typeof palette>;

// Give the duvet the biggest colour field. Repeat a contrasting accent on
// the two bows, the framed picture and the flowers, leaving the face light.
export const palettes = [
  palette('Havbris',     'BG114','BV29', 'YR39', 'R412', 'E22', 'B02', 'Y216'),
  palette('Markjordbær', 'R210', 'G113', 'G114', 'R014', 'G43', 'E22', 'YR313'),
  palette('Solblomst',   'Y26',  'BV310','G113', 'BG311', 'G43', 'YR17','Y216'),
  palette('Blåbær',      'BV310','BV29', 'V18',  'Y111', 'V13', 'BV38','YR313'),
  palette('Skogstur',    'G113', 'E415', 'Y216', 'YR112','E22', 'G112','YR313'),
  palette('Lavendel',    'V010', 'BV29', 'R46',  'RV311','V13', 'V18', 'YR39'),
  palette('Fersken',     'YR17', 'G113', 'G114', 'BG311', 'B02', 'YR07','Y216'),
  palette('Vinterlys',   'BV38', 'BV310','V18',  'R46',  'BV31','B02', 'E415'),
  palette('Rosehage',    'RV08', 'V010', 'G113', 'BV38', 'E22', 'V13', 'YR39'),
  palette('Valmue',      'R013', 'BGY24','B08',  'BG114', 'E22', 'Y07', 'YR313'),
  palette('Eplehage',    'G36',  'G114', 'R46',  'R412', 'YG06','E22', 'Y216'),
  palette('Aprikos',     'Y213', 'BV29', 'BV38', 'BG114', 'E22', 'B02', 'YR313'),
];

// A simple separation heuristic for adjacent draws, not a colour measurement.
function distinct(a:string,b:string) {
  const x = Number.parseInt(chip(a).slice(1),16);
  const y = Number.parseInt(chip(b).slice(1),16);
  return [16,8,0].some(shift=>Math.abs(((x>>shift)&255)-((y>>shift)&255))>65);
}

export function nextPalette(s: SceneSettings) {
  // Deal every family once before repeating. A saved scene and undo also
  // restore the draw history. Ignore unfamiliar names from older releases.
  const seen = Array.isArray(s.paletteHistory) ? s.paletteHistory : [];
  const unused = palettes.filter(p => !seen.includes(p.name));
  const pool = unused.length ? unused : palettes.filter(p => p.name !== seen.at(-1));
  const previous = s.colorOverrides?.blanket;
  const fresh = pool.filter(p => chip(p.quilt) !== previous);
  const last = palettes.find(p=>p.name===seen.at(-1));
  const contrast = last && fresh.filter(p=>distinct(p.quilt,last.quilt));
  const varied = contrast?.filter(p=>last && p.frame!==last.frame && p.ribbon!==last.ribbon);
  const chosen = pick(varied?.length ? varied : contrast?.length ? contrast : fresh.length ? fresh : pool);
  const history = [...(unused.length ? seen.slice(-palettes.length) : []),chosen.name];
  return {chosen,history};
}

export function lightingFor(p: Palette) {
  // Very deep night often collapses both the face and quilt to black 120.
  // Keep it available as an explicit choice, including with the light lock.
  if (p.name==='Vinterlys') return pick(['Skumring','Julelys','Dagslys']);
  if (['Valmue','Blåbær','Solblomst','Markjordbær'].includes(p.name)) return pick(['Morgen','Dagslys']);
  return pick(['Dagslys','Dagslys','Morgen','Morgen','Skumring']);
}
