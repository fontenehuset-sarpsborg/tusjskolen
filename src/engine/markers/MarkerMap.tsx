import { useLayoutEffect, useRef } from 'react';
import { illustrationClip } from '../lineart/frame';
import type { Guide } from './useMarkerGuide';
import { throughStep, type InkPreview } from './ink';
import type { MarkerPlan } from './markerEngine';

function paint(ctx: CanvasRenderingContext2D, plan: MarkerPlan, selected: number, step: number,
  all: boolean, undercoat: boolean, overlap?: InkPreview) {
  const { width, height, ids, recipes } = plan;
  const zones = overlap ? overlap.joins : plan.zones;
  const colors: number[][] = [];
  for (const r of recipes)
    colors[r.id] = r.steps.map(s => s.pen ? parseInt(s.pen.hex.slice(1), 16) : 0xfffdfa);
  const pixels = ctx.createImageData(width, height);
  const dst = pixels.data;
  // Draw the outline outwards so small highlights retain their true colour.
  const mask = new Uint8Array(ids.length);
  if (!all) {
    const active = (p: number) => ids[p] === selected && (zones[p] === step || (undercoat && zones[p] === step+1));
    const thickness = ctx.canvas.clientWidth < 500 ? 5 : 3;
    for (let i = 0; i < ids.length; i++) {
      if (!active(i)) continue;
      mask[i] = 2;
      if (active(i-1) && active(i+1) && active(i-width) && active(i+width)) continue;
      for (let y = -thickness; y <= thickness; y++) {
        const dx = Math.round(Math.sqrt(thickness ** 2 - y ** 2));
        for (let x = -dx; x <= dx; x++) mask[i+y*width+x] ||= 1;
      }
    }
  }
  for (let i = 0, p = 0; i < ids.length; i++, p += 4) {
    const id = ids[i];
    if (!id) continue;
    if (overlap && mask[i] === 2) {
      dst[p] = overlap.rgba[p];
      dst[p+1] = overlap.rgba[p+1];
      dst[p+2] = overlap.rgba[p+2];
      dst[p+3] = 255;
      continue;
    }
    let rgb = colors[id][mask[i] === 2 ? step : plan.zones[i]], alpha = 255;
    if (!all && mask[i] !== 2) {
      if (mask[i] === 1) {
        rgb = 0x92237a;
      } else if (id === selected) {
        rgb = 0xfffdfa;
        alpha = 210;
      } else {
        rgb = 0xf5efe7;
        alpha = 155;
      }
    }
    dst[p] = rgb >> 16;
    dst[p + 1] = (rgb >> 8) & 255;
    dst[p + 2] = rgb & 255;
    dst[p + 3] = alpha;
  }
  ctx.putImageData(pixels, 0, 0);
}

export function MarkerMap({ guide }: { guide: Guide }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { plan, ink, recipe, view, step, layerMode } = guide;
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx || !plan || !recipe) return;
    if (view === 'Tusjlag' && ink && layerMode !== 'overlap') {
      const pixels = ctx.createImageData(plan.width, plan.height);
      pixels.data.set(layerMode === 'progress' ? throughStep(plan, ink, recipe, step) : ink.rgba);
      ctx.putImageData(pixels, 0, 0);
      return;
    }
    const undercoat = view === 'Trinn' && !!ink?.lessons.get(recipe.id)?.[step].undercoat;
    const draw = () => paint(ctx, plan, recipe.id, step, view === 'Alle tusjer', undercoat,
      view === 'Tusjlag' && ink ? ink : undefined);
    draw();
    let small = ctx.canvas.clientWidth < 500;
    const observer = new ResizeObserver(() => {
      if (small !== (ctx.canvas.clientWidth < 500)) {
        small = !small;
        draw();
      }
    });
    observer.observe(ctx.canvas);
    return () => observer.disconnect();
  }, [plan, ink, recipe, step, view, layerMode]);
  if (!plan || !recipe || view === '3D') return null;
  return <canvas className="markerMap" aria-hidden="true" ref={canvas}
    width={plan.width} height={plan.height}
    style={{ clipPath:illustrationClip(), transform:'translate(var(--pan-x,0%),var(--pan-y,0%)) scale(var(--zoom,1))' }} />;
}
