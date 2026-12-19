import { useMemo, useState } from 'react';
import type { SceneObjectId, SceneSettings } from '../../scene/types';
import type { MarkerCapture } from './capture';
import { analyse, planFor, type Recipe } from './markerEngine';

type View = 'Trinn' | 'Alle tusjer' | '3D';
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

export function useMarkerGuide(s: SceneSettings, url: string | null) {
  const [active, setActive] = useState(false);
  const [target, setTarget] = useState<Target | null>(null);
  const [index, setIndex] = useState(0);
  const [view, setView] = useState<View>('Trinn');
  const [result, setResult] = useState<Result>();
  // Neither navigating the recipe nor reducing the palette needs another GPU read.
  const key = active ? JSON.stringify([url, s.lights, s.mood, s.light, s.artistic, s.shadows,
    s.contact, s.extraX, s.extraZ, s.meshOverrides, s.colorOverrides, s.materialOverrides]) : '';
  const frame = result?.key === key ? result.frame : undefined;
  const data = useMemo(() => frame ? analyse(frame, { ...s, illustration:true }) : null,
    [frame, s.objects]);
  const plan = useMemo(() => data && planFor(data, s.markerLimit), [data, s.markerLimit]);
  const recipe = plan && choose(plan.recipes, target);
  const step = Math.min(index, (recipe?.steps.length ?? 1) - 1);
  function select(item: Target | null) {
    setTarget(item && { id:item.id, name:item.name, material:item.material, category:item.category });
    setIndex(0);
    setView('Trinn');
  }
  function open(item: Target | null) {
    select(item);
    setActive(true);
  }
  function close() {
    setActive(false);
    setResult(undefined);
  }
  function go(i: number) {
    setIndex(i);
    setView('Trinn');
  }
  function pick(x: number, y: number) {
    if (!plan || x < 0 || y < 0 || x >= 1 || y >= 1) return;
    const id = plan.ids[Math.floor(y * plan.height) * plan.width + Math.floor(x * plan.width)];
    const hit = plan.recipes.find(r => r.id === id);
    if (hit) select(hit);
  }
  return {
    active, open, close, select, pick, plan, recipe, step, go, view, setView,
    failed: frame === null || (plan && !recipe),
    pending: active && frame === undefined,
    receive: (frame: MarkerCapture | null) => setResult({ key, frame }),
  };
}
export type Guide = ReturnType<typeof useMarkerGuide>;
