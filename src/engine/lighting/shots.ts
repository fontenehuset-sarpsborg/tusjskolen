import type { SceneSettings } from '../../scene/types';
import { moodSettings, doorMood, type Lights } from './presets.ts';

export const shotKinds = ['Mykt lys','Slagskygge','Hovedlys','To lys','Tre lys'] as const;
export type ShotKind = typeof shotKinds[number];

// Sliding the door after a daytime roll must not move the sun.
export function hardWindow(s:SceneSettings) {
  return s.shot==='Slagskygge' && s.mood!==doorMood;
}

// Non-ambient lights have distinct jobs. The broad window describes the
// duvet, the bedside lamp shapes the face and the wall lamp separates the
// headboard from the back wall. Pick related gels, never three arbitrary RGBs.
const gels = [
  ['#639aff','#ffb457','#ff68a6'],
  ['#885aff','#ff9573','#4edfcf'],
  ['#47cbdf','#ff6896','#ffcd63'],
  ['#ff8464','#83c9ff','#ee71ff'],
  ['#738aff','#f674d5','#ffe578'],
  ['#6adbbe','#ff9e55','#a887ff'],
  ['#f687bc','#ffcd71','#75bcff'],
  ['#eca560','#66d4d9','#f86e93'],
] as const;
const pick = <T>(items:readonly T[]) => items[Math.floor(Math.random()*items.length)];
const range = (lo:number,hi:number) => lo + Math.floor(Math.random()*(hi-lo+1));
const kelvin = (lo:number,hi:number) => 100*range(lo/100, hi/100);

function source(power:number, kelvin:number, tint?:string):Lights['table'] {
  // A manually re-enabled source should light up at a usable strength.
  return {enabled:power>0,power:power || 85,kelvin,...(tint && {tint})};
}

export function shotFor(s:SceneSettings, kind:ShotKind):Partial<SceneSettings> {
  const choices = kind==='Mykt lys' ? ['Morgen','Dagslys'] :
    kind==='Slagskygge' ? ['Morgen','Dagslys',...(s.illustration ? [doorMood] : [])] :
    kind==='Hovedlys' ? ['Natt','Skumring',...(s.illustration ? [doorMood] : [])] :
    ['Natt','Skumring','Julelys'];
  const mood = pick(choices.filter(choice=>choice!==s.mood));
  const patch = {...moodSettings(mood),shot:kind};
  const lights = patch.lights;
  const morning = mood==='Morgen';

  if (mood===doorMood) {
    // A narrow golden stripe for a single subject, a broad cut across
    // multiple objects for studying how a cast shadow continues on fabric.
    patch.door = kind==='Slagskygge' ? range(63,100) : range(32,60);
    lights.ambient.power = range(12,28);
    lights.window.power = range(9,21);
  } else if (kind==='Mykt lys' || kind==='Slagskygge') {
    const hard = kind==='Slagskygge';
    lights.ambient = source(hard ? range(16,29) : range(76,115), kelvin(5300,8500));
    lights.window = {
      ...source(hard ? range(162,200) : range(83,134),morning ? kelvin(3300,4900) : kelvin(5400,8000)),
      elevation:morning ? range(7,22) : range(23,hard ? 36 : 48),
    };
  } else if (kind==='Hovedlys') {
    const table = mood==='Natt';
    lights.ambient = source(table ? range(10,22) : range(22,34), kelvin(8400,11000));
    lights.window = source(0,10000);
    lights.table = source(table ? range(58,118) : 0,kelvin(2300,4000));
    lights.wall = source(table ? 0 : range(91,167),kelvin(2400,4200));
  } else {
    const trio = kind==='Tre lys';
    const [side,key,accent] = pick(gels.filter(([color])=>color!==s.lights.window.tint));
    const bothLamps = !trio && mood==='Julelys';
    lights.ambient = source(range(14,31),kelvin(7800,10200));
    lights.window = bothLamps ? source(0,9000) :
      {...source(range(66,111),6500,side),elevation:range(9,42)};
    lights.table = source(range(61,105),6500,key);
    lights.wall = trio || bothLamps ? source(range(82,168),6500,trio ? accent : side) : source(0,2700);
  }
  return patch;
}
