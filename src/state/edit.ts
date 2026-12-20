import { classifyBlenderObject } from '../scene/blenderMapping.ts';
import type {
  MeshOverride,
  ObjectSettings,
  SceneSettings,
  SceneObjectId,
} from '../scene/types';
import { detail, fixedDetailColor, roomStyle, type Room } from './roomStyle.ts';
import { nextPalette, surfaceName, type Palette, type Surface } from './palettes.ts';
import { pick } from './harmony.ts';
import {candidateCount, creativeLook, creativeScore, studySize} from './creative.ts';
import { colorsOnly, defaultPlan, rollLook, type RollField, type RollPlan } from './dice.ts';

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
      if (patch.color && next.color === undefined) next.color = s.colorOverrides?.[id] ?? null;
      if (patch.material && next.material === undefined)
        next.material = s.materialOverrides?.[id] ?? null;
      if (patch.difficulty) next.difficulty ??= s.objects.find((o) => o.id === id)?.difficulty;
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

function filterFields(locks:Locks, plan:RollPlan) {
  return {
    color:plan.color && !locks.all && !locks.color,
    material:plan.material && !locks.all && !locks.material,
    difficulty:plan.difficulty && !locks.all && !locks.difficulty,
  };
}

type Fields = ReturnType<typeof filterFields>;
function selectedFields(active:Fields, style:MeshOverride):MeshOverride {
  return {
    ...(active.color && {color:style.color}),
    ...(active.material && {material:style.material}),
    ...(active.difficulty && {difficulty:style.difficulty}),
  };
}

// Compare the resolved values. Moving a value from a group to one mesh
// should never consume an undo step or count as a fresh palette.
function changed(a:SceneSettings, b:SceneSettings, id:SceneObjectId, name:string, field:RollField) {
  function value(s:SceneSettings) {
    const override=s.meshOverrides?.[name]?.[field];
    if (override!==undefined) return override;
    if (field==='color') return s.colorOverrides?.[id] ?? null;
    if (field==='material') return s.materialOverrides?.[id] ?? null;
    return s.objects.find(o=>o.id===id)?.difficulty;
  }
  return value(a)!==value(b);
}

function dress(s:SceneSettings, o:ObjectSettings, names:readonly string[], p:Palette, room:Room,
               plan:RollPlan, singleGroup=false) {
  const {id,locked}=o;
  const active=filterFields(locked,plan);
  const members=names.filter(n=>classifyBlenderObject(n)===id && !s.meshOverrides?.[n]?.locked);
  if (!Object.values(active).some(Boolean) || (names.length && !members.length)) return s;
  const difficulty=singleGroup ? nextLevel(o.difficulty) :
    id==='blanket' || id==='rabbit' ? 'Klassisk' : pick(['Enkel','Klassisk'] as const);
  const patch={
    ...(active.color && {color:room[id].color}),
    ...(active.material && {material:room[id].material}),
    ...(active.difficulty && {difficulty}),
  };
  const next=editGroup(s,id,patch,true);
  for (const name of members) {
    const extra=detail(name,p);
    if (!extra) continue;
    const fields=selectedFields(active,{...extra,difficulty:singleGroup?difficulty:'Enkel'});
    next.meshOverrides[name]={...next.meshOverrides[name],...fields};
  }
  if (members.length && !members.some(name=>fields.some(f=>active[f] && changed(s,next,id,name,f)))) return s;
  return next;
}

const fields:RollField[]=['color','material','difficulty'];
const nextLevel=(current?:ObjectSettings['difficulty'])=>
  pick((['Enkel','Klassisk','Avansert'] as const).filter(level=>level!==current));

