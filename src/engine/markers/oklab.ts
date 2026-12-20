export type Lab = { L: number; a: number; b: number; chroma: number };

function linear(value: number) {
  const v = value / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

// Standard sRGB -> OKLab. The displayed ink chips already include the paper.
export function lab(r: number, g: number, b: number): Lab {
  r = linear(r);
  g = linear(g);
  b = linear(b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const blue = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, a, b: blue, chroma: Math.hypot(a, blue) };
}

// A blue-to-orange drawing cue for both the colour key and the lesson.
// Near the neutral axis, avoid asking a student to distinguish a weak tint.
export function warmth({a,b,chroma}: Lab) {
  const axis = a * .5 + b * .86;
  return chroma < .025 || Math.abs(axis) < .015 ? 'Nøytral' : axis > 0 ? 'Varm' : 'Kjølig';
}
