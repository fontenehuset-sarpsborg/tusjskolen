import { useLayoutEffect, useRef } from 'react';
import { illustrationClip } from '../lineart/frame';
import type { Guide } from './useMarkerGuide';
import { throughStep, type InkPreview, type Lesson } from './ink';
import type { MarkerPlan } from './markerEngine';
import type { HighlightStroke } from '../highlights/types';

// The guide locates the stroke even when it is less than a millimetre wide
// on a phone. Keep this high-contrast ring out of the finished illustration.
function locate(ctx:CanvasRenderingContext2D, stroke:HighlightStroke, compact:boolean) {
  const xs=stroke.path.map(p=>p.x), ys=stroke.path.map(p=>p.y);
  const left=Math.min(...xs), right=Math.max(...xs), top=Math.min(...ys), bottom=Math.max(...ys);
  const radius=Math.max(compact ? 29 : 21,Math.hypot(right-left,bottom-top)/2+10);
  ctx.beginPath();
  ctx.arc((left+right)/2,(top+bottom)/2,radius,0,Math.PI*2);
  ctx.strokeStyle='#211929';
  ctx.lineWidth=compact ? 10 : 6;
  ctx.stroke();
  ctx.strokeStyle='#fff';
  ctx.lineWidth=compact ? 4 : 2;
  ctx.stroke();
}

function paint(ctx: CanvasRenderingContext2D, plan: MarkerPlan, selected: number, step: number,
  all: boolean, lesson?: Lesson, overlap?: InkPreview, stroke?:HighlightStroke) {
  const { width, height, ids, recipes } = plan;
  const white = recipes.find(r => r.id === selected)?.steps[step]?.white;
  const base = plan.underpaint ?? plan.zones;
  const zones = overlap ? overlap.joins : white ? plan.zones : base;
  const colors: number[][] = [];
  for (const r of recipes)
    colors[r.id] = r.steps.map(s => parseInt((s.preview ?? s.pen?.hex ?? '#fffdfa').slice(1), 16));
  const pixels = ctx.createImageData(width, height);
  const dst = pixels.data;
  // Draw the outline outwards so small highlights retain their true colour.
  const mask = new Uint8Array(ids.length);
  const compact = ctx.canvas.clientWidth < 500;
  if (!all) {
    const active = (p: number) => ids[p] === selected && (zones[p] === step ||
      (lesson?.undercoat && zones[p] === step+1));
    const thickness = compact ? 5 : 3;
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
    let rgb = colors[id][mask[i] === 2 ? step : base[i]], alpha = 255;
    if (mask[i] === 2) {
      if (overlap) rgb = (overlap.rgba[p] << 16) | (overlap.rgba[p+1] << 8) | overlap.rgba[p+2];
      // Keep a visible cue even in greyscale. The hatch follows the page,
      // never replaces the ink in the full picture or crosses a surface.
      const stripe = (i % width + Math.floor(i / width)) % (compact ? 28 : 18);
      if (!white && stripe < (compact ? 4 : 2)) {
        const light = (rgb >> 16) + 2 * ((rgb >> 8) & 255) + (rgb & 255);
        rgb = ((rgb & 0xfefefe) >>> 1) + (light > 520 ? 0x10101b : 0x7f7f7f);
      }
    } else if (!all) {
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
    const opacity = all && plan.highlights?.[i];
    if (opacity) {
      for(let c=0;c<3;c++) dst[p+c]+=(255-dst[p+c])*opacity/255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  if (stroke && !all) locate(ctx,stroke,compact);
}

export function MarkerMap({ guide }: { guide: Guide }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { plan, ink, recipe, step, stroke } = guide;
  // Only the tutorial may highlight an individual step or show partial ink.
  const view = guide.active ? guide.view : 'Tusjlag';
  const layerMode = guide.active ? guide.layerMode : 'full';
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx || !plan || !recipe) return;
    if (view === 'Tusjlag' && ink && layerMode !== 'overlap') {
      const pixels = ctx.createImageData(plan.width, plan.height);
      pixels.data.set(layerMode === 'progress' ? throughStep(plan, ink, recipe, step) : ink.rgba);
      ctx.putImageData(pixels, 0, 0);
      return;
    }
    const lesson = view === 'Trinn' ? ink?.lessons.get(recipe.id)?.[step] : undefined;
    const draw = () => paint(ctx, plan, recipe.id, step, view === 'Alle tusjer', lesson,
      view === 'Tusjlag' && ink ? ink : undefined, stroke);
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
  }, [plan, ink, recipe, step, view, layerMode, stroke]);
  if (!plan || !recipe || view === '3D') return null;
  return <canvas className={guide.active ? "markerMap" : "atelierInk"} aria-hidden="true" ref={canvas}
    width={plan.width} height={plan.height}
    style={{ clipPath:illustrationClip(), transform:'translate(var(--pan-x,0%),var(--pan-y,0%)) scale(var(--zoom,1))' }} />;
}