function candidate(s:SceneSettings, meshes:readonly Surface[], plan:RollPlan, count:0|1|2) {
  const look=plan.mode ? creativeLook(s,plan,count) : rollLook(s,plan);
  if (!plan.color && !plan.material && !plan.difficulty) return look;
  const {chosen,title,history,primary}=nextPalette({...look,keepLighting:true,direction:plan.mode},meshes,
    plan.color ? undefined : null);
  const names=meshes.map(surfaceName);
  const room=roomStyle(chosen,{},primary);
  let next=s.objects.reduce((state,o)=>dress(state,o,names,chosen,room,plan),look);
  const freshColor=plan.color && next!==look && (!names.length ?
    next.colorOverrides!==s.colorOverrides : names.some(name=>{
      const id=classifyBlenderObject(name);
      return id && changed(s,next,id,name,'color');
    }));
  if (freshColor) next={...next,paletteHistory:history,paletteTitle:title};
  // An incidental study must not change a completely locked drawing.
  else if (next===look && !plan.lighting && plan.practice==='mix') return s;
  return next;
}

// All proposals start with the same immutable snapshot. Only the winner
// reaches the editor, so one click creates one palette entry and one undo.
export function rollScene(s:SceneSettings, meshes:readonly Surface[] = [], plan:RollPlan=defaultPlan) {
  if (!plan.mode || (!plan.color && !plan.lighting)) return candidate(s,meshes,plan,0);
  if (plan.mode==='Utfordring' && !s.illustration) return s;
  const count=studySize(s,plan);
  let best=s, high=-Infinity;
  for(let i=0;i<candidateCount;i++) {
    const next=candidate(s,meshes,plan,count);
    if(next===s)continue;
    const score=creativeScore(next,s,meshes,plan.mode);
    if(score>high){best=next;high=score;}
  }
  return best;
}

function currentMaterial(s:SceneSettings, group:ObjectSettings, surface?:Surface) {
  const override=surface && s.meshOverrides?.[surfaceName(surface)]?.material;
  const original=typeof surface==='object' && 'originalMaterial' in surface && typeof surface.originalMaterial==='string'
    ? surface.originalMaterial : group.material;
  return (override===undefined ? s.materialOverrides?.[group.id] : override) ?? original;
}

export function rollGroup(s:SceneSettings, id:SceneObjectId, meshes:readonly Surface[], field:RollField='color') {
  const o=s.objects.find(o=>o.id===id);
  if (!o || o.locked.all || o.locked[field]) return s;
  const {chosen,primary}=nextPalette({...s,keepLighting:true},meshes,id);
  const plan={...colorsOnly,color:false,[field]:true};
  // A prior single-mesh edit can differ from the category. Ignore fixed
  // details such as embroidery when choosing the main fabric to replace.
  const member=field==='material' ? meshes.find(m=>{
    const name=surfaceName(m);
    return classifyBlenderObject(name)===id && !s.meshOverrides?.[name]?.locked && !detail(name,chosen);
  }) : undefined;
  const material=field==='material' ? currentMaterial(s,o,member) : undefined;
  return dress(s,o,meshes.map(surfaceName),chosen,roomStyle(chosen,s.colorOverrides,primary,material),plan,true);
}

export function rollMesh(s:SceneSettings,name:string,meshes:readonly Surface[]=[],field:RollField='color') {
  const category=classifyBlenderObject(name);
  const group=s.objects.find(o=>o.id===category);
  const current=s.meshOverrides?.[name];
  if (current?.locked || group?.locked.all || group?.locked[field]) return s;
  if (field==='color' && fixedDetailColor(name)) return s;
  if (field==='difficulty')
    return editMesh(s,name,{difficulty:nextLevel(current?.difficulty??group?.difficulty)});
  const mesh=meshes.find(m=>surfaceName(m)===name);
  const original=typeof mesh==='object' ? mesh.originalColor : undefined;
  const previous=(current?.color!==undefined ? current.color : category && s.colorOverrides?.[category]) ?? original;
  const {chosen:p,primary}=nextPalette({...s,keepLighting:true},meshes,category,previous);
  const material=field==='material' && group ? currentMaterial(s,group,mesh??name) : undefined;
  const style=detail(name,p,field==='color' ? previous : undefined) ?? (category ? roomStyle(p,{[category]:previous},primary,material)[category] :
    {color:pick(colorOptions),material:null});
  const next=editMesh(s,name,{[field]:style[field]});
  return category && !changed(s,next,category,name,field) ? s : next;
}
