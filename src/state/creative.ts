import { hardWindow } from '../engine/lighting/shots.ts';
import { creativeLight } from '../engine/lighting/creative.ts';
import { creativeStudy, studyScore } from '../engine/markers/creativeStudy.ts';
import { honolulu } from '../engine/markers/honolulu.ts';
import type { SceneObjectId, SceneSettings } from '../scene/types';
import type { CreativeMode, RollPlan } from './dice';
import { angle, greyscale, ink, separation, tone, type Tone } from './harmony.ts';
import { surfaceName, type Surface } from './palettes.ts';

export const candidateCount=8;
const chart=honolulu.map(p=>ink(p.code));
const clamp=(v:number)=>Math.min(1,Math.max(0,v));

// Read actual paints after applying the locks, including an untouched glTF
// slot. Models with different names fall back to their logical categories.
function swatches(s:SceneSettings,meshes:readonly Surface[]) {
  function sample(id:SceneObjectId,pattern:RegExp) {
    const m=meshes.find(item=>pattern.test(surfaceName(item)));
    const original=typeof m==='object' ? m.originalColor : undefined;
    const override=m ? s.meshOverrides?.[surfaceName(m)]?.color : undefined;
    const base=override===undefined ? s.colorOverrides?.[id] : override;
    return tone(base??original??s.objects.find(o=>o.id===id)!.color);
  }
  return {
    face:sample('rabbit',/^Hode$/), bow:sample('decor',/^Sløyfe$/),
    quilt:sample('blanket',/^Dyne/), pillow:sample('pillow',/^Hodepute/),
    frame:sample('bed',/^Hodegavl/), drape:sample('curtain',/^Gardin(?:\.|$)/),
    wall:sample('wall',/^Bakvegg/),
  };
}

// Estimate whether major surfaces will still read at marker scale. Compare
// the available inks around a shaded midtone. This is a cheap proxy before
// rendering, not a claim about exact paper colour or final shadow coverage.
function drawable(p:Tone,shade:number) {
  const target={...p,L:p.L*shade,a:p.a*shade,b:p.b*shade};
  let error=Infinity;
  for (const pen of chart) error=Math.min(error,separation(pen,target));
  return clamp(1-error/.14);
}
const power=(l:SceneSettings['lights']['window'])=>l.enabled ? l.power : 0;

export function creativeScore(s:SceneSettings,prev:SceneSettings,meshes:readonly Surface[],mode:CreativeMode) {
  const {face,bow,quilt,pillow,frame,drape,wall}=swatches(s,meshes);
  const gap=(x:Tone,y:Tone,min:number)=>clamp(Math.abs(greyscale(x)-greyscale(y))/min);
  const portrait=(2*gap(face,bow,.23)+2*gap(face,quilt,.22)+gap(face,pillow,.21)+
    gap(quilt,frame,.14)+gap(quilt,pillow,.11)+gap(wall,drape,.12))/8;
  const {ambient,window,wall:lamp,table,extra}=s.lights;
  // A narrow sunbeam lights the back wall much more than the face.
  // Counting all of it as fill overestimates contrast on the bed.
  const windowFill=(hardWindow(s) ? .12 : .45)*power(window);
  const fill=power(ambient)+windowFill+.25*power(table)+.12*(power(lamp)+power(extra));
  const shade=.49+.25*clamp(fill/125)+.13*clamp(s.artistic/100)+.13*clamp(s.light/100);
  const paper=(2*drawable(quilt,shade)+drawable(bow,shade)+drawable(pillow,shade))/4;
  const shadows=clamp((quilt.L*shade-.35)/(s.markerLimit<=8 ? .23 : .17));
  const accent=clamp(angle(quilt.hue,bow.hue)/128);
  const colour=mode==='Vakkert' ? clamp(1-6*Math.abs(quilt.chroma-.084)) :
    mode==='Kult' ? clamp((quilt.chroma+bow.chroma)/.27)*accent :
    mode==='Stemning' ? clamp((face.L-frame.L)/.32) : studyScore(s);
  const repeat=s.shot===prev.shot && s.mood===prev.mood;
  // Swapping the two leading colours can otherwise produce long runs
  // of the same pair, particularly with complementary high-chroma inks.
  const pair=(title?:string)=>typeof title==='string' ? title.toLowerCase().split(' + ').sort().join('/') : '';
  const palette=s.paletteTitle && pair(s.paletteTitle)===pair(prev.paletteTitle);
  const proximity=Math.abs(s.door-prev.door);
  const sameDoor=s.door>0 && prev.door>0 && proximity<16;
  // On V10 a strong window can push both the face and the duvet into
  // the same ink step. Prefer a local pool of light in limited studies.
  const local=mode==='Utfordring' && (s.door>0 || power(table)>power(window));
  const sameStyle=mode==='Utfordring' && prev.shot===s.shot;
  return .42*portrait+.19*paper+.13*shadows+.26*colour
    + (local ? .045 : 0) - (sameStyle ? .025 : 0)
    - (repeat ? .12 : 0) - (palette ? .10 : 0) - (sameDoor ? .12 : 0);
}

export function studySize(s:SceneSettings,plan:RollPlan):0|1|2 {
  if(plan.mode!=='Utfordring' || !plan.color || !s.illustration)return 0;
  if(plan.practice==='one')return 1;
  if(plan.practice==='two')return 2;
  // Draw the size once per batch. A two-pen ramp has more neighbours to
  // separate and must not be beaten by an easier one-pen ramp every time.
  return Math.random() < (s.challenge?.length===1 ? .23 : .47) ? 1 : 2;
}

export function creativeLook(s:SceneSettings,plan:RollPlan,count:0|1|2) {
  const next=plan.lighting ? {...s,...creativeLight(s,plan.mode!,count,plan.shot)} : s;
  if(count) return {...next,...creativeStudy(next,count)};
  if(plan.color && s.illustration && s.challenge?.length) return {...next,challenge:[]};
  return next;
}
