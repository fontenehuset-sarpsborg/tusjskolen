import type { CreativeMode } from './dice';
import { doorMood } from '../engine/lighting/presets.ts';
import type { SceneObjectId, SceneSettings } from '../scene/types';
import {
  accents, between, colorName, cushions, drapes, frames, ink,
  leaves, matchTone, pick, quilts, separation, timber, tone, walls,
  type Ink, type Tone,
} from './harmony.ts';

export type Surface = string | {name:string; originalColor:string};
export const surfaceName = (s:Surface)=>typeof s==='string' ? s : s.name;

// Read a lock as the user actually sees it. A null mesh edit means the
// original glTF colour even when the category has subsequently changed.
function references(s:SceneSettings, meshes:readonly Surface[], target?:SceneObjectId|null) {
  const read = (id:SceneObjectId, pattern:RegExp) => {
    // A locked sibling stays put in dress(), but must not dictate every
    // throw for the selected mesh in that same category.
    if (target===id) return;
    const group=s.objects.find(o=>o.id===id);
    const surface=meshes.find(m=>pattern.test(surfaceName(m)));
    const name=surface ? surfaceName(surface) : Object.keys(s.meshOverrides??{}).find(n=>pattern.test(n));
    const edit=name ? s.meshOverrides?.[name] : undefined;
    const fixed = group?.locked.all || group?.locked.color || edit?.locked;
    // For an individual throw, use the rest of the current room as context.
    if (!fixed && target===undefined) return;
    const original=typeof surface==='object' ? surface.originalColor : undefined;
    const color=(edit?.color!==undefined ? edit.color : s.colorOverrides?.[id]) ?? original ?? group?.color;
    return color && /^#[a-f\d]{6}$/i.test(color) ? tone(color) : undefined;
  };
  return {
    quilt:read('blanket',/^Dyne/), frame:read('bed',/^Hodegavl/),
    pillow:read('pillow',/^Hodepute/), drape:read('curtain',/^Gardin(?:\.|$)/),
    wall:read('wall',/^Bakvegg/), ribbon:read('decor',/^(Sløyfe|Hårsløyfe)$/),
    rabbit:read('rabbit',/^Hode$/), plant:read('plant',/^Planteblad/),
  };
}

type Fixed = ReturnType<typeof references>;
const offset = ()=>pick([-1,1])*between(115,185);
const apart = (pool:Ink[],except?:string)=>pool.filter(p=>p.hex!==except?.toLowerCase());
const present = (...tones:(Tone|undefined)[])=>tones.filter((t):t is Tone=>!!t);

// A locked colour can be outside the chart. Reuse its closest suitable pen
// on related details, but keep the original swatch for lighting and history.
function echoInk(pool:Ink[], anchor:Tone) {
  return pool.reduce((a,b)=>separation(b,anchor)<separation(a,anchor)?b:a);
}

