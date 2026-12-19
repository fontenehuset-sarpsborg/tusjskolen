import type { SceneSettings } from '../scene/types';

export type RollField = 'color' | 'material' | 'difficulty';
export type RollPlan = Record<RollField | 'lighting',boolean>;
export const colorsOnly: RollPlan = {color:true, material:false, difficulty:false, lighting:false};
export const everything: RollPlan = {color:true, material:true, difficulty:true, lighting:true};
export const diceKey='tusjskolen-dice-v1';

// Preferences belong to the tool. Undoing a drawing must not change the next throw.
export function loadPlan(): RollPlan {
  try {
    const value=JSON.parse(localStorage.getItem(diceKey) ?? 'null');
    const fields=Object.keys(colorsOnly) as (keyof RollPlan)[];
    if (fields.every(k=>typeof value?.[k]==='boolean') && fields.some(k=>value[k]))
      return {color:value.color, material:value.material, difficulty:value.difficulty, lighting:value.lighting};
  } catch { /* Local storage may be disabled. */ }
  return colorsOnly;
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
