import { vaseStudy } from './vase';
import type { Profile } from '../calibration/profile';
import { useMemo, useRef, useState } from 'react';
import type { SceneObjectId, SceneSettings } from '../../scene/types';
import type { MarkerCapture } from './capture';
import { analyse, planFor, type Recipe } from './markerEngine';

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

export function useMarkerGuide(room: SceneSettings, url: string | null, profile?: Profile) {
  const [example, setExample] = useState<SceneSettings | null>(null);
  const s = example ?? room;
  const [active, setActive] = useState(false);
  const [preferred, prefer] = useState<'layers'|'nearest'>('layers');
  const method = s.challenge?.length ? 'layers' : preferred;
  function setMethod(value:'layers'|'nearest') {
    if (value===method || s.challenge?.length) return;
    prefer(value);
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
  const [index, setIndex] = useState(0);
  const [view, setView] = useState<View>('Trinn');
  const [mode, setMode] = useState<'full'|'progress'|'overlap'>('full');
  const last = useRef<{ url:string | null; surface:Target; scene:SceneSettings; profile?:Profile } | null>(null);
  const [result, setResult] = useState<Result>();
  // Neither navigating the recipe nor reducing the palette needs another GPU read.
  const key = active ? JSON.stringify([url, s.stil, s.shot, s.challenge, s.white, s.door, s.lights, s.mood, s.light, s.artistic, s.shadows,
    s.contact, s.extraX, s.extraZ, s.meshOverrides, s.colorOverrides, s.materialOverrides]) : '';
  const frame = result?.key === key ? result.frame : undefined;
  const data = useMemo(() => frame ? analyse(frame, { ...s, illustration:true }) : null,
    [frame, s.objects]);
  const plan = useMemo(() => data && planFor(data, s.markerLimit, profile, method), [data, s.markerLimit, profile, method]);
  const ink = useMemo(() => plan && renderInk(plan, s.ink), [plan, s.ink]);
  const recipe = plan && choose(plan.recipes, target);
  const step = point && plan && recipe && point.id===recipe.id && plan.ids[point.pixel]===point.id
    ? plan.zones[point.pixel] : Math.min(index, (recipe?.steps.length ?? 1) - 1);
  function select(item: Target | null, zone = 0) {
    setTarget(item && { id:item.id, name:item.name, material:item.material, category:item.category });
    setPoint(null);
    setIndex(zone);
    if (mode === 'overlap') setMode('full');
    if (view !== 'Tusjlag') setView('Trinn');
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
    setExample(example ? {...scene,markerLimit:example.markerLimit,ink:example.ink} : scene);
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
    setResult(undefined);
  }
  function go(i: number) {
    setPoint(null);
    setIndex(i);
    if (view !== 'Tusjlag') setView('Trinn');
  }
  function pick(x: number, y: number) {
    if (!plan || x < 0 || y < 0 || x >= 1 || y >= 1) return;
    const pixel = Math.floor(y * plan.height) * plan.width + Math.floor(x * plan.width);
    const id = plan.ids[pixel];
    const hit = plan.recipes.find(r => r.id === id);
    if (hit) {
      select(hit, view === 'Trinn' ? 0 : plan.zones[pixel]);
      if (view!=='Trinn') setPoint({pixel,id});
    }
  }
  const overlap = (recipe && ink?.lessons.get(recipe.id)?.[step]?.overlap) || 0;
  const layerMode = mode === 'overlap' && !overlap ? 'full' : mode;
  return {
    method, setMethod, active, example, showVase, setExample, open, close, forget, ink, layerMode, setMode, target, select, pick, plan, recipe, step, go, view, setView,
    failed: frame === null || (plan && !recipe),
    pending: active && frame === undefined,
    receive: (frame: MarkerCapture | null) => setResult({ key, frame }),
  };
}
export type Guide = ReturnType<typeof useMarkerGuide>;
