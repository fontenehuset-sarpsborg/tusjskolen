import type { SceneObjectId } from '../scene/types';
import { chip, pick, type Palette } from './palettes.ts';

function finish(code: string, ...materials: string[]) {
  return { color:chip(code), material:pick(materials) };
}

export function roomStyle(p: Palette) {
  const textile = pick(['Bomull','Lin','Bomull','Quilt']);
  const rug = pick([p.drape,p.pillow]);
  const slippers = pick([p.quilt,p.pillow,p.drape].filter(code=>code!==rug));
  const table = p.name==='Vinterlys' ? 'B02' : pick([p.frame,p.drape]);
  return {
    wall:finish(p.wall,'Matt maling','Kalkmaling'),
    window:finish(pick(['E22','YGY11']), 'Malt tre'),
    bed:finish(p.frame,'Malt tre'),
    blanket:finish(p.quilt,textile),
    rabbit:finish(pick(['E22','WG10','WG10','BV31']), 'Pels'),
    pillow:finish(p.pillow,'Bomull','Fløyel','Lin'),
    table:finish(table,'Malt tre','Bjørk'),
    lamp:finish(pick(['E22','Y07','YR17']), 'Tekstilskjerm'),
    plant:finish(pick(['G113','G114','G310']), 'Blader'),
    towel:finish(pick([p.pillow,p.drape]), 'Frotté','Lin'),
    slippers:finish(slippers, 'Pels','Ull'),
    decor:finish(p.wood, 'Bjørk','Eik'),
    bag:finish(pick([p.frame,p.quilt]), 'Bomull','Lin'),
    rug:finish(rug, 'Ull','Bomull'),
    curtain:finish(p.drape,'Lin','Bomull'),
    floor:finish(p.wood,'Eik','Bjørk','Furu'),
  } satisfies Record<SceneObjectId,{color:string;material:string}>;
}

export type Room = ReturnType<typeof roomStyle>;
const original = {color:null,material:null};

// A category is an editing scope, not a single physical substance. Preserve
// authored embroidery, multi-colour print slots and small fittings. Match only
// names in the loaded model, never manufacture overrides for absent meshes.
export function detail(name:string, p:Palette) {
  if (/^(Lukkede øyne|Nese|Tøffeløye|Skuff$|Hank|Listfeste|Knagg(?:\.|$)|Hengsel|Dørskilt|Dørvrider|Gulvteppe .*søm)/i.test(name))
    return original;
  if (/^(Blomst\.003|Jord)$/i.test(name))
    return name==='Jord' ? finish('E415','Jord') : finish('Y111','Matt maling');
  if (/^(Gardinbånd\.00[23]|Gulrotstilk)/i.test(name)) return finish('G113','Blader');
  if (/^(Gardinbånd|Båndfold)/i.test(name)) return finish('Y213','Bomull');
  if (/^(Sløyfe|Veskesløyfe|Hårsløyfe|Bildesløyfe|Bildehjerte)/i.test(name))
    return finish(p.ribbon,'Bomull');
  if (/^Blomst(?:\.|$)/i.test(name)) return finish(p.ribbon,'Matt maling');
  if (/^Gulvteppe .*blomst/i.test(name)) return finish(p.ribbon,'Ull');
  if (/^(Urne|Vase|Lampeskaft)/i.test(name)) return finish(p.pillow,'Keramikk');
  if (/^(Madrass|Tøffelsåle)/i.test(name)) return finish('E22','Bomull');
  if (/^(Gardinlist|Dørblad)/i.test(name)) return finish(p.wood,'Bjørk');
  if (/^Rammebakside/i.test(name)) return finish('E22','Malt tre');
  if (/^Bilderamme/i.test(name)) return finish(p.frame,'Malt tre');
  if (/^Veskeklaff/i.test(name)) return finish(p.drape,'Lin');
  if (/^(Lampefot|Veggfeste|Lampearm)/i.test(name)) return finish(p.wood,'Malt tre');
  if (/^(Trekkule|Pæreholder|Skjerm|Bryter|Vegglysperle|Snor)/i.test(name)) return original;
  return undefined;
}
