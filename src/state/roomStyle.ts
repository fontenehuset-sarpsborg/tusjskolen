import type { SceneObjectId } from '../scene/types';
import type { Palette } from './palettes.ts';
import { accents, cushions, drapes, frames, ink, pick, separation, tone, type Ink, type Tone } from './harmony.ts';

function finish(code: string, ...materials: string[]) {
  return { color:ink(code).hex, material:pick(materials) };
}

function fresh(options:string[], previous?:string) {
  const others=options.filter(code=>ink(code).hex!==previous?.toLowerCase());
  return pick(others.length ? others : options);
}

// Locked fabrics can all map to the same pen. Always have a contrasting
// fallback even if every first choice coincides with the neighbouring mesh.
function contrast(options:string[], neighbour:string, fallback:string, previous?:string) {
  const choices=options.filter(code=>separation(ink(code),ink(neighbour))>=.07);
  if (choices.length && choices.every(code=>ink(code).hex===previous?.toLowerCase())) return fallback;
  return choices.length ? fresh(choices,previous) : fallback;
}

export function roomStyle(p: Palette, previous:Partial<Record<SceneObjectId,string>>={}, main?:Tone, previousMaterial?:string) {
  // Only targeted material throws exclude a finish. Keep repeats as weights.
  function options(...materials:string[]) {
    if (!previousMaterial) return materials;
    const others=materials.filter(m=>m!==previousMaterial);
    return others.length ? others : materials;
  }
  const vary=(code:string,...materials:string[])=>finish(code,...options(...materials));
  const textile = pick(options('Bomull','Lin','Bomull','Quilt'));
  const rug = contrast([p.drape,p.pillow],p.ribbon,'E22',previous.rug);
  const slippers = contrast([p.quilt,p.pillow,p.drape],rug,rug==='E22' ? p.frame : 'WG10',previous.slippers);
  const table = contrast([p.frame,p.drape],p.wood,'E22',previous.table);
  const bag = contrast([p.frame,p.quilt],p.ribbon,'E22',previous.bag);
  const veryLight=ink(p.quilt).L>.778 || ink(p.pillow).L>.757;
  const fur=main && main.L>.90 ? ['YGY11','WG26'] : veryLight ? ['WG10','WG10','WG10','BV31'] : ['E22','WG10','WG10','BV31'];
  const coat=fresh(fur,previous.rabbit);
  return {
    wall:vary(p.wall,'Matt maling','Kalkmaling'),
    window:finish(fresh(['E22','YGY11'],previous.window), 'Malt tre'),
    bed:finish(p.frame,'Malt tre'),
    blanket:finish(p.quilt,textile),
    rabbit:finish(coat, 'Pels'),
    pillow:vary(p.pillow,'Bomull','Fløyel','Lin'),
    table:vary(table,'Malt tre','Bjørk'),
    lamp:finish(fresh(['E22','Y07','YR17'],previous.lamp), 'Tekstilskjerm'),
    plant:finish(p.leaf, 'Blader'),
    towel:vary(fresh([p.pillow,p.drape],previous.towel), 'Frotté','Lin'),
    slippers:vary(slippers, 'Pels','Ull'),
    decor:vary(p.wood, 'Bjørk','Eik'),
    bag:vary(bag, 'Bomull','Lin'),
    rug:vary(rug, 'Ull','Bomull'),
    curtain:vary(p.drape,'Lin','Bomull'),
    floor:vary(p.wood,'Eik','Bjørk','Furu'),
  } satisfies Record<SceneObjectId,{color:string;material:string}>;
}

export type Room = ReturnType<typeof roomStyle>;
const original = {color:null,material:null};

// A category is an editing scope, not a single physical substance. Preserve
// authored embroidery, multi-colour print slots and small fittings. Match only
// names in the loaded model, never manufacture overrides for absent meshes.
// null keeps the glTF slots. undefined lets the palette choose a colour.
function fixedStyle(name:string) {
  if (/^(Lukkede øyne|Nese|Tøffeløye|Skuff$|Hank|Listfeste|Knagg(?:\.|$)|Hengsel|Dørskilt|Dørvrider|Gulvteppe .*søm)/i.test(name))
    return null;
  if (/^(Trekkule|Pæreholder|Skjerm|Bryter|Vegglysperle|Snor)/i.test(name)) return null;
  if (/^Jord$/i.test(name)) return {code:'E415',material:'Jord'};
  if (/^Blomst\.003$/i.test(name)) return {code:'Y111',material:'Matt maling'};
  if (/^(Gardinbånd\.00[23]|Gulrotstilk)/i.test(name)) return {code:'G113',material:'Blader'};
  if (/^(Gardinbånd|Båndfold)/i.test(name)) return {code:'Y213',material:'Bomull'};
  if (/^(Madrass|Tøffelsåle)/i.test(name)) return {code:'E22',material:'Bomull'};
  if (/^Rammebakside/i.test(name)) return {code:'E22',material:'Malt tre'};
}

export function fixedDetailColor(name:string) {
  return fixedStyle(name)!==undefined;
}

// When a detail echoes a different part of the room, that part is an anchor
// on single throws. Vary the detail around it, never around the last result,
// so repeated clicks cannot drift away from the room's palette.
function nearby(code:string, pool:readonly Ink[], previous?:string) {
  if (!previous) return code;
  const anchor=ink(code), current=tone(previous);
  const options=pool.filter(p=>separation(p,current)>=.045);
  options.sort((a,b)=>separation(a,anchor)-separation(b,anchor));
  return options.length ? pick(options.slice(0,3)).code : code;
}

export function detail(name:string, p:Palette, previous?:string) {
  const fixed=fixedStyle(name);
  if (fixed!==undefined) return fixed ? finish(fixed.code,fixed.material) : original;
  if (/^(Veskesløyfe|Sløyfebånd|Sløyfeknute på veske|Hårsløyfe)/i.test(name))
    return finish(nearby(p.ribbon,accents,previous),'Bomull');
  if (/^(Sløyfe|Bildesløyfe|Bildehjerte)/i.test(name)) return finish(p.ribbon,'Bomull');
  if (/^Blomst(?:\.|$)/i.test(name)) return finish(nearby(p.ribbon,accents,previous),'Matt maling');
  if (/^Gulvteppe .*blomst/i.test(name)) return finish(nearby(p.ribbon,accents,previous),'Ull');
  if (/^(Urne|Vase|Lampeskaft)/i.test(name)) return finish(nearby(p.pillow,cushions,previous),'Keramikk');
  if (/^(Gardinlist|Dørblad)/i.test(name)) return finish(p.wood,'Bjørk');
  if (/^Bilderamme/i.test(name)) return finish(nearby(p.frame,frames,previous),'Malt tre');
  if (/^Veskeklaff/i.test(name)) return finish(nearby(p.drape,drapes,previous),'Lin');
  if (/^(Lampefot|Veggfeste|Lampearm)/i.test(name)) return finish(p.wood,'Malt tre');
  return undefined;
}
