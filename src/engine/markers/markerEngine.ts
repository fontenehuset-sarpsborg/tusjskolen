import { calibratedPens, type Profile } from '../calibration/profile.ts';
import type { Difficulty, SceneSettings } from '../../scene/types';
import type { MarkerCapture, MarkerSurface } from './capture';
import type { Pen } from './honolulu';
import { match } from './match.ts';

type Step = {
  pen: Pen | null; count: number; label: string;
  target?: [number, number, number];
};
export type Recipe = MarkerSurface & {
  steps: Step[];
  difficulty: Difficulty;
  finish: string;
  count: number;
};
export type MarkerPlan = {
  profile?: Profile;
  width: number;
  height: number;
  ids: Uint32Array;
  zones: Uint8Array;
  /** Softened tone, including local warm/cool contrast, before quantization. */
  tones: Uint8Array;
  recipes: Recipe[];
  pens: Pen[];
};

const paper = 233;
const maxPens = { Enkel: 2, Klassisk: 3, Avansert: 4 };

// Smooth the lit image without bleeding into other objects or fabric trims.
function soften(input: Uint8Array, ids: Uint32Array, stride: number, span: number) {
  const output = new Uint8Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const id = ids[i];
    if (!id) continue;
    const pos = Math.floor(i / stride) % span;
    let sum = input[i] * 3, weight = 3;
    for (const dir of [-stride, stride]) {
      const reach = Math.min(3, dir < 0 ? pos : span - 1 - pos);
      for (let k = 1; k <= reach && ids[i + k * dir] === id; k++) {
        sum += input[i + k * dir] * (4 - k);
        weight += 4 - k;
      }
    }
    output[i] = Math.round(sum / weight);
  }
  return output;
}

function group(hist: Uint32Array, max: number) {
  let n = 0;
  for (let v = 0; v < paper; v++) n += hist[v];
  // Use robust endpoints. Flat areas need no invented shadows.
  function quantile(q: number) {
    let sum = 0;
    for (let i = 0; i < paper; i++) if ((sum += hist[i]) >= n * q) return i;
    return 0;
  }
  const lo = quantile(.03), hi = quantile(.97);
  const size = Math.min(max, 1 + Math.floor((hi - lo) / 16), 1 + Math.floor(n / 65));
  let centers = Array.from({ length: size }, (_, i) => hi - i * (hi - lo) / Math.max(size - 1, 1));
  const index = new Uint8Array(256);
  // Lloyd iterations on a 1D histogram. Discard tiny islands before assigning final bands.
  for (let pass = 0; pass < 9; pass++) {
    const weights = centers.map(() => 0), sums = centers.map(() => 0);
    let j = 0;
    for (let v = paper - 1; v >= 0; v--) {
      while (j + 1 < centers.length && v < (centers[j] + centers[j + 1]) / 2) j++;
      index[v] = j;
      weights[j] += hist[v];
      sums[j] += v * hist[v];
    }
    if (pass === 8 || centers.length === 1) break;
    centers = sums.map((s, i) => s / weights[i]).filter((_, i) => weights[i] >= Math.max(8, n * .025));
  }
  return { index, samples: centers.map(() => ({ r: 0, g: 0, b: 0, count: 0 })) };
}

