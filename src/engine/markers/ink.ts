import type { MarkerPlan, Recipe } from './markerEngine';
import type { Pen } from './honolulu';
import { sampleKey, type Profile } from '../calibration/profile.ts';
import { explain, glossyFinish, type Lesson } from './lesson.ts';

export type InkSettings = { passes: 1 | 2 | 3; wet: boolean; softness: number };
export type InkPreview = {
  settings: InkSettings;
  rgba: Uint8ClampedArray;
  /** Later step of an actual overlap, or zero for a single ink. */
  joins: Uint8Array;
  lessons: Map<number, Lesson[]>;
};
export type { Lesson };

type RGB = [number, number, number];
type Range = { low: number; high: number; center: number; pen: Pen | null; density: RGB; lum: number; white?: boolean; repeat?: RGB };
type Edge = { width: number; returnStroke: boolean; caution: boolean; glaze?: boolean; mixture?: RGB };

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const linear = (v: number) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const encode = (v: number) => Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1/2.4) - .055));
const paper: RGB = [1, linear(253/255), linear(250/255)];
const sheet = 0xfffdfa;

export function normalizeInk(input: Partial<InkSettings> | undefined): InkSettings {
  return {
    passes: input?.passes === 1 || input?.passes === 3 ? input.passes : 2,
    wet: input?.wet !== false,
    softness: Number.isFinite(input?.softness) ? Math.round(clamp(input!.softness! / 100) * 100) : 80,
  };
}

// Approximate a transparent layer by the attenuation of a digital colour chip.
// The paper is the illuminant-relative reference. No measured absorption spectra.
function pigment(color?: string) {
  const hex = color ? parseInt(color.slice(1), 16) : sheet;
  const channels = [hex >> 16, (hex >> 8) & 255, hex & 255];
  const density = channels.map((v, i) => -Math.log(Math.max(.0001, clamp(linear(v/255) / paper[i])))) as RGB;
  const lum = .21*channels[0] + .72*channels[1] + .07*channels[2];
  return { density, lum };
}

function rangesFor(plan: MarkerPlan) {
  const ranges: Range[][] = [];
  const zones = plan.underpaint ?? plan.zones;
  for (const r of plan.recipes) ranges[r.id] = r.steps.map(({pen,white}) =>
    ({ low:255, high:0, center:0, pen, white, ...pigment(pen?.hex) }));
  for (let i = 0; i < plan.ids.length; i++) {
    if (!plan.ids[i]) continue;
    const r = ranges[plan.ids[i]][zones[i]], tone = plan.tones[i];
    r.low = Math.min(r.low, tone);
    r.high = Math.max(r.high, tone);
    r.center += tone;
  }
  for (const r of plan.recipes) ranges[r.id].forEach((band, j) => {
    if (band.white) return;
    // Temper skewed lighting histograms so a small tail cannot dominate the blend.
    band.center = .6 * band.center / r.steps[j].count + .2 * (band.low + band.high);
  });
  return ranges;
}

// Sharp reflections need a narrower join. Avoid extra glazing across strongly
// opposed hues or into black, which can swallow a neighbouring light colour.
function edge(a: Range | undefined, b: Range, finish: string, s: InkSettings): Edge {
  if (!a?.pen || !b.pen || s.passes === 1 || !s.softness)
    return { width:0, returnStroke:false, caution:false };
  const spread = (d: RGB) => [d[0]-d[1], d[2]-d[1]];
  const x = spread(a.density), y = spread(b.density);
  const caution = b.pen.code === '120' || x[0]*y[0] + x[1]*y[1] < -.14 || a.lum-b.lum > 82;
  const glossy = glossyFinish.test(finish);
  const width = (s.softness / 100) ** .62 * (s.wet ? 1 : .38) * (glossy ? .45 : 1) * (caution ? .74 : 1);
  return { width, caution, returnStroke:s.passes === 3 && !caution && !glossy };
}

