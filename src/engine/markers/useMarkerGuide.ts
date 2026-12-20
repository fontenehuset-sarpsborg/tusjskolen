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

export function useMarkerGuide(s: SceneSettings, url: string | null, profile?: Profile) {
  const [active, setActive] = useState(false);
  const [target, setTarget] = useState<Target | null>(null);
  const [index, setIndex] = useState(0);
  const [view, setView] = useState<View>('Trinn');
  const [mode, setMode] = useState<'full'|'progress'|'overlap'>('full');
  const last = useRef<{ url:string | null; surface:Target; scene:SceneSettings; profile?:Profile } | null>(null);
  const [result, setResult] = useState<Result>();
  // Neither navigating the recipe nor reducing the palette needs another GPU read.
  const key = active ? JSON.stringify([url, s.stil, s.door, s.lights, s.mood, s.light, s.artistic, s.shadows,
    s.contact, s.extraX, s.extraZ, s.meshOverrides, s.colorOverrides, s.materialOverrides]) : '';
  const frame = result?.key === key ? result.frame : undefined;
  const data = useMemo(() => frame ? analyse(frame, { ...s, illustration:true }) : null,
    [frame, s.objects]);
  const plan = useMemo(() => data && planFor(data, s.markerLimit, profile), [data, s.markerLimit, profile]);
  const ink = useMemo(() => plan && renderInk(plan, s.ink), [plan, s.ink]);
  const recipe = plan && choose(plan.recipes, target);
  const step = Math.min(index, (recipe?.steps.length ?? 1) - 1);
  function select(item: Target | null, zone = 0) {
    setTarget(item && { id:item.id, name:item.name, material:item.material, category:item.category });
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
  function close() {
    if (recipe) {
      const {name, material, category} = recipe;
      last.current = { url, scene:s, profile, surface:{name,material,category} };
    }
    setActive(false);
    setResult(undefined);
  }
  function go(i: number) {
    setIndex(i);
    if (view !== 'Tusjlag') setView('Trinn');
  }
  function pick(x: number, y: number) {
    if (!plan || x < 0 || y < 0 || x >= 1 || y >= 1) return;
    const pixel = Math.floor(y * plan.height) * plan.width + Math.floor(x * plan.width);
    const id = plan.ids[pixel];
    const hit = plan.recipes.find(r => r.id === id);
    if (hit) select(hit, view === 'Tusjlag' ? plan.zones[pixel] : 0);
  }
  const overlap = (recipe && ink?.lessons.get(recipe.id)?.[step]?.overlap) || 0;
  const layerMode = mode === 'overlap' && !overlap ? 'full' : mode;
  return {
    active, open, close, forget, ink, layerMode, setMode, target, select, pick, plan, recipe, step, go, view, setView,
    failed: frame === null || (plan && !recipe),
    pending: active && frame === undefined,
    receive: (frame: MarkerCapture | null) => setResult({ key, frame }),
  };
}
export type Guide = ReturnType<typeof useMarkerGuide>;
