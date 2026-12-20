import type { CreativeMode } from '../../state/dice.ts';
import type { SceneSettings } from '../../scene/types';
import { moodSettings, doorMood } from './presets.ts';
import { shotFor, type ShotKind } from './shots.ts';

const pick = <T>(xs:readonly T[]) => xs[Math.floor(Math.random()*xs.length)];
const range = (lo:number,hi:number) => lo+Math.floor(Math.random()*(hi-lo+1));
const chance = (p:number) => Math.random()<p;

function direction(mode:CreativeMode, shadows:boolean, count:number):ShotKind {
  if (mode==='Vakkert') return chance(.60) ? 'Mykt lys' : pick(['To lys','Tre lys'] as const);
  if (mode==='Stemning') return chance(.53) ? 'Hovedlys' : 'To lys';
  if (mode==='Kult') return shadows && chance(.24) ? 'Slagskygge' : pick(['Tre lys','To lys'] as const);
  // A distinct boundary gives both a one-pen study and a layered pair
  // somewhere to switch from light to dark without relying on hue.
  return shadows && chance(count===1 ? .24 : .32) ? 'Slagskygge' : 'Hovedlys';
}

function doorway(wide:boolean) {
  const patch=moodSettings(doorMood);
  patch.door=wide ? range(69,98) : range(36,58);
  patch.lights.ambient.power=wide ? range(19,28) : range(14,23);
  patch.lights.window.power=range(9,19);
  return patch;
}

// Vary the balance around the hue pairs rather than drawing three
// unrelated colours. Keep the complementary warm and cold pools distinct.
function gel(rgb:string) {
  return '#'+[1,3,5].map(i=>{
    const c=parseInt(rgb.slice(i,i+2),16);
    return Math.min(255,Math.max(0,c+range(-14,14))).toString(16).padStart(2,'0');
  }).join('');
}

/** One candidate. Never change shadow quality, paper style or user exposure. */
export function creativeLight(s:SceneSettings,mode:CreativeMode,count:0|1|2,fixed?:ShotKind):Partial<SceneSettings> {
  const shot=fixed ?? direction(mode,s.shadows!=='Av',count);
  if (shot==='Mykt lys') return shotFor(s,shot);
  if (shot==='Slagskygge') {
    if (s.illustration && mode!=='Kult' && chance(.47)) return {shot,...doorway(true)};
    const morning=chance(.64);
    const patch=moodSettings(morning ? 'Morgen' : 'Dagslys');
    patch.lights.ambient.power=range(17,29);
    patch.lights.window.power=range(174,200);
    patch.lights.window.elevation=morning ? range(8,19) : range(23,36);
    return {shot,...patch};
  }
  if (shot==='Hovedlys') {
    if (s.illustration && chance(mode==='Stemning' ? .64 : .51)) return {shot,...doorway(false)};
    // A bedside light reaches the face and the foot of the bed. Wall
    // light alone can leave too little separation in a limited ink study.
    if (count || chance(.67)) {
      const patch=moodSettings('Natt');
      patch.lights.window.enabled=false;
      patch.lights.ambient.power=range(15,27);
      patch.lights.table.power=range(72,113);
      patch.lights.table.kelvin=100*range(24,38);
      return {shot,...patch};
    }
    return shotFor(s,shot);
  }

  const trio=shot==='Tre lys';
  if (mode==='Vakkert') {
    // Soft honey on the upper folds, with a cool fill towards the window.
    const patch=moodSettings('Skumring');
    const {ambient,window,table,wall}=patch.lights;
    ambient.power=range(35,54);
    window.power=range(39,69);
    window.elevation=range(9,29);
    table.power=range(64,92);
    wall.enabled=trio;
    wall.power=range(45,68);
    return {shot,...patch};
  }

  if (!trio && mode==='Stemning' && s.illustration && chance(.46)) {
    // A second pool of warm light where the hall beam meets the bedside lamp.
    const patch=moodSettings('Julelys');
    patch.door=range(28,48);
    patch.lights.window.enabled=false;
    patch.lights.wall.enabled=false;
    patch.lights.ambient.power=range(22,34);
    patch.lights.table.power=range(65,87);
    return {shot,...patch};
  }
  if (mode==='Utfordring') return shotFor(s,shot);

  const dusk=mode==='Stemning';
  const patch=moodSettings(trio ? 'Natt' : 'Skumring');
  const [side,key,accent]=dusk ?
    pick([['#ff7d6a','#ffca6f','#ab71ff'],['#1977ff','#ff8830','#ed8fc3']]) :
    pick([['#13def0','#ff3baa','#ffd656'],['#28f6c0','#ff8955','#bc54ff'],
      ['#885aff','#ffb457','#ff68a6'],['#4687ff','#ff59b7','#5be2d7']]);
  const {ambient,window,table,wall}=patch.lights;
  ambient.power=dusk ? range(22,35) : range(14,23);
  window.tint=gel(side);
  window.power=trio ? range(70,99) : range(38,102);
  window.elevation=trio ? range(15,35) : range(8,22);
  table.tint=gel(key);
  table.power=range(81,116);
  wall.enabled=trio;
  // On two-light shots echo the third hue faintly in the shadows.
  if (!dusk && !trio) ambient.tint=gel(accent);
  if (trio) {
    wall.tint=gel(accent);
    wall.power=range(96,128);
  }
  return {shot,...patch};
}