function deposit(a: RGB, first: number, b: RGB, second: number, mixture?: RGB, weight = 0) {
  function channel(i: number) {
    const estimate = first*a[i] + second*b[i];
    const density = mixture ? estimate*(1-weight) + mixture[i]*weight : estimate;
    return encode(paper[i] * Math.exp(-density));
  }
  return (channel(0) << 16) | (channel(1) << 8) | channel(2);
}

// Compare two practical ways of shading with the existing pair. Only suggest
// using the midtone as an undercoat when it clearly improves the target match.
function useUndercoat(a: Range, b: Range, target: RGB, s: InkSettings) {
  function error(rgb: number) {
    return (target[0] - (rgb >> 16))**2 + (target[1] - ((rgb >> 8) & 255))**2 +
      (target[2] - (rgb & 255))**2;
  }
  const direct = error(deposit(b.density, strength(b, b.center, s), a.density, 0));
  const tint = error(deposit(a.density, 1, b.density, .40));
  return direct > 225 && tint < .64*direct;
}

// Account for the range occupied by each pen. No spatial blur crosses a
// slot boundary. A white highlight never participates in ink mixing.
function fraction(a: Range, b: Range, join: Edge, v: number) {
  const seam = (a.low + b.high) / 2;
  const start = seam + (a.center - seam) * join.width;
  const end = seam - (seam - b.center) * join.width;
  const f = clamp((start-v)/(start-end));
  return f*f*(3-2*f);
}

function overlap(bands: Range[], edges: Edge[], v: number, j: number) {
  const right = v > bands[j].center ? j : j + 1;
  const join = edges[right];
  if (join?.width) {
    const t = fraction(bands[right-1], bands[right], join, v);
    if (t > 0 && (t < 1 || join.glaze)) return right;
  }
  if (edges[j].glaze) return j;
  return 0;
}

// The repeat swatch represents the full stack, including the first stroke.
// Fade towards it only in the dark core and ease out at the next join.
function firstDye(zone: Range, v: number, s: InkSettings, join = 0): RGB {
  const sample = zone.repeat;
  if (!sample || v >= zone.lum) return zone.density;
  const weight = clamp((zone.lum-v)/(zone.lum-zone.low)) * (1-join);
  const scale = weight/strength(zone,v,s);
  return zone.density.map((d,i) => d*(1-weight) + sample[i]*scale) as RGB;
}

// The same transfer function drives the full picture, layer walkthrough and
// printable practice strip. Only neighbouring pens on this surface can mix.
function colour(bands: Range[], edges: Edge[], s: InkSettings, v: number, j: number, through: number) {
  const zone = bands[j];
  if (!zone.pen) return sheet;
  const right = overlap(bands,edges,v,j);
  if (right) {
    if (through < right - 1) return sheet;
    const a = bands[right-1], b = bands[right], join = edges[right];
    const t = fraction(a, b, join, v);
    const taper = 4*t*(1-t);
    const first = firstDye(a,v,s,t);
    if (join.glaze) {
      const base = strength(a,v,s)*(1-t) + t;
      const tint = through < right ? 0 : .40*t*strength(b,v,s);
      // A light tint covers only part of the base with the measured A+B.
      return join.mixture ? deposit(first,base-tint,join.mixture,tint) : deposit(first,base,b.density,tint);
    }
    const base = strength(a, v, s) * (1-t);
    if (through < right) return deposit(first, base, b.density, 0);
    const next = strength(b, v, s) * t;
    // Wet strokes disperse into the adjoining ink. A dry overlap builds a
    // darker seam. A third light pass is reserved for compatible neighbours.
    const returnDose = join.returnStroke ? taper * .065 : 0;
    const extra = taper * (s.wet ? .025 : .10);
    // At the join centre the full swatch replaces the modeled stack.
    return deposit(first, base + returnDose + extra*(1-t), b.density, next + extra*t, join.mixture, taper);
  }
  if (through < j) return sheet;
  const reserve = bands[j-1];
  const fade = reserve && !reserve.pen && s.passes > 1 && s.softness ?
    clamp((reserve.low-v) / Math.max(1, (reserve.low-zone.center)*s.softness/100)) : 1;
  return deposit(firstDye(zone,v,s), strength(zone, v, s) * fade, zone.density, 0);
}

