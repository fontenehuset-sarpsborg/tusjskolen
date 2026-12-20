import type { SceneSettings } from '../../scene/types';
import { greyscale, ink, pick, tone } from '../../state/harmony.ts';
import { challengeStops, nextStudy } from './challenge.ts';
import { honolulu } from './honolulu.ts';

// Test the exact order used by the study shader and the guide, including
// the dry A+B overlap between B and B+B. A hue change alone is insufficient.
function contrast(challenge:string[]) {
  const ramp=challengeStops({challenge}).map(({hex})=>{
    const paint=tone(hex);
    return {light:paint.L,grey:greyscale(paint)};
  });
  let gap=1;
  for (let i=1;i<ramp.length;i++) {
    const a=ramp[i-1], b=ramp[i];
    gap=Math.min(gap,a.light-b.light,a.grey-b.grey);
  }
  if (ramp.length<2 || gap<=0) return 0;
  // Ignore the jump from bare paper to the first ink when checking how
  // much modelling the layers themselves can provide. Cap the reward so
  // small differences between good pairs don't eliminate variety.
  const span=ramp[1].light-ramp[ramp.length-1].light;
  const mono=challenge.length===1;
  return Math.min(1,gap/(mono ? .08 : .064),span/(mono ? .21 : .37));
}

export function studyScore(s:SceneSettings):number {
  return contrast(s.challenge??[]);
}

// Build once, lazily, from the same 72 digital chips as the live scene.
// User measurements remain in the tutorial and never modify a saved roll.
function options() {
  const inks=honolulu.map(p=>ink(p.code)).filter(p=>p.chroma>=.055);
  const singles=inks.filter(p=>p.L>=.52 && p.L<=.72).map(p=>[p.code]);
  const lights=inks.filter(p=>p.L>=.72 && p.L<=.85);
  const darks=inks.filter(p=>p.L>=.46 && p.L<=.64);
  const pairs=lights.flatMap(a=>darks.map(b=>[a.code,b.code]));
  return {
    one:singles.filter(c=>contrast(c)>=.8),
    two:pairs.filter(c=>contrast(c)>=.8),
  };
}
let pool:ReturnType<typeof options> | undefined;

export function creativeStudy(s:SceneSettings,count:1|2): Pick<SceneSettings,'challenge'|'recentStudies'> {
  pool??=options();
  const recent=s.recentStudies??[];
  const used=new Set(recent.map(c=>c.join('/')));
  const sets=count===1 ? pool.one : pool.two;
  const fresh=sets.filter(c=>!used.has(c.join('/')) && !c.some(code=>s.challenge?.includes(code)));
  if (!fresh.length) return nextStudy(count,s);
  const lamp=s.door>0 || [s.lights.table,s.lights.wall].some(l=>l.enabled && l.power>0);
  // In a pool of light, prefer warm highlights and a cool shadow. A
  // daylight exercise may also use a cool highlight or two related hues.
  const warm=count===2 && lamp ? fresh.filter(([a,b])=>
    (ink(a).hue<100 || ink(a).hue>330) && ink(b).hue>=160 && ink(b).hue<=315) : [];
  const challenge=[...pick(warm.length ? warm : fresh)];
  return {challenge,recentStudies:[...recent.slice(-3),challenge]};
}
