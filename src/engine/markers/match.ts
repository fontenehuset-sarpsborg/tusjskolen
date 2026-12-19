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
  return { L: color.L, weight: Math.sqrt(count), costs: inks.map(ink => distance(color, ink)) };
}

type Zone = ReturnType<typeof target>;

// Add the pen that reduces total weighted error most. Stable ties follow chart order.
function palette(zones: Zone[], limit: number, inks:Lab[]): number[] {
  const all = inks.map((_, i) => i);
  if (limit >= all.length) return all;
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

export function match(rows: Sample[][], limit: number, chart:readonly Pen[] = honolulu): Pen[][] {
  const inks = chart.map(swatch);
  const zones = rows.map(row => row.map(s=>target(s,inks)));
  const choices = palette(zones.flat(), Math.max(3, Math.floor(limit) || 3), inks);
  return zones.map(row => ramp(row, choices, inks, chart));
}