function strength(zone: Range, v: number, s: InkSettings) {
  // Less coverage on the lit side. Repeated passes darken the deepest folds
  // with diminishing returns. Constant light stays constant on a flat patch.
  const taper = clamp((v - zone.lum) / Math.max(24, 255 - zone.lum));
  const deepen = clamp((zone.lum - v) / Math.max(30, zone.lum));
  const extra = [0, 0, .42, .65][s.passes] * (s.wet ? .83 : 1);
  return 1 - .86*taper + extra*deepen;
}

function strip(bands: Range[], edges: Edge[], s: InkSettings, j: number) {
  const current = bands[j];
  const pair = edges[j].width > 0;
  const from = pair ? bands[j-1].center : current.high;
  const to = pair || edges[j+1]?.width ? current.center : current.low;
  const boundary = pair ? (bands[j-1].low + current.high) / 2 : from;
  return Array.from({length:33}, (_, k) => {
    const v = from + (to-from) * k/32;
    const rgb = colour(bands, edges, s, v, pair && v > boundary ? j-1 : j, j);
    return '#' + rgb.toString(16).padStart(6,'0');
  });
}

function lookup(r: Recipe, bands: Range[], s: InkSettings, through: number, profile?: Profile, lessons?: Map<number,Lesson[]>, joins?: Uint8Array) {
  const edges = bands.map((b,j) => edge(bands[j-1], b, r.finish, s));
  const j = Math.max(0,bands.length - (bands.at(-1)?.white ? 2 : 1));
  const last = edges[j], target = r.steps[j].target;
  if (last.width && !last.caution && target && !glossyFinish.test(r.finish))
    last.glaze = useUndercoat(bands[j-1], bands[j], target, s);
  // A jump in lighting can skip the entire join. In that case no pixel
  // receives both inks, so the exercise should not teach an overlap.
  edges.forEach((join,k) => {
    if (!join.width || join.glaze) return;
    const a = bands[k-1], b = bands[k];
    if (fraction(a,b,join,a.low) === 0 && fraction(a,b,join,b.high) === 1) join.width = 0;
  });
  const table = new Uint32Array(256);
  const rows: Lesson[] = [];
  bands.forEach((band,j) => {
    const undercoat = edges[j+1]?.glaze;
    // Reserve the next pass for the tint. Repeating the base now would
    // teach three passes in a two-pass exercise and pick the wrong sample.
    const repeat = !undercoat && band.low < band.lum - 6 && s.passes > 1;
    const lesson = explain(r,j,s,edges[j],repeat,undercoat);
    // Bind the exact stroke order and drying mode before rendering either
    // side of the join. A two-pass swatch cannot stand in for a third pass.
    const sample = lesson.codes.length > 1 && profile?.samples[sampleKey(lesson.codes,s.wet)];
    if (sample) {
      lesson.measured = sample;
      const { density } = pigment(sample);
      if (edges[j].width) edges[j].mixture = density;
      else band.repeat = density;
    }
    rows.push(lesson);
  });
  bands.forEach((band,j) => {
    if (band.white) return;
    for (let v = band.low; v <= band.high; v++) {
      table[v] = colour(bands, edges, s, v, j, through);
      if (joins) joins[v] = overlap(bands,edges,v,j);
    }
    if (lessons) rows[j].strip = strip(bands,edges,s,j);
  });
  lessons?.set(r.id, rows);
  return table;
}

function write(dst: Uint8ClampedArray, i: number, rgb: number) {
  dst[i] = rgb >> 16;
  dst[i+1] = (rgb >> 8) & 255;
  dst[i+2] = rgb & 255;
  dst[i+3] = 255;
}

function chip(step: Recipe['steps'][number]) {
  return step.preview ?? step.pen?.hex ?? '#fffdfa';
}

