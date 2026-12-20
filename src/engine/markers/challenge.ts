import { lab } from './oklab.ts';
import { honolulu } from './honolulu.ts';
import { calibratedPens, sampleKey, type Profile } from '../calibration/profile.ts';
import type { SceneSettings } from '../../scene/types';

const chart = new Set(honolulu.map(p=>p.code));
export function validChallenge(v:unknown):v is string[] {
  return Array.isArray(v) && v.length<=2 && new Set(v).size===v.length &&
    v.every(code=>typeof code==='string' && chart.has(code));
}

// Keep enough headroom to see a second dry coat. Pale lights and cooler,
// deeper midtones give a legible value hierarchy without identifying hue.
const middle = ['BV310','V010','G114','G013','R210','BG114','BV29','YR313','R46','BG311','B114','G113'];
const lights = ['YR17','YR07','Y26','Y07','YR39','RV08','R28','V18','B08','G36'];
const depths = ['BV310','BV29','B114','G315','V010','RV314','G114','B115','R514'];
export function validRecent(v:unknown):v is string[][] {
  return Array.isArray(v) && v.length<=4 && v.every(x=>validChallenge(x) && x.length>0);
}

function drawStudy(sets:string[][], s:SceneSettings) {
  // Free-colour rolls in between should not erase recent exercises.
  const recent=new Set(s.recentStudies?.map(prev=>prev.join('/')));
  const fresh=sets.filter(codes=>!recent.has(codes.join('/')));
  const choices=fresh.length ? fresh : sets;
  return [...choices[Math.floor(Math.random()*choices.length)]];
}

export function pickChallenge(count:1|2,s:SceneSettings) {
  const [a,b]=s.challenge??[];
  if (count===1) return drawStudy(middle.filter(code=>code!==a).map(code=>[code]),s);
  const golden = s.door>0 || s.mood==='Natt' || s.stil==='Blåtime';
  const pairs = readablePairs.filter(([first,second])=>first!==a && second!==b && (!golden || /^[YR]/.test(first)));
  const options = pairs.length ? pairs : readablePairs;
  return drawStudy(options,s);
}

export function nextStudy(count:1|2,s:SceneSettings) {
  const challenge=pickChallenge(count,s);
  return {challenge,recentStudies:[...(s.recentStudies??[]).slice(-3),challenge]};
}

export function usesWhite(s:SceneSettings) {
  if (!s.illustration || s.challenge?.length || s.stil==='3D' || s.white==='Av') return false;
  if (s.white==='På') return true;
  // An opaque final accent needs a lit edge against darker ink. Keep a
  // quiet diffuse study on bare paper. Brightness is tested per pixel too.
  const {table,wall,extra,window}=s.lights;
  const accent = [table,wall,extra].some(l=>l.enabled && l.power>=35);
  const raking = window.enabled && window.power>55 && (window.elevation??31)<25;
  return s.door>5 || (accent && (s.stil==='Blåtime' || s.shot==='To lys' || s.shot==='Tre lys'
    || s.shot==='Hovedlys' || s.mood==='Natt' || s.mood==='Julelys')) || (s.shot==='Slagskygge' && raking);
}

// Dry layers increase optical density. RGB swatches and diminishing pickup
// approximate the effect. A measured stack can replace it in the tutorial.
export function challengeStops(s:Pick<SceneSettings,'challenge'>,profile?:Profile) {
  const codes = s.challenge;
  if (!validChallenge(codes) || !codes.length) return [];
  const [a,b] = codes;
  const swatches = new Map(calibratedPens(profile).map(p=>[p.code,p.hex]));
  const combinations = b ? [[],[a],[a,a],[b],[a,b],[b,b]] : [[],[a],[a,a],[a,a,a]];
  return combinations.map(codes=>{
    if (!codes.length) return {codes,hex:'#fffdfa'};
    const measured = profile?.samples[sampleKey(codes,false)];
    if (measured) return {codes,hex:measured};
    if (codes.length===1) return {codes,hex:swatches.get(codes[0])!};
    const rgb=codes.map(code=>Number.parseInt(swatches.get(code)!.slice(1),16));
    const hex = [16,8,0].map(shift=>{
      const channel = (i:number)=>(rgb[i]>>shift & 255)/255;
      const value = channel(0)*channel(1)**(codes[0]===codes[1] ? .67 : .78)
        *(rgb.length===3 ? channel(2)**.53 : 1);
      return Math.round(value*255).toString(16).padStart(2,'0');
    }).join('');
    return {codes,hex:'#'+hex};
  });
}

// Make the six values distinguishable even in greyscale. Evaluate our
// digital swatches once, not on each roll. Paper samples can still vary.
const readablePairs = lights.flatMap(first=>depths.flatMap(second=>{
  if (!(/^[YR]/.test(first) ? /^(B|V|G)/ : /^(BV|RV|R)/).test(second)) return [];
  const challenge = [first,second];
  const values = challengeStops({challenge}).map(({hex})=>{
    const rgb=Number.parseInt(hex.slice(1),16);
    return lab(rgb>>16,rgb>>8 & 255,rgb & 255).L;
  });
  return values.every((v,i)=>!i || values[i-1]-v>=.04) ? [challenge] : [];
}));
