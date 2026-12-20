import { validChallenge, validRecent } from '../engine/markers/challenge.ts';
import { shotKinds } from '../engine/lighting/shots.ts';
import { defaultScene } from '../scene/defaults.ts';
import type { SceneSettings } from '../scene/types';
import { normalizeInk } from '../engine/markers/ink.ts';
import { legacyLook, moods, styles } from '../engine/lighting/presets.ts';

type Line = SceneSettings['line'];

// Older exports store one line adjustment. Keep it for the original V10 release.
export function activeLine(scene:SceneSettings, key?:string):Line {
  return !key || key==='V10' ? scene.line : scene.alignments?.[key] ?? defaultScene.line;
}

export function adjustLine(scene:SceneSettings, key:string|undefined, line:Line):SceneSettings {
  if (!key || key==='V10') return {...scene,line};
  return {...scene,alignments:{...scene.alignments,[key]:line}};
}

export function sceneFile(scene:SceneSettings, key?:string) {
  // Export the visible adjustment only, never identifiers of private imports.
  return JSON.stringify({...scene,alignments:undefined,line:activeLine(scene,key)},null,2);
}

export function restoreScene(current:SceneSettings, incoming:SceneSettings, key?:string) {
  const next={...incoming,line:current.line,alignments:current.alignments};
  return adjustLine(next,key,incoming.line);
}

function check(ok:unknown): asserts ok {
  if (!ok) throw Error('Velg en gyldig scene eksportert fra Tusjskolen.');
}
const number = (n:unknown,min:number,max:number) =>
  typeof n==='number' && n>=min && n<=max;
export const validMarkerLimit = (n:unknown) => Number.isInteger(n) && number(n,3,72);
const text = (v:unknown) => typeof v==='string' && v.length<=200 && !/[<>]/.test(v);
const color = (v:unknown) => typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v);
const dictionary = (v:unknown) => !!v && typeof v==='object' && !Array.isArray(v);
const level = (v:string) => ['Enkel','Klassisk','Avansert'].includes(v);
const category = (id:string) => defaultScene.objects.some(o=>o.id===id);

// A user-selected file must be valid *before* applying defaults. In particular,
// an unrecognised file must never reset the room to its starting colours.
export function readSceneFile(raw:string):SceneSettings {
  const s:SceneSettings=JSON.parse(raw);
  check(dictionary(s) && Array.isArray(s.objects) && s.objects.length===defaultScene.objects.length);
  check(category(s.selected) && moods.includes(s.mood));
  check(s.stil === undefined || styles.includes(s.stil));
  check(s.shot===undefined || shotKinds.includes(s.shot));
  check(s.challenge===undefined || validChallenge(s.challenge));
  check(s.recentStudies===undefined || validRecent(s.recentStudies));
  check(s.whiteWidth===undefined || s.whiteWidth===.4 || s.whiteWidth===.7);
  check(s.white===undefined || ['Auto','På','Av'].includes(s.white));
  check(s.door === undefined || number(s.door,0,100));
  check(typeof s.illustration==='boolean' && ['Av','Normal','Høy'].includes(s.shadows));
  check(number(s.light,0,100) && number(s.artistic,0,100) && number(s.contact,0,100));
  check(number(s.extraX,-100,100) && number(s.extraZ,-100,100));
  check(validMarkerLimit(s.markerLimit));
  check(s.markerMethod===undefined || s.markerMethod==='nearest' || s.markerMethod==='layers');
  check(s.line && number(s.line.opacity,0,100) && typeof s.line.dark==='boolean' &&
    number(s.line.x,-25,25) && number(s.line.y,-25,25) && number(s.line.scale,60,140));
  for (const id of Object.keys(defaultScene.lights) as (keyof SceneSettings['lights'])[]) {
    const light=s.lights?.[id];
    check(light && (light.tint===undefined || color(light.tint)) && typeof light.enabled==='boolean' && number(light.kelvin,2000,11000) &&
      number(light.power,0,200) && (light.elevation===undefined || number(light.elevation,5,65)));
  }
  for (const o of s.objects) {
    check(o && category(o.id) && text(o.name) && color(o.color) && text(o.material) && level(o.difficulty));
    check(o.locked && [o.locked.all,o.locked.color,o.locked.difficulty,o.locked.material].every(v=>typeof v==='boolean'));
  }
  check(new Set(s.objects.map(o=>o.id)).size===s.objects.length);
  check(s.ink && [1,2,3].includes(s.ink.passes) && typeof s.ink.wet==='boolean' && number(s.ink.softness,0,100));
  check(s.keepLighting===undefined || typeof s.keepLighting==='boolean');
  check(s.detail===undefined || number(s.detail,0,100));
  for (const [map,valid] of [[s.colorOverrides,color],[s.materialOverrides,text]] as const) {
    if (map===undefined) continue;
    check(dictionary(map));
    for (const [id,v] of Object.entries(map)) check(category(id) && valid(v));
  }
  check(s.meshOverrides===undefined || dictionary(s.meshOverrides));
  for (const m of Object.values(s.meshOverrides??{})) {
    check(dictionary(m) && (m.color==null || color(m.color)) && (m.material==null || text(m.material)) &&
      (m.locked===undefined || typeof m.locked==='boolean') && (m.difficulty===undefined || level(m.difficulty)));
  }
  check(s.paletteTitle===undefined || text(s.paletteTitle));
  check(s.paletteHistory===undefined || (Array.isArray(s.paletteHistory) && s.paletteHistory.every(text)));
  // Never copy arbitrary file metadata or calibration IDs into browser storage.
  const {objects,selected,light,lights,contact,shadows,extraX,extraZ,illustration,line,
    mood,artistic,markerLimit,ink,meshOverrides,colorOverrides,materialOverrides,
    paletteTitle,paletteHistory,keepLighting,detail=defaultScene.detail}=s;
  return {
    ...defaultScene,lights,shadows,contact,extraX,extraZ,illustration,line,
    stil:s.stil ?? legacyLook.stil,door:s.door ?? legacyLook.door,
    objects:defaultScene.objects.map(o=>objects.find(item=>item.id===o.id)!),
    meshOverrides:meshOverrides??{},colorOverrides:colorOverrides??{},selected,mood,light,
    artistic,markerLimit,ink:normalizeInk(ink),detail,
    ...(s.markerMethod && {markerMethod:s.markerMethod}),
    ...(s.shot && {shot:s.shot}),
    ...(s.challenge && {challenge:s.challenge}),
    ...(s.recentStudies && {recentStudies:s.recentStudies}),
    ...(s.whiteWidth && {whiteWidth:s.whiteWidth}),
    ...(s.white && {white:s.white}),
    ...(materialOverrides && {materialOverrides}),
    ...(paletteTitle!==undefined && {paletteTitle}),
    ...(paletteHistory && {paletteHistory}),
    ...(keepLighting!==undefined && {keepLighting}),
  };
}
