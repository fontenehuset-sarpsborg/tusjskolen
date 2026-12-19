/** Image coordinates run from 0 to 1 along each axis, measured from top left. */
export type Point = { x:number; y:number };
export type Photo = { data:Uint8ClampedArray; width:number; height:number };
export type Measurement = { hex:string; paper:string; raw:string; errors:string[]; warnings:string[] };

function inside(p:Point) {
  return p && Number.isFinite(p.x) && Number.isFinite(p.y) &&
    p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;
}

function minus(p:Point,q:Point) {
  return { x:p.x-q.x, y:p.y-q.y };
}
const cross = (a:Point,b:Point) => a.x*b.y - a.y*b.x;

// Plane homography from the printed square coordinates to the four photographed
// corners in reading order (top left, top right, bottom right, bottom left).
export function project(corners:Point[], uv:Point):Point {
  if (corners.length !== 4 || !corners.every(inside) || !inside(uv))
    throw new Error('Marker alle fire hjørnene inne i bildet.');
  for (let i=0; i<4; i++) {
    const p = corners[i], q = corners[(i+1)%4], r = corners[(i+2)%4];
    if (cross(minus(q,p),minus(r,q)) < 1e-6)
      throw new Error('Start øverst til venstre på arket og marker hjørnene med klokka.');
  }
  const [tl,tr,br,bl] = corners;
  const a = minus(tr,br), b = minus(bl,br), d = minus(minus(tl,tr),b);
  const g = cross(d,b)/cross(a,b), h = cross(a,d)/cross(a,b);
  const { x:u, y:v } = uv;
  const scale = 1 + g*u + h*v;
  function axis(k:'x'|'y') {
    const n = tl[k]*(1-u-v) + (1+g)*u*tr[k] + (1+h)*v*bl[k];
    return Math.max(0, Math.min(1, n/scale));
  }
  return { x:axis('x'), y:axis('y') };
}

function patch(image:Photo, center:Point, radius:number) {
  const { width, data } = image;
  const { x:cx, y:cy } = center;
  const bins = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  let total = 0, count = 0;
  const r = Math.floor(radius);
  for (let y=-r; y<=r; y++) {
    for (let x=-r; x<=r; x++) {
      if (x*x+y*y > radius*radius) continue;
      const j = ((cy+y)*width+cx+x)*4;
      total++;
      if (data[j+3] < 250) continue;
      for (let c=0; c<3; c++) bins[c][data[j+c]]++;
      count++;
    }
  }
  function quantile(hist:Uint32Array, fraction:number) {
    let sum = 0;
    for (let i=0; i<256; i++) if ((sum+=hist[i]) >= count*fraction) return i;
    return 255;
  }
  // Per-channel medians resist specks of dust. A wide 10–90% interval can
  // reveal an outline or two colours even when the median looks plausible.
  const rgb = bins.map(hist => quantile(hist,.5));
  const spread = Math.max(...bins.map(hist => quantile(hist,.9)-quantile(hist,.1)));
  return { rgb, spread, transparent:count < .95*total };
}

const hex = (rgb:number[]) => '#' + rgb.map(c => c.toString(16).padStart(2,'0')).join('');
const linear = (c:number) => c <= 10 ? c/(255*12.92) : ((c/255+.055)/1.055)**2.4;
function encode(light:number) {
  const value = light <= .0031308 ? 12.92*light : 1.055*light**(1/2.4)-.055;
  return Math.min(255, Math.round(value*255));
}

/** Local estimate from sRGB pixels. Check errors before accepting a result.
 *  Quality thresholds are practical guardrails, not camera calibration data. */
export function measure(image:Photo, white:Point, ink:Point, radius?:number):Measurement {
  const { width, height, data } = image;
  const errors:string[] = [], warnings:string[] = [];
  const result = { hex:'', paper:'', raw:'', errors, warnings };
  const r = radius ?? Math.max(2, .015*Math.min(width,height));
  if (![width,height].every(n => Number.isInteger(n) && n>0) ||
      !data || data.length !== width*height*4 || !Number.isFinite(r) || r<1) {
    errors.push('Målefeltet er ugyldig. Bruk et større og skarpere bilde.');
    return result;
  }
  const pixel = (p:Point) => ({x:Math.floor(p.x*width), y:Math.floor(p.y*height)});
  const fits = (p:Point) => {
    if (!inside(p)) return false;
    const {x,y} = pixel(p), extent = Math.floor(r);
    return x>=extent && x+extent<width && y>=extent && y+extent<height;
  };
  if (!fits(white) || !fits(ink)) {
    errors.push('Flytt målepunktene lenger inn fra bildekanten.');
    return result;
  }
  const a = pixel(white), b = pixel(ink);
  if (Math.hypot(a.x-b.x,a.y-b.y) <= 2*r) {
    errors.push('Flytt punktene fra hverandre så målefeltene ikke overlapper.');
    return result;
  }
  const ref = patch(image,a,r), dye = patch(image,b,r);
  if (ref.transparent || dye.transparent) {
    errors.push('Et målefelt er gjennomsiktig. Velg et felt på selve papiret.');
    return result;
  }
  result.paper = hex(ref.rgb);
  result.raw = hex(dye.rgb);
  const min = Math.min(...ref.rgb), max = Math.max(...ref.rgb);
  if (min<130) errors.push('Papiret er for mørkt. Velg et lyst, tomt felt uten skygge.');
  else if (max-min>48) errors.push('Papiret har et kraftig fargestikk. Prøv jevnt dagslys på hvitt papir.');
  else if (ref.spread>38) errors.push('Papirfeltet er ujevnt. Flytt punktet bort fra streker og skygger.');
  else if (max>=254) warnings.push('Papiret kan være for lyst. Prøv litt lavere eksponering.');
  else if (max-min>28 || min<165 || ref.spread>18) warnings.push('Kontroller papiret i jevnt, nøytralt lys.');
  if (dye.spread>56) errors.push('Ujevn fargeprøve. Flytt punktet til midten av ett fargefelt.');
  else if (dye.spread>30) warnings.push('Prøven varierer. Velg et jevnere parti hvis mulig.');
  if (errors.length) return result;
  const difference = ref.rgb.map((c,i) => c-dye.rgb[i]);
  if (Math.max(...difference)<7) errors.push('Prøven ser ut som tomt papir. Velg et fargelagt felt.');
  else if (Math.min(...difference)<-35) errors.push('Prøven er mye lysere enn papiret. Velg papir nærmere prøven.');
  else if (Math.min(...difference)<-6 || Math.max(...dye.rgb)>=254)
    warnings.push('En fargekanal kan være overbelyst. Sjekk prøven for gjenskinn.');
  if (errors.length) return result;
  // Relative to unmarked paper under the same light, mapped onto the
  // illustration's #fffdfa paper. Camera processing is still present.
  result.hex = hex([255,253,250].map((c,i) =>
    encode(linear(dye.rgb[i])*linear(c)/linear(ref.rgb[i]))));
  return result;
}
