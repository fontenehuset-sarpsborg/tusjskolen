import { classifyBlenderObject } from '../scene/blenderMapping.ts';
import type {
  MeshOverride,
  ObjectSettings,
  SceneSettings,
  SceneObjectId,
} from '../scene/types';
import { detail, roomStyle, type Room } from './roomStyle.ts';
import { lightingFor, nextPalette, palettes, pick, type Palette } from './palettes.ts';
import { preset } from '../engine/lighting/presets.ts';

export const colorOptions = [
  '#ad7ca6',
  '#d7a99f',
  '#6d91a4',
  '#8d9b79',
  '#c79d68',
  '#ccc3b3',
  '#698e7a',
  '#9e7e9c',
  '#f0d6a5',
  '#7a748e',
];
export const moods = ['Morgen', 'Dagslys', 'Skumring', 'Natt', 'Julelys'];
export function visibleColor(s:SceneSettings, mesh:{name:string; category:SceneObjectId|null; originalColor:string}) {
  const value = s.meshOverrides?.[mesh.name]?.color;
  return value !== undefined ? value ?? mesh.originalColor :
    (mesh.category && s.colorOverrides?.[mesh.category]) || mesh.originalColor;
}

export function editMesh(s: SceneSettings, name: string, patch: MeshOverride) {
  return {
    ...s,
    meshOverrides: {
      ...s.meshOverrides,
      [name]: { ...s.meshOverrides?.[name], ...patch },
    },
  };
}
export function editGroup(
  s: SceneSettings,
  id: SceneObjectId,
  patch: Partial<ObjectSettings>,
  rolling = false,
) {
  const meshOverrides = { ...s.meshOverrides };
  for (const [name, override] of Object.entries(meshOverrides)) {
    if (classifyBlenderObject(name) !== id) continue;
    const next = { ...override };
    if (rolling && override.locked) {
      // null preserves an unedited glTF slot, even when the group later has an override.
      if (next.color === undefined) next.color = s.colorOverrides?.[id] ?? null;
      if (next.material === undefined)
        next.material = s.materialOverrides?.[id] ?? null;
      next.difficulty ??= s.objects.find((o) => o.id === id)?.difficulty;
    } else {
      if (patch.color) delete next.color;
      if (patch.material) delete next.material;
      if (patch.difficulty) delete next.difficulty;
    }
    meshOverrides[name] = next;
  }
  return {
    ...s,
    meshOverrides,
    objects: s.objects.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    colorOverrides: patch.color
      ? { ...s.colorOverrides, [id]: patch.color }
      : s.colorOverrides,
    materialOverrides: patch.material
      ? { ...s.materialOverrides, [id]: patch.material }
      : s.materialOverrides,
  };
}

type Locks = ObjectSettings['locked'];
export function allLocked(locks:Locks) {
  return locks.all || (locks.color && locks.material && locks.difficulty);
}

function unlocked(locks: Locks | undefined, style: MeshOverride) {
  return {
    ...(!locks?.color && {color:style.color}),
    ...(!locks?.material && {material:style.material}),
    ...(!locks?.difficulty && {difficulty:style.difficulty}),
  };
}

function dress(s:SceneSettings, o:ObjectSettings, names:readonly string[], p:Palette, room:Room) {
  const {id,locked} = o;
  if (allLocked(locked)) return s;
  const difficulty = id==='blanket' || id==='rabbit' ? 'Klassisk' :
    pick(['Enkel','Klassisk'] as const);
  const patch = {
    ...(!locked.color && {color:room[id].color}),
    ...(!locked.material && {material:room[id].material}),
    ...(!locked.difficulty && {difficulty}),
  };
  const next = editGroup(s,id,patch,true);
  // editGroup already cloned the individual edits in this category. Protect
  // locked originals before filling special roles within the same group.
  for (const name of names) {
    if (classifyBlenderObject(name)!==id || next.meshOverrides[name]?.locked) continue;
    const extra = detail(name,p);
    if (!extra) continue;
    const fields = unlocked(locked,{...extra,difficulty:'Enkel'});
    next.meshOverrides[name] = {...next.meshOverrides[name],...fields};
  }
  return next;
}

export function rollScene(s:SceneSettings, names:readonly string[] = []) {
  const {chosen,history} = nextPalette(s);
  const room = roomStyle(chosen);
  const next = s.objects.reduce((state,o)=>dress(state,o,names,chosen,room),s);
  const mood = lightingFor(chosen);
  if (next===s && (s.keepLighting || mood===s.mood)) return s;
  return {
    ...next,
    ...(next!==s && {paletteHistory:history}),
    ...(!s.keepLighting && {mood,lights:preset(mood)}),
  };
}

export function rollGroup(s:SceneSettings, id:SceneObjectId, names:readonly string[]) {
  const o = s.objects.find(o=>o.id===id);
  if (!o || allLocked(o.locked)) return s;
  const p = pick(palettes);
  return dress(s,o,names,p,roomStyle(p));
}

export function rollMesh(s: SceneSettings, name: string) {
  const category = classifyBlenderObject(name);
  const locks = s.objects.find(o => o.id === category)?.locked;
  const current = s.meshOverrides?.[name];
  if (current?.locked || (locks && allLocked(locks))) return s;
  const p = pick(palettes);
  const style = detail(name,p) ?? (category ? roomStyle(p)[category] : {color:pick(colorOptions),material:null});
  const patch = unlocked(locks,{...style,difficulty:pick(['Enkel','Klassisk'] as const)});
  return Object.entries(patch).every(([key,value])=>current?.[key as keyof MeshOverride]===value)
    ? s : editMesh(s,name,patch);
}
