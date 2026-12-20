import { vaseStudy } from './vase';
import type { Profile } from '../calibration/profile';
import { useMemo, useRef, useState } from 'react';
import type { SceneObjectId, SceneSettings } from '../../scene/types';
import type { MarkerCapture } from './capture';
import { analyse, planFor, type Method, type Recipe } from './markerEngine';

import { renderInk } from './ink';

type View = 'Tusjlag' | 'Trinn' | 'Alle tusjer' | '3D';
type Target = { name?: string; material?: string; category?: SceneObjectId | null; id?: number };
type Result = { key: string; frame: MarkerCapture | null };

function choose(recipes: Recipe[], target: Target | null) {
  const largest = (rows: Recipe[]) =>
    rows.reduce<Recipe | undefined>((a,b) => a && a.count >= b.count ? a : b, undefined);
  return recipes.find(r => r.id === target?.id && r.name === target.name && r.material === target.material)
    ?? recipes.find(r => r.name === target?.name && r.material === target.material)
    ?? recipes.find(r => r.name === target?.name)
    ?? largest(recipes.filter(r => r.category === target?.category))
    ?? largest(recipes);
}

export function useMarkerGuide(room: SceneSettings, url: string | null, profile: Profile | undefined,
  line: SceneSettings['line'], preview: boolean, changeMethod:(method:Method)=>void) {
  const [example, setExample] = useState<SceneSettings | null>(null);
  const s = example ?? room;
  const [active, setActive] = useState(false);
  const method = s.challenge?.length ? 'layers' : s.markerMethod ?? 'layers';
  function setMethod(value:Method) {
    if (value===method || s.challenge?.length) return;
    if (example) setExample({...example,markerMethod:value});
    else changeMethod(value);
    if (mode==='overlap') setMode('full');
    // A different method can merge adjacent bands. Keep the selected
    // spot, even when the same shadow now has a different step number.
    if (plan && recipe && !point) {
      for (let i=0;i<plan.ids.length;i++) {
        if (plan.ids[i]===recipe.id && plan.zones[i]===step) {
          setPoint({pixel:i,id:recipe.id});
          break;
        }
      }
    }
  }
  const [target, setTarget] = useState<Target | null>(null);
  const [point, setPoint] = useState<{pixel:number;id:number} | null>(null);
  const [requestedStroke, setRequestedStroke] = useState<number>();
  const [index, setIndex] = useState(0);
  const [view, setView] = useState<View>('Trinn');
  const [mode, setMode] = useState<'full'|'progress'|'overlap'>('full');
  const last = useRef<{ url:string | null; surface:Target; scene:SceneSettings; profile?:Profile } | null>(null);
  const [result, setResult] = useState<Result>();
  // Both workspaces share a single full-page sample. Limits, paper, technique
  // and comparison are local operations and never require a fresh GPU read.
  const enabled = active || preview;
  const key = enabled ? JSON.stringify([url, s.stil, s.shot, s.challenge, s.white, s.whiteWidth,
    line.scale, line.x, line.y, s.door, s.lights, s.mood, s.light, s.artistic, s.shadows,
    s.contact, s.extraX, s.extraZ, s.meshOverrides, s.colorOverrides, s.materialOverrides]) : '';
  const frame = result?.key === key ? result.frame : undefined;
  const data = useMemo(() => frame ? analyse(frame, { ...s, illustration:true }) : null,
    [frame, s.objects]);
  const plan = useMemo(() => data && planFor(data, s.markerLimit, profile, method), [data, s.markerLimit, profile, method]);
  const ink = useMemo(() => plan && renderInk(plan, s.ink), [plan, s.ink]);
  const recipe = plan && choose(plan.recipes, target);
  const strokes = plan?.strokes ?? [];
  // White remains the last step even if the user adds more ink colours.
  const selectedWhite = recipe && requestedStroke !== undefined && strokes[requestedStroke]?.id === recipe.id;
  const step = selectedWhite ? recipe.steps.length - 1 :
    point && plan && recipe && point.id===recipe.id && plan.ids[point.pixel]===point.id
      ? plan.zones[point.pixel] : Math.min(index, (recipe?.steps.length ?? 1) - 1);
  let strokeIndex = -1;
  if (plan && recipe?.steps[step]?.white) {
    // A single surface can have more than one stroke. Honour a deliberate
    // selection first, otherwise find the one under the pointer.
    if (selectedWhite) {
      strokeIndex = requestedStroke;
    } else {
      let best = Infinity;
      for (const [j,s] of strokes.entries()) {
        if (s.id !== recipe.id) continue;
        if (!point) { strokeIndex = j; break; }
        const x = point.pixel % plan.width + .5, y = Math.floor(point.pixel / plan.width) + .5;
        for (const p of s.path) {
          const distance = (p.x-x)**2 + (p.y-y)**2;
          if (distance < best) { best = distance; strokeIndex = j; }
        }
      }
    }
  }
  function select(item: Target | null, zone = 0, stroke?: number) {
    setTarget(item && { id:item.id, name:item.name, material:item.material, category:item.category });
    setRequestedStroke(stroke);
    setPoint(null);
    setIndex(zone);
    if (mode === 'overlap') setMode('full');
    if (view !== 'Tusjlag') setView('Trinn');
  }
  function showHighlight(j: number) {
    const item = plan?.recipes.find(r => r.id === strokes[j]?.id);
    if (!item) return;
    const white = item.steps.findIndex(s => s.white);
    if (white < 0) return;
    select(item,white,j);
    setView('Trinn');
  }
  function forget() {
    last.current = null;
  }
  function open(item: Target | null) {
    const previous=last.current?.url===url ? last.current : null;
    // Same room and paper: leave step, layer view and drying mode untouched.
    if (!previous || previous.scene!==s || previous.profile!==profile) {
      select(previous?.surface ?? item);
      setView('Trinn');
      setMode('full');
    }
    setActive(true);
  }
  function showVase(cool:boolean) {
    const scene = vaseStudy(cool);
    setExample({...scene,markerLimit:s.markerLimit,ink:s.ink,markerMethod:s.markerMethod});
    forget();
    select({name:'Vase'});
    setView('3D');
    setMode('full');
    setActive(true);
  }
  function close() {
    if (recipe && !example) {
      const {name, material, category} = recipe;
      last.current = { url, scene:s, profile, surface:{name,material,category} };
    }
    setExample(null);
    setActive(false);
    if (!frame || example) setResult(undefined);
  }
  function go(i: number) {
    setPoint(null);
    const j = recipe?.steps[i]?.white ? strokes.findIndex(s=>s.id===recipe.id) : -1;
    setRequestedStroke(j>=0 ? j : undefined);
    setIndex(i);
    if (view !== 'Tusjlag') setView('Trinn');
  }
  function pick(x: number, y: number) {
    if (!plan || x < 0 || y < 0 || x >= 1 || y >= 1) return;
    const pixel = Math.floor(y * plan.height) * plan.width + Math.floor(x * plan.width);
    const id = plan.ids[pixel];
    const hit = plan.recipes.find(r => r.id === id);
    if (hit) {
      const exact = view !== 'Trinn' || hit.steps[plan.zones[pixel]]?.white;
      select(hit, exact ? plan.zones[pixel] : 0);
      if (exact) setPoint({pixel,id});
    }
  }
  const overlap = (recipe && ink?.lessons.get(recipe.id)?.[step]?.overlap) || 0;
  const layerMode = mode === 'overlap' && !overlap ? 'full' : mode;
  return {
    strokeIndex, stroke: strokeIndex<0 ? undefined : strokes[strokeIndex], showHighlight, frame,
    method, setMethod, active, example, showVase, setExample, open, close, forget, ink, layerMode, setMode, target, select, pick, plan, recipe, step, go, view, setView,
    failed: frame === null || (plan && !recipe),
    pending: enabled && frame === undefined,
    receive: (frame: MarkerCapture | null) => setResult({ key, frame }),
  };
}
export type Guide = ReturnType<typeof useMarkerGuide>;