export function analyse(capture: MarkerCapture, settings: SceneSettings) {
  const { width, height, rgba } = capture;
  const surfaces = capture.surfaces.slice();
  const sky = capture.windowSky && settings.illustration ? surfaces.length + 1 : 0;
  if (sky) surfaces.push({ id: sky, name: 'Himmel', category: null, material: 'Bakgrunn' });
  const ids = capture.ids.slice();
  const light = new Uint8Array(ids.length);
  const contrast = surfaces.map(() => ({
    warm: new Uint32Array(16), cool: new Uint32Array(16), count: 0,
  }));
  for (let i = 0; i < ids.length; i++) {
    if (!ids[i] && !sky) continue;
    const x = (i % width + .5) / width, y = (Math.floor(i / width) + .5) / height;
    if (settings.illustration && (x < .067 || x > .925 || y < .051 || y > .954)) {
      ids[i] = 0;
      continue;
    }
    if (!ids[i]) ids[i] = sky;
    const p = 4 * i;
    // Keep strongly coloured lights (especially yellows) distinct from bare paper.
    const r = rgba[p], g = rgba[p + 1], b = rgba[p + 2];
    light[i] = Math.round(.21 * r + .60 * g + .09 * b + .10 * Math.min(r, g, b));
    if (light[i] >= paper) continue;
    const stats = contrast[ids[i] - 1];
    stats.count++;
    if (r - b >= 40) stats.warm[light[i] >> 4]++;
    if (b - r >= 40) stats.cool[light[i] >> 4]++;
  }
  const values = soften(soften(light, ids, 1, width), ids, width, height);
  // A yellow beam and a blue shadow can have nearly identical brightness.
  // Separate them by up to one band each only when both cover real areas of
  // the same material slot. Keep the RGB targets and paper reserves intact.
  const split = contrast.map(({ warm, cool, count }) => {
    const min = Math.max(8, .03 * count);
    // Look across adjoining 16-level bins so a boundary cannot hide a match.
    return warm.some((n, k) => k > 0 && n + warm[k - 1] >= min && cool[k] + cool[k - 1] >= min);
  });
  const hist = surfaces.map(() => new Uint32Array(256));
  for (let i = 0; i < ids.length; i++) if (ids[i]) {
    const slot = ids[i] - 1;
    // The sky is a clean wash. Smoothing it would erase tiny reserved stars.
    if (ids[i] === sky) values[i] = light[i];
    else if (split[slot] && values[i] < paper) {
      const shift = Math.max(-16, Math.min(16, Math.round((rgba[i * 4] - rgba[i * 4 + 2]) / 5)));
      values[i] = Math.max(0, Math.min(paper - 1, values[i] + shift));
    }
    hist[slot][values[i]]++;
  }
  const groups = surfaces.map((surface, i) => {
    const { name, category, material } = surface;
    const edit = surface.id === sky ? undefined : settings.meshOverrides?.[name];
    const level = edit?.difficulty ?? settings.objects.find(o => o.id === category)?.difficulty ?? 'Klassisk';
    const difficulty = Object.hasOwn(maxPens, level) ? level : 'Klassisk';
    const finish = (edit?.material !== undefined ? edit.material :
      category && settings.materialOverrides?.[category]) || material;
    return { surface, difficulty, finish, white: 0, ...group(hist[i], maxPens[difficulty]) };
  });
  const bands = new Uint8Array(ids.length);
  for (let i = 0; i < ids.length; i++) {
    if (!ids[i]) continue;
    const row = groups[ids[i] - 1];
    if (values[i] >= paper) {
      bands[i] = 255;
      row.white++;
      continue;
    }
    const j = bands[i] = row.index[values[i]];
    const sample = row.samples[j];
    sample.r += rgba[i * 4];
    sample.g += rgba[i * 4 + 1];
    sample.b += rgba[i * 4 + 2];
    sample.count++;
  }
  for (const row of groups) {
    for (const s of row.samples) if (s.count) {
      s.r /= s.count;
      s.g /= s.count;
      s.b /= s.count;
    }
  }
  return { width, height, ids, bands, groups, tones: values };
}

// Changing the budget reuses all GLB samples, even at a different zoom.
export function planFor(data: ReturnType<typeof analyse>, limit: number, profile?: Profile): MarkerPlan {
  const { width, height, ids, bands, groups } = data;
  const recipes: Recipe[] = [], used = new Set<Pen>();
  const pens = match(groups.map(g => g.samples.filter(s => s.count)), limit, calibratedPens(profile));
  const indices = groups.map(({ surface, white, samples, difficulty, finish }, i) => {
    const steps: Step[] = [];
    if (white) steps.push({ pen: null, label: 'Høylys', count: white });
    let count = white, k = 0;
    const mapping = samples.map(s => {
      if (!s.count) return 0;
      const pen = pens[i][k++];
      used.add(pen);
      count += s.count;
      if (steps.at(-1)?.pen !== pen) steps.push({ pen, label: '', count: 0 });
      const step = steps.at(-1)!;
      // Adjacent bands assigned the same pen share a weighted colour reference.
      step.target ??= [0,0,0];
      step.target[0] += s.r*s.count;
      step.target[1] += s.g*s.count;
      step.target[2] += s.b*s.count;
      step.count += s.count;
      return steps.length - 1;
    });
    if (count) {
      const inks = steps.filter(s => s.pen);
      inks.forEach((s, j) => {
        if (s.target) for (let c = 0; c < 3; c++) s.target[c] /= s.count;
        s.label = j === 0 ? 'Grunnfarge' : j === inks.length - 1 ? 'Skygge' : j === 1 ? 'Mellomtone' : 'Halvskygge';
      });
      recipes.push({ ...surface, steps, count, difficulty, finish });
    }
    return mapping;
  });
  const zones = new Uint8Array(ids.length);
  for (let i = 0; i < ids.length; i++) {
    if (ids[i] && bands[i] !== 255) zones[i] = indices[ids[i] - 1][bands[i]];
  }
  recipes.sort((a, b) => a.name.localeCompare(b.name, 'nb', {numeric:true}) || b.count - a.count);
  return { profile, width, height, ids, zones, tones: data.tones, recipes, pens: [...used].sort((a, b) => a.code.localeCompare(b.code)) };
}