type PaletteInput = SceneSettings & { direction?: CreativeMode };
function compose(s:PaletteInput, fixed:Fixed, previous:Tone[], current:Partial<Record<SceneObjectId,string>>, target?:SceneObjectId|null) {
  const bold=s.direction==='Kult', soft=s.direction==='Vakkert';
  const study=s.direction==='Utfordring';
  const night=s.mood==='Natt' || s.mood===doorMood;
  const dark=s.keepLighting && (night || s.mood==='Skumring' || s.mood==='Julelys');
  const lowLight=dark && night && s.markerLimit<=8;
  const other=[fixed.ribbon,fixed.frame,fixed.pillow,fixed.drape,fixed.wall].find(t=>t && t.chroma>.035);
  const hue=other ? other.hue+offset() : between(0,360);
  const min=lowLight ? .755 : study ? .60 : dark ? (bold ? .645 : .71) : 0;
  const safe=apart(quilts,current.blanket).filter(p=>p.L>=min);
  const recent=previous.slice(-Math.min(12,safe.length-1));
  const unused=safe.filter(p=>!recent.some(t=>t.hex===p.hex));
  const base=fixed.quilt ? echoInk(quilts,fixed.quilt) :
    matchTone(unused,hue,study ? between(.60,.69) : soft ? between(.72,.82) : between(.64,.81),
      bold ? .146 : soft ? between(.056,.100) : between(.069,.135),present(previous.at(-1),fixed.frame,fixed.ribbon),.145);
  const main=fixed.quilt ?? base;
  const root=main.chroma>.025 ? main.hue : hue;
  const accent=fixed.ribbon ? echoInk(accents,fixed.ribbon) :
    matchTone(apart(accents,current.decor),
      root+(soft ? pick([-1,1])*between(86,163) : offset()),
      s.direction ? between(.63,.75) : between(.655,.765),bold ? .167 : .12,present(main,fixed.rabbit),.16);
  const pop=fixed.ribbon ?? accent;
  const echo=()=>pick([root,pop.chroma>.025 ? pop.hue : root])+between(-28,28);
  const bed=fixed.frame ? echoInk(frames,fixed.frame) :
    matchTone(apart(frames,current.bed),echo(),between(.56,.66),.065,present(main,fixed.plant),.13);
  const frame=fixed.frame ?? bed;
  const leaf=matchTone(apart(leaves,current.plant),between(128,182),between(.62,.79),.077,[frame],.17);
  const cushion=fixed.pillow ? echoInk(cushions,fixed.pillow) :
    matchTone(apart(cushions,current.pillow),echo(),between(.65,.755),.064,present(main,frame,pop,fixed.rabbit),.115);
  const wall=fixed.wall ? echoInk(walls,fixed.wall) :
    matchTone(apart(walls,current.wall),echo(),.90,.038);
  const drape=fixed.drape ? echoInk(drapes,fixed.drape) :
    matchTone(apart(drapes,current.curtain),echo(),between(.75,.87),.069,[fixed.wall??wall,fixed.pillow??cushion],.09);
  const wood=matchTone(apart(timber,target ? current[target] : undefined),between(40,71),between(.58,.765),.09,[frame,drape],.105);
  return {quilt:base.code,frame:bed.code,pillow:cushion.code,drape:drape.code,
    wall:wall.code,ribbon:accent.code,wood:wood.code,leaf:leaf.code};
}

export type Palette = ReturnType<typeof compose>;
const roles=['quilt','frame','pillow','drape','wall','ribbon'] as const;

// Leave out legacy preset names. Keep true visible colours, including custom
// locks, so reloading and undo also restore the most recent comparisons.
function historyOf(s:SceneSettings) {
  return Array.isArray(s.paletteHistory) ? s.paletteHistory.slice(-48)
    .filter(k=>typeof k==='string' && /^#[\da-f]{6}(\/#[\da-f]{6}){5}$/i.test(k)) : [];
}

export function nextPalette(s:PaletteInput, meshes:readonly Surface[] = [],
                            target?:SceneObjectId|null, activeColor?:string) {
  const fixed=references(s,meshes,target);
  const current={...s.colorOverrides};
  if (target && activeColor) current[target]=activeColor;
  const seen=historyOf(s);
  const recent=seen.slice(-24).map(k=>k.split('/').map(tone));
  const previous=recent.map(row=>row[0]);
  const candidate=()=>{
    const chosen=compose(s,fixed,previous,current,target);
    const colors=roles.map(role=>fixed[role]??ink(chosen[role]));
    const [primary,frame,pillow,,,accent]=colors;
    const title=colorName(primary)+' + '+colorName(accent).toLowerCase();
    const key=colors.map(c=>c.hex).join('/');
    // The duvet covers more of the drawing than either the bow or bed.
    // Prefer different foregrounds. With many locks, prefer changing the
    // remaining visible fields over the impossible task of changing a lock.
    let penalty=0;
    if (target===undefined) {
      // Keep the main shapes distinct by lightness too. Hue alone can
      // disappear in one-ink studies and for people with colour blindness.
      const near=(a:Tone,b:Tone,step:number)=>Math.max(0,step-Math.abs(a.L-b.L));
      penalty+=5*(near(primary,accent,.11)+near(primary,frame,.11)+near(primary,pillow,.10)
        +near(frame,pillow,.085)+near(frame,accent,.08));
      const big=key.slice(0,key.lastIndexOf('/'));
      if (seen.some(k=>k.startsWith(big))) penalty+=100;
      if (title===s.paletteTitle) penalty+=4;
      for (const [q,b,,,,r] of recent) {
        const gap=2*separation(q,primary)+separation(b,frame)+separation(r,accent);
        penalty+=Math.max(0,.26-gap);
      }
    }
    return {chosen,primary,accent,title,history:[...seen.slice(-47),key],penalty};
  };
  let best=candidate();
  // Creative throws already compare complete scenes. Keep their inner
  // palette search small, except when avoiding an exact repeat.
  for (let i=0;best.penalty>0 && i<(s.direction && best.penalty<100 ? 1 : 7);i++) {
    const next=candidate();
    if (next.penalty<best.penalty) best=next;
  }
  return best;
}
