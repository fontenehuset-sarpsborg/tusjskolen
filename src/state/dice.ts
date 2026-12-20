import type { SceneSettings } from '../scene/types';
import { shotFor, shotKinds, type ShotKind } from '../engine/lighting/shots.ts';
import { nextStudy } from '../engine/markers/challenge.ts';
import { pick } from './harmony.ts';

export const creativeModes = ['Vakkert','Kult','Utfordring','Stemning'] as const;
export type CreativeMode = typeof creativeModes[number];
export type RollField = 'color' | 'material' | 'difficulty';
export const practiceOptions = {
  mix:'Av og til', one:'Én tusj', two:'To tusjer', free:'Ingen', keep:'Behold nåværende',
};
export type RollPlan = Record<RollField | 'lighting',boolean> & {
  mode?: CreativeMode;
  shot?: ShotKind;
  practice?: keyof typeof practiceOptions;
};
export const colorsOnly: RollPlan = {color:true, material:false, difficulty:false, lighting:false};
export const defaultPlan: RollPlan = {...colorsOnly, lighting:true, practice:'mix'};
export const everything: RollPlan = {...defaultPlan, material:true, difficulty:true};
export const diceKey='tusjskolen-dice-v1';

// Choosing a direction starts with colour and light. The checkboxes and
// fixed shot in Valg can constrain subsequent throws in that direction.
export function selectMode(plan:RollPlan, mode?:CreativeMode):RollPlan {
  const base={...defaultPlan,material:plan.material,difficulty:plan.difficulty};
  if(!mode)return base;
  if(mode!=='Utfordring')return {...base,mode,practice:'free'};
  const practice=plan.practice==='one'||plan.practice==='two' ? plan.practice : undefined;
  const {practice:_,...study}=base;
  return {...study,mode,...(practice && {practice})};
}

// Preferences belong to the tool. Undoing a drawing must not change the next throw.
export function loadPlan(): RollPlan {
  try {
    const value=JSON.parse(localStorage.getItem(diceKey) ?? 'null');
    const fields=Object.keys(colorsOnly) as (RollField|'lighting')[];
    if (fields.every(k=>typeof value?.[k]==='boolean') && fields.some(k=>value[k])) {
      const mode:CreativeMode|undefined=creativeModes.includes(value.mode) &&
        (value.mode!=='Utfordring'||value.color) ? value.mode : undefined;
      const practice=mode==='Utfordring' ?
        (value.practice==='one'||value.practice==='two' ? value.practice : undefined) :
        mode ? 'free' : typeof value.practice==='string' && Object.hasOwn(practiceOptions,value.practice)
          ? value.practice : undefined;
      return {
        color:value.color, material:value.material, difficulty:value.difficulty, lighting:value.lighting,
        ...(mode && {mode}),
        ...(shotKinds.includes(value.shot) && {shot:value.shot}),
        ...(practice && {practice}),
      };
    }
  } catch { /* Local storage may be disabled. */ }
  return defaultPlan;
}

// Pick the light first so the palette can adapt to night or a hard shadow.
// Occasional studies last one roll. A free roll has a 1/3 chance of being
// followed by a study, for an average of one study per four casts.
export function rollLook(s:SceneSettings,plan:RollPlan) {
  const practice=plan.color && s.illustration ? plan.practice : undefined;
  let count=0;
  if (practice==='mix' && !s.challenge?.length && Math.random()<1/3)
    count=Math.random()<1/3 ? 1 : 2;
  if (practice==='one') count=1;
  if (practice==='two') count=2;
  let next=s;
  if (plan.lighting) {
    // A single ink benefits more from a clean cast shadow than coloured gels.
    const mono=count===1 || ((!practice || practice==='keep') && s.challenge?.length===1);
    const choices=shotKinds.filter(k=>k!==s.shot && (s.shadows!=='Av' || k!=='Slagskygge'));
    const studies=choices.filter(k=>k==='Hovedlys' || k==='Slagskygge');
    next={...s,...shotFor(s,plan.shot ?? pick(mono && studies.length ? studies : choices))};
  }
  if (count===1 || count===2) return {...next,...nextStudy(count,next)};
  if ((practice==='free' || practice==='mix') && s.challenge?.length) return {...next,challenge:[]};
  return next;
}

export function sampleColors(scene:SceneSettings) {
  const last=Array.isArray(scene.paletteHistory) ? scene.paletteHistory.at(-1) : null;
  const values=typeof last==='string' ? last.split('/') : [];
  if (values.length!==6 || values.some(c=>!/^#[0-9a-f]{6}$/i.test(c))) return [];
  return [values[0],values[5],values[1],values[2],values[3]];
}

// One visible object can consist of multiple Blender meshes. The groups here
// are deliberately narrower than a whole category such as curtain or decor.
export const anchors=[
  {label:'Dyne', id:'blanket', match:/^Dyne(?: |\.|$)/},
  {label:'Sløyfe', id:'decor', match:/^(Sløyfe|Sløyfeknute|Hårsløyfe)(?:\.\d+)?$/},
  {label:'Seng', id:'bed', match:/^(Hodegavl|Fotgavl)(?:\.\d+)?$/},
  {label:'Pute', id:'pillow', match:/^Hodepute(?:\.\d+)?$/},
  {label:'Gardin', id:'curtain', match:/^Gardin(?:\.\d+)?$/},
] as const;

export function toggleAnchor(scene:SceneSettings,names:string[]) {
  if (!names.length) return scene;
  const meshOverrides={...scene.meshOverrides};
  const locked=!names.every(n=>meshOverrides[n]?.locked);
  for (const name of names) meshOverrides[name]={...meshOverrides[name],locked};
  return {...scene,meshOverrides};
}
