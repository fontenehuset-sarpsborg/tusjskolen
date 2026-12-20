import { lab, type Lab } from './oklab.ts';
import { honolulu, type Pen } from './honolulu.ts';

type Sample = { r: number; g: number; b: number; count: number };

function swatch(pen: Pen) {
  const rgb = parseInt(pen.hex.slice(1), 16);
  return lab(rgb >> 16, (rgb >> 8) & 255, rgb & 255);
}

function distance(x: Lab, y: Lab) {
  const ab = (x.a - y.a) ** 2 + (x.b - y.b) ** 2;
  const hue = Math.max(0, ab - (x.chroma - y.chroma) ** 2);
  return (x.L - y.L) ** 2 + 1.3 * ab + 0.8 * hue;
}

function target({ r, g, b, count }: Sample, inks:Lab[]) {
  const color = lab(r, g, b);
  // A large wall matters more than a flower but should not monopolize the set.
  return { ...color, count,
    weight: Math.sqrt(count), costs: inks.map(ink => distance(color, ink)) };
}

type Zone = ReturnType<typeof target>;

// A lamp can cover only 2% of a night scene. On a small budget, its glow
// easily loses out to one more blue. Give a visible warm highlight extra
// weight without reserving a pen code or overriding measured swatches.
function favorGlow(zones: Zone[]) {
  const area = (items: Zone[]) => items.reduce((sum, z) => sum + z.count, 0);
  const total = area(zones);
  if (area(zones.filter(z => z.b < -.036)) <= 2 * total / 3) return;
  const highlights = zones.filter(z => z.L > .71 && z.b > .057 && z.a > -.03);
  const share = area(highlights) / total;
  if (share < .01 || share >= .10) return;
  for (const z of highlights) z.weight *= Math.min(4, .10 / share);
}

// Add the pen that reduces total weighted error most. Stable ties follow chart order.
function palette(zones: Zone[], limit: number, inks:Lab[]): number[] {
  const all = inks.map((_, i) => i);
  // A separate pen per zone already fits. Let the ramp choose directly
  // rather than spending a slot on a compromise between warm and cool.
  if (limit >= all.length || limit >= zones.length) return all;
  if (limit < 12) favorGlow(zones);
  const best = zones.map(() => Infinity);
  const selected: number[] = [];
  while (selected.length < limit) {
    let winner = -1, loss = Infinity;
    for (const i of all) {
      if (selected.includes(i)) continue;
      let total = 0;
      for (let j = 0; j < zones.length; j++) {
        total += zones[j].weight * Math.min(best[j], zones[j].costs[i]);
      }
      if (total < loss) { winner = i; loss = total; }
    }
    selected.push(winner);
    for (let j = 0; j < zones.length; j++) best[j] = Math.min(best[j], zones[j].costs[winner]);
  }
  return selected;
}

// With very few pens, small neutral details can collectively crowd out even
// the largest coloured surface. Protect one representative ink for that area.
function keepMainColour(rows: Zone[][], selected: number[], inks: Lab[]) {
  const zones = rows.flat();
  let focus: Zone[] = [];
  let area = .05 * zones.reduce((sum, z) => sum + z.count, 0);
  for (const row of rows) {
    // Ignore greys and cap chroma so a vivid tiny accent cannot take the slot.
    const size = row.reduce((sum, z) => sum +
      (z.chroma > .025 ? z.count * Math.min(1, z.chroma / .05) : 0), 0);
    if (size > area) { focus = row; area = size; }
  }
  if (!focus.length) return;
  const costs = inks.map((ink, i) => focus.reduce((sum, z) =>
    sum + z.count * (z.costs[i] + 2 * Math.max(0, z.chroma - ink.chroma) ** 2), 0));
  const key = costs.indexOf(Math.min(...costs));
  const nearest = (z: Zone, indices: number[]) => Math.min(...indices.map(i => z.costs[i]));
  if (selected.includes(key) || !focus.some(z => z.costs[key] < nearest(z, selected))) return;

  // Swap out the least useful pen by pixel coverage, keeping light and shade
  // distinguishable. The budget and calibration still apply to the whole room.
  function range(indices: number[]) {
    const values = indices.map(i => inks[i].L);
    return Math.max(...values) - Math.min(...values);
  }
  const minRange = .8 * range(selected);
  let replace = -1, loss = Infinity;
  for (const index of selected) {
    const trial = selected.map(i => i === index ? key : i);
    if (range(trial) < minRange) continue;
    const total = zones.reduce((sum, z) => sum + z.count * nearest(z, trial), 0);
    if (total < loss) { replace = index; loss = total; }
  }
  if (replace >= 0) selected[selected.indexOf(replace)] = key;
}

// Choose the entire light-to-dark run together. Penalize loss of contrast
// but allow a repeated pen when the available alternative would distort hue.
function ramp(row: Zone[], choices: number[], inks:Lab[], chart:readonly Pen[]): Pen[] {
  if (!row.length) return [];
  let costs = choices.map(i => row[0].costs[i]);
  const previous: number[][] = [];
  for (let k = 1; k < row.length; k++) {
    const gap = Math.max(0, row[k - 1].L - row[k].L);
    previous[k] = [];
    costs = choices.map((i, index) => {
      let best = Infinity;
      for (let j = 0; j < choices.length; j++) {
        const step = inks[choices[j]].L - inks[i].L;
        if (step < 0) continue;
        const loss = costs[j] + 0.65 * (gap - step) ** 2;
        if (loss < best) { best = loss; previous[k][index] = j; }
      }
      return best + row[k].costs[i];
    });
  }
  let index = costs.indexOf(Math.min(...costs));
  const pens: Pen[] = [];
  for (let k = row.length - 1; k >= 0; k--) {
    pens[k] = chart[choices[index]];
    if (k) index = previous[k][index];
  }
  return pens;
}

export function match(rows: Sample[][], limit: number, chart:readonly Pen[] = honolulu, nearest = false): Pen[][] {
  const inks = chart.map(swatch);
  const zones = rows.map(row => row.map(s=>target(s,inks)));
  const choices = palette(zones.flat(), Math.max(3, Math.floor(limit) || 3), inks);
  if (choices.length < 12) keepMainColour(zones, choices, inks);
  // In the single-pass exercise, match the observed colour in each lit
  // field independently, without imposing a joint light-to-dark gradient.
  if (nearest) return zones.map(row => row.map(zone =>
    chart[choices.reduce((best, i) => zone.costs[i] < zone.costs[best] ? i : best)]));
  return zones.map(row => ramp(row, choices, inks, chart));
}
