import { honolulu } from '../engine/markers/honolulu.ts';
import { lab, warmth } from '../engine/markers/oklab.ts';

export function tone(hex:string) {
  const rgb=Number.parseInt(hex.slice(1),16);
  const value=lab(rgb>>16,(rgb>>8)&255,rgb&255);
  return {...value, hex:hex.toLowerCase(), hue:(Math.atan2(value.b,value.a)*180/Math.PI+360)%360};
}

export type Tone = ReturnType<typeof tone>;
const inks = honolulu.map(({code,hex})=>({code,...tone(hex)}));
export type Ink = (typeof inks)[number];
const byCode = new Map(inks.map(ink=>[ink.code,ink]));

export function ink(code:string) {
  const value=byCode.get(code);
  if (!value) throw Error('Ukjent Honolulu-kode '+code);
  return value;
}
export function pick<T>(items:readonly T[]) {
  return items[Math.floor(Math.random()*items.length)];
}

export const between = (low:number, high:number)=>low+Math.random()*(high-low);
export const separation = (a:Tone,b:Tone)=>Math.hypot(a.L-b.L,a.a-b.a,a.b-b.b);
export const angle = (a:number,b:number)=>Math.abs(((a-b+540)%360+360)%360-180);

// Sample a continuous OKLCH target, then choose from the real marker chart.
// Jitter keeps neighbouring chips in play, even in sparsely sampled hues.
export function matchTone(pool:readonly Ink[], hue:number, light:number, chroma:number,
                          avoid:readonly Tone[]=[], contrast=.10) {
  let best=pool[0], loss=Infinity;
  for (const pen of pool) {
    const hueWeight=Math.min(1,pen.chroma/.065);
    let score=(angle(pen.hue,hue)/57)**2*hueWeight
      + ((pen.L-light)/.10)**2 + ((pen.chroma-chroma)/.068)**2 + Math.random()*.82;
    for (const other of avoid) {
      const gap=separation(pen,other);
      score+=Math.max(0,contrast-gap)*80 + (gap<.065?12:0);
    }
    if (score<loss) { best=pen; loss=score; }
  }
  return best;
}

// These are ranges for surfaces, not lists of combinations. Pale walls and
// medium fabrics keep the three-dimensional shadows drawable on white paper.
function range(minL:number,maxL:number,minC:number,maxC:number) {
  return inks.filter(p=>p.L>=minL && p.L<=maxL && p.chroma>=minC && p.chroma<=maxC);
}
export const quilts = range(.60,.834,.052,.15);
export const accents = range(.62,.79,.066,.17);
export const frames = range(.55,.704,.02,.108);
export const cushions = range(.63,.795,.035,.10);
export const drapes = range(.72,.92,.018,.103);
export const walls = range(.85,.936,0,.081);
export const timber = range(.56,.77,.05,.114).filter(p=>p.hue>=40 && p.hue<73);
export const leaves = ['G36','G113','G114','G310','G49'].map(ink);

// CSS grayscale(1) on displayed sRGB values, as used in the atelier.
export function greyscale(t:Tone) {
  const v=parseInt(t.hex.slice(1),16);
  return (.2126*(v>>16)+.7152*(v>>8&255)+.0722*(v&255))/255;
}

export function colorName(t:Tone) {
  if (t.chroma<.025) return t.L>.9?'Hvit':t.L<.32?'Svart':'Grå';
  const h=t.hue;
  if (h<17 || h>=337) return t.L>.60?'Rosa':'Rød';
  if (h>=37 && h<69 && t.chroma>.105 && t.L>.6) return 'Oransje';
  if (h<40) return 'Rød';
  if (h<70) return t.L<.67?'Brun':'Oker';
  if (h<101) return 'Gul';
  if (h<156) return 'Grønn';
  if (h<190) return 'Mint';
  if (h<215) return 'Turkis';
  if (h<277) return t.chroma<.065 ? 'Gråblå' : 'Blå';
  return 'Lilla';
}

export function describe(hex:string) {
  const t = tone(hex);
  const name = colorName(t);
  return { hex, name, temperature:warmth(t), lightness:Math.round(t.L * 100) };
}