// In the one-pass method each field gets its nearest chip, with no edge
// blending. A challenge uses exactly the printed dry stack in each field.
// Neither uses the ordinary ramp lookup, which indexes only by luminosity.
function fixedInk(plan: MarkerPlan): InkPreview {
  const settings:InkSettings = {passes:1, wet:false, softness:0};
  const lessons = new Map<number,Lesson[]>();
  const palette: number[][] = [];
  for (const r of plan.recipes) {
    const colors:number[] = palette[r.id] = [];
    const rows = r.steps.map((step,j) => {
      const lesson = explain(r,j,settings,{width:0,caution:false,returnStroke:false},false);
      const codes = lesson.codes;
      const hex = chip(step);
      colors.push(parseInt(hex.slice(1),16));
      if (codes.length > 1) {
        settings.passes = Math.max(settings.passes,codes.length) as InkSettings['passes'];
        const measured = plan.profile?.samples[sampleKey(codes,false)];
        if (measured) lesson.measured = measured;
      }
      // Discrete swatches show each coat, never a fictitious wet gradient.
      if (step.pen) {
        const strip = step.coats ?? [hex];
        lesson.strip = Array.from({length:33}, (_, i)=>strip[Math.floor(i*strip.length/33)]);
      }
      return lesson;
    });
    lessons.set(r.id,rows);
  }
  const rgba = new Uint8ClampedArray(plan.ids.length*4);
  const zones = plan.underpaint ?? plan.zones;
  for (let i=0; i<plan.ids.length; i++) {
    const id = plan.ids[i];
    if (id) write(rgba,4*i,palette[id][zones[i]]);
  }
  return {settings,rgba,joins:new Uint8Array(plan.ids.length),lessons};
}

function layeredInk(plan: MarkerPlan, input: InkSettings): InkPreview {
  const settings = normalizeInk(input);
  const ranges = rangesFor(plan), lessons = new Map<number,Lesson[]>();
  const tables: Uint32Array[] = [];
  const masks: Uint8Array[] = [], joins = new Uint8Array(plan.ids.length);
  for (const r of plan.recipes) {
    masks[r.id] = new Uint8Array(256);
    tables[r.id] = lookup(r, ranges[r.id], settings, Infinity, plan.profile, lessons, masks[r.id]);
  }
  const rgba = new Uint8ClampedArray(plan.ids.length*4);
  for (let i = 0; i < plan.ids.length; i++) {
    const id = plan.ids[i];
    if (!id) continue;
    write(rgba, i*4, tables[id][plan.tones[i]]);
    const join = joins[i] = masks[id][plan.tones[i]];
    if (join) lessons.get(id)![join].overlap++;
  }
  return { settings, rgba, joins, lessons };
}

export function renderInk(plan: MarkerPlan, input: InkSettings): InkPreview {
  const ink = plan.challenge || plan.mode === 'nearest' ? fixedInk(plan) : layeredInk(plan, input);
  // Add only the finishing colour after *all* dry and wet ink calculations.
  const { highlights } = plan;
  if (highlights) for (let i=0; i<highlights.length; i++) {
    if (!highlights[i]) continue;
    const alpha = highlights[i]/255;
    for (let p=4*i; p<4*i+3; p++) ink.rgba[p] += alpha*(255 - ink.rgba[p]);
  }
  return ink;
}

// Rebuild only the selected surface. Never change the cached complete preview.
export function throughStep(plan: MarkerPlan, ink: InkPreview, r: Recipe, step: number) {
  if (step >= r.steps.length - 1) return ink.rgba;
  const rgba = ink.rgba.slice();
  if (plan.challenge || plan.mode === 'nearest') {
    const zones = plan.underpaint ?? plan.zones;
    const colors = r.steps.map(s => parseInt(chip(s).slice(1),16));
    for (let i=0; i<plan.ids.length; i++) {
      if (plan.ids[i] === r.id) write(rgba,4*i,zones[i] <= step ? colors[zones[i]] : sheet);
    }
    return rgba;
  }
  const table = lookup(r, rangesFor(plan)[r.id], ink.settings, step, plan.profile);
  for (let i = 0; i < plan.ids.length; i++) {
    if (plan.ids[i] === r.id) write(rgba, i*4, table[plan.tones[i]]);
  }
  return rgba;
}
