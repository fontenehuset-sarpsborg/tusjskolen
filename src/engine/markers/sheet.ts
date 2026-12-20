import type { SceneSettings } from '../../scene/types';
import type { Pen } from './honolulu';
import type { InkPreview } from './ink';
import type { MarkerPlan, Recipe } from './markerEngine';
import { strokeDirection } from './lesson.ts';

// GLB names and saved settings are user input. Only known hex colours enter CSS.
function text(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function hex(value: string | undefined) {
  return value && /^#[0-9a-f]{6}$/i.test(value) ? value : '#ffffff';
}

function swatch(pen: Pen | null, white = false, preview?: string) {
  const label = white ? 'Hvit Posca' : pen ? text(pen.code) : 'Papir';
  return `<i style="border-color:${hex(preview ?? pen?.hex)}"></i><b>${label}</b>`;
}

function finish(recipe: Recipe) {
  return [...new Set([recipe.material, recipe.finish].filter(Boolean))].join(' → ');
}

// Use the unrestricted, full-frame simulation. The on-screen guide may currently
// be zoomed, showing only some of its layers, or displaying the raw 3D scene.
function illustrations(plan: MarkerPlan, line: SceneSettings['line'], ink: InkPreview, selected: Recipe, exercise = false) {
  const { width, height, ids } = plan;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { overview: '', regions: [] };
  const image = ctx.createImageData(width, height);
  image.data.set(ink.rgba);
  ctx.putImageData(image, 0, 0);
  const stroke = document.querySelector<HTMLImageElement>('.inkFrame img');
  const drawStroke = (x = 0, y = 0) => {
    if (!stroke?.complete || !stroke.naturalWidth || !line.opacity) return;
    const w = width * line.scale / 100;
    const h = w * stroke.naturalHeight / stroke.naturalWidth;
    ctx.globalAlpha = line.opacity / 100;
    if (line.dark) ctx.filter = 'brightness(.16)';
    ctx.drawImage(stroke, (width-w)/2 + width*line.x/100 - x, (height-h)/2 + height*line.y/100 - y, w, h);
  };
  drawStroke();
  const overview = exercise ? '' : canvas.toDataURL();

  // Keep every step at the same scale. Capture the selected material slot,
  // not the entire Blender mesh (e.g. the binding and fabric have distinct IDs).
  let x0 = width, x1 = 0, y0 = height, y1 = 0;
  for (let p = 0; p < ids.length; p++) {
    if (ids[p] !== selected.id) continue;
    const x = p % width, y = Math.floor(p / width);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const margin = Math.max(8, Math.round(.08 * Math.max(x1-x0, y1-y0)));
  x0 = Math.max(0, x0 - margin);
  y0 = Math.max(0, y0 - margin);
  const w = Math.min(width, x1 + 1 + margin) - x0;
  const h = Math.min(height, y1 + 1 + margin) - y0;
  const tile = document.createElement('canvas');
  const scale = Math.min(360 / w, 260 / h, 1);
  tile.width = Math.max(1, Math.round(w * scale));
  tile.height = Math.max(1, Math.round(h * scale));
  const thumb = tile.getContext('2d');
  if (!thumb) return { overview, regions: [] };
  const crop = ctx.createImageData(w, h);
  const data = crop.data;
  const regions = selected.steps.map(({white,strokes}, step) => {
    const zones = white ? plan.zones : plan.underpaint ?? plan.zones;
    const radius = Math.max(4, Math.max(tile.width,tile.height) / 25);
    // One ring per gesture, even on long or slightly broken strokes.
    const dots = (strokes ?? []).map(({path}) => {
      const xs = path.map(p => (p.x-x0)*tile.width/w), ys = path.map(p => (p.y-y0)*tile.height/h);
      const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
      return { x:(left+right)/2, y:(top+bottom)/2, size:Math.max(radius, Math.hypot(right-left,bottom-top)/2+radius*.65) };
    });
    const lesson = ink.lessons.get(selected.id)?.[step];
    for (let j = 0; j < w*h; j++) {
      const p = (Math.floor(j / w) + y0) * width + x0 + j % w;
      // Reuse each other surface's muted, calibrated context on subsequent passes.
      const i = j * 4;
      if (ids[p] === selected.id) {
        const active = zones[p] === step || (lesson?.undercoat && zones[p] === step+1);
        // Print the same diagonal cue as the screen guide. Rings locate
        // white glints that would otherwise vanish on a small A4 thumbnail.
        const hatch = active && !white && ((j%w + Math.floor(j/w)) % 18 < 3);
        if (white && active && !strokes?.length) {
          const x = (j%w+.5)*tile.width/w, y = (Math.floor(j/w)+.5)*tile.height/h;
          if (!dots.some(d=>(d.x-x)**2+(d.y-y)**2 < 4*radius*radius)) dots.push({x,y,size:radius});
        }
        if (white) {
          // Keep the gesture bright on a muted surface even in monochrome print.
          data[i] = data[i+1] = data[i+2] = active ? 255 : 66 + plan.tones[p]*.22;
        } else {
          data[i] = hatch ? 228 : active ? 134 : 255;
          data[i+1] = hatch ? 179 : active ? 33 : 255;
          data[i+2] = hatch ? 218 : active ? 112 : 255;
        }
        data[i+3] = 255;
      } else if (step === 0) {
        const q = 4 * p;
        const gray = 144 + (ink.rgba[q] + ink.rgba[q+1] + ink.rgba[q+2]) / 7;
        data[i+3] = ink.rgba[q+3];
        data[i] = data[i+1] = data[i+2] = gray;
      }
    }
    ctx.putImageData(crop, 0, 0);
    drawStroke(x0, y0);
    thumb.clearRect(0, 0, tile.width, tile.height);
    thumb.drawImage(canvas, 0, 0, w, h, 0, 0, tile.width, tile.height);
    for (const {x,y,size} of dots) {
      thumb.beginPath();
      thumb.arc(x, y, size, 0, 2*Math.PI);
      thumb.strokeStyle = '#ffffff';
      thumb.lineWidth = radius*.58;
      thumb.stroke();
      thumb.strokeStyle = '#241a2a';
      thumb.lineWidth = radius*.32;
      thumb.stroke();
    }
    return tile.toDataURL();
  });
  return { overview, regions };
}

function exerciseSteps(recipe: Recipe, ink: InkPreview, regions: string[]) {
  const lessons = ink.lessons.get(recipe.id)!;
  return lessons.map(({ strip, text: tip, codes, measured }, i) => {
    const { label, pen, white, layers, preview, strokes, whiteWidth } = recipe.steps[i];
    const nib = whiteWidth ? ' · '+whiteWidth.toLocaleString('nb-NO')+' mm' : '';
    const cue = white && regions[i] ? (strokes?.length === 1 ? 'Ringen viser plasseringen. ' : 'Ringene viser plasseringen. ') : '';
    const moves = strokes?.map(s => s.mm.toLocaleString('nb-NO',{maximumFractionDigits:1})+
      ' mm '+strokeDirection(s.path)).join(' · ');
    const old = layers ? layers.map(p=>p.old).join(' → ') : pen?.old;
    const samples = strip.map(c => `<span style="background:${hex(c)}"></span>`).join('');
    const order = codes.length > 1 ? `<b class="order">${text(codes.join(' → '))}</b>` : '';
    return `<li>
      ${regions[i] ? `<img alt="Markert felt i trinn ${i+1}" src="${regions[i]}">` : ''}
      <div><h3>${i+1}. ${text(label)} · ${swatch(pen, white, preview)}${nib}${old ? ` <small>eldre ${text(old)}</small>` : ''}</h3>
      <div class="strip">${samples}</div>${order}
      <p>${cue}${text(tip)}${moves ? ' Dra ca. '+text(moves)+' ved 17 cm bildebredde.' : ''}${measured ? " · Egen lagprøve " + hex(measured) : ""}</p></div>
    </li>`;
  }).join('');
}

function study(recipe: Recipe, ink: InkPreview, regions: string[]) {
  const { wet, passes, softness } = ink.settings;
  const paperOnly = !recipe.steps.some(s => s.pen || s.white);
  const settings = recipe.steps.some(s=>s.layers) ? 'Tørk mellom lagene. Start hvert felt på rent papir.' :
    passes === 1 ? 'Ett lag' :
    `Inntil ${passes} lag · ${wet ? 'Vått i vått' : 'Tørt mellom lagene'} · Mykhet ${softness} %`;
  const location = regions.length ? 'Skraveringen viser hvor du skal jobbe.' : 'Se feltet i tusjguiden.';
  const practice = paperOnly ? 'Prøv deg frem på en papirbit. La midten stå hvit og trekk strøk fra kanten og utover.' :
    'Prøv strøkene på samme papir som motivet. La blekket tørke før du sammenligner prøven med stripen.';
  return `<article>
    <header>Tusjskolen<span>Øvelse i tusjlag</span></header>
    <h2>${text(recipe.name)} · ${text(finish(recipe) || 'Original')}</h2>
    <p><b>${text(recipe.difficulty)}</b> · ${paperOnly ? 'Hvitt papir' : text(settings)}</p>
    <p>${location} ${paperOnly ? 'Spar hele feltet når du fargelegger rundt det.' :
      'Stripene viser simulerte fargeprøver. Følg pilene når strøkene overlapper.'}</p>
    <ol class="${recipe.steps.length <= 3 ? 'shortLesson' : ''}">${exerciseSteps(recipe, ink, regions)}</ol>
    <div class="practice"><h3>Prøv selv</h3>
    <p>${practice}</p></div>
  </article>`;
}

const styles = `
@page{size:A4;margin:13mm}
*{box-sizing:border-box}
body{margin:0 auto;max-width:860px;padding:20px;font:14px/1.4 system-ui,sans-serif;color:#2d2534}
h1,h2,h3,p{margin:0 0 .55em;overflow-wrap:anywhere}
h1{font:700 2.4em Georgia,serif;letter-spacing:-.03em}
h2{font-size:1.4em}
h3{font-size:1.1em}
small,p{color:#544d5c}
header{display:flex;justify-content:space-between;gap:1em;align-items:baseline;flex-wrap:wrap;
  color:#7e4764;font-size:.85em;letter-spacing:.1em;text-transform:uppercase;font-weight:700;
  border-bottom:2px solid;padding-bottom:.6em;margin-bottom:1em}
section{display:flex;align-items:center;gap:1em;margin-bottom:1em}
section img{width:56%;max-height:98mm;object-fit:contain}
ul{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(4,1fr);column-gap:1em}
label{display:flex;align-items:center;gap:.45em;padding:.42em 0;border-bottom:1px solid #dfdae1;cursor:pointer}
input{margin:0;width:1em;height:1em;accent-color:#7e4764}
i{display:inline-block;border:solid .57em;border-radius:50%;vertical-align:middle;outline:1px solid #0002}
article{margin-top:2em;break-before:page}
ol{list-style:none;margin:1em 0;padding:0}
ol li{display:grid;grid-template-columns:26% 1fr;align-items:center;gap:1em;padding:.7em 0;border-top:1px solid #d5cfd8}
ol li>div:only-child{grid-column:1/-1}
ol img{width:100%;height:31mm;object-fit:contain}
ol small{font-weight:400}
ol h3 i{margin-right:.35em}
ol p{margin:0}
.order{display:block;margin-bottom:.3em;color:#7e4764}
.strip{display:flex;overflow:hidden;height:5mm;border:1px solid #0002;border-radius:4px;margin-bottom:.45em}
.strip span{flex:1}
.practice{padding:.85em 1em;border:1px dashed #7e4764;border-radius:6px;min-height:28mm;break-inside:avoid}
table{width:100%;table-layout:fixed;border-collapse:collapse;text-align:left}
th,td{padding:.45em 0;border-bottom:1px solid #d5cfd8;overflow-wrap:anywhere}
th:first-child,td:first-child{width:32%;padding-right:1em}
td small{display:block}
tr,li{break-inside:avoid}
.steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(15%,1fr));gap:.35em}
.steps i{margin-right:.25em}
@media screen and (max-width:690px){
  ul{grid-template-columns:repeat(2,1fr)}
  section,table,tbody,td,tr{display:block}
  section img,td:first-child{width:100%}
  ol li{display:block}
  ol img{height:40mm;margin-bottom:1em}
  thead{display:none}
  td:first-child{border:0;padding-bottom:0}
  .steps{grid-template-columns:repeat(auto-fit,minmax(5em,1fr))}
}
@media print{
  body{font-size:9pt;padding:0;print-color-adjust:exact;-webkit-print-color-adjust:exact}
  article{margin-top:0}
  label{padding:.29em 0}
  ol li{padding:.5em 0}
  section.shortList img{width:64%;max-height:118mm}
  .shortLesson li{grid-template-columns:35% 1fr}
  .shortLesson img{height:46mm}
  .shortLesson li:only-child{display:block}
  .shortLesson li:only-child img{height:105mm;margin-bottom:1em}
}
.outline{display:block;width:100%;object-fit:contain}
.exercise .strip:empty{display:none}
@media print{
  .exercise header{margin-bottom:.65em}
  .exercise h1{font-size:16pt;margin-bottom:.2em}
  .exercise ol{margin:0}
  .exercise ol li{grid-template-columns:20% 1fr;gap:.8em;padding:1.6mm 0}
  .exercise ol img{height:23mm}
  .exercise li>div{display:flex;flex-wrap:wrap;align-items:center;gap:.45em 1em}
  .exercise li p{width:100%}
  .exercise h3,.exercise .strip,.exercise .order{margin:0}
  .exercise .strip{width:24mm;height:4mm}
  .exercise .outline{height:min(174mm,calc(232mm - var(--steps)*27mm));margin-bottom:2mm}
}`;

export function saveSheet(
  plan: MarkerPlan, mood: string, line: SceneSettings['line'], ink: InkPreview, selected: Recipe,
): void {
  const { overview, regions } = illustrations(plan, line, ink, selected);
  const whiteWidth = plan.recipes.find(r=>r.steps.at(-1)?.white)?.steps.at(-1)?.whiteWidth;
  const checklist = plan.pens.map(pen =>
    `<li><label><input type="checkbox">${swatch(pen)} <small>${text(pen.old)}</small></label></li>`).join('');
  const recipes = [...plan.recipes].sort((a, b) =>
    a.name.localeCompare(b.name, 'nb', { numeric: true }) || a.material.localeCompare(b.material, 'nb'));
  const rows = recipes.map(recipe => {
    const steps = recipe.steps.map(step => {
      const order = step.layers ? step.layers.map(p => p.code).join(' → ') : step.label;
      return `<div>${swatch(step.pen,step.white,step.preview)}<small>${text(order)}</small></div>`;
    }).join('');
    return `<tr><td><b>${text(recipe.name)}</b><small>${text([finish(recipe), recipe.difficulty].filter(Boolean).join(' · '))}</small></td>
      <td><div class="steps">${steps}</div></td></tr>`;
  }).join('');
  saveHtml('Tusjskolen-Honolulu-72.html', `<header>Tusjskolen<span>Ohuhu Honolulu 72</span></header>
<h1>Kaninens soverom</h1>
<section class="${plan.pens.length <= 32 ? 'shortList' : ''}">${overview ? `<img alt="Simulerte tusjlag i hele motivet" src="${overview}">` : ''}<div>
<h3>${text(mood)} · ${recipes.length} flater</h3>
${plan.profile ? '<p>Papirprofil · <b>'+text(plan.profile.name)+'</b> · '+plan.pens.filter(p=>plan.profile?.samples[p.code]).length+' av '+plan.pens.length+' valgte tusjer er målt.</p>' : ''}
<p>${plan.challenge ? 'Følg pilene i hvert felt. La hvert lag tørke før neste strøk.' :
  plan.mode==='nearest' ? 'Bruk ett lag med den nærmeste fargen i hvert felt.' :
  'Les hvert felt fra venstre mot høyre.'} Spar hvitt papir der det står Papir.</p>
${plan.white ? '<p>Valgfritt ekstra verktøy · Hvit Posca '+(whiteWidth ? whiteWidth.toLocaleString('nb-NO')+' mm ' : '')+'til de siste høylysene på tørt papir.</p>' : ''}
<p>På neste side kan du øve på ${text(selected.name)}. Deretter følger alle oppskriftene.</p>
<h3>Prøv på et eget ark</h3>
<p>Fargene er digitale anslag. Test på samme papir først. Blender 0 er fargeløs og kan flytte blekk.</p>
</div></section>
<h2>Finn frem ${plan.pens.length} ${plan.pens.length === 1 ? 'tusj' : 'tusjer'}</h2>
<p>Ny kode står i <b>fet skrift</b>. Den lille koden er for eldre sett.</p>
<ul>${checklist}</ul>
${study(selected, ink, regions)}
<article><h2>Oppskrifter · ${text(mood)}</h2>
<table><thead><tr><th>Flate og materiale</th><th>Trinn i rekkefølge · nye koder</th></tr></thead>
<tbody>${rows}</tbody></table></article>`);
}

function saveHtml(name: string, content: string) {
  const html = `<!doctype html>
<html lang="nb"><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tusjskolen · Kaninens soverom</title><style>${styles}</style>
${content}</html>`;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

// Keep the full, uncropped original separate from the calibrated step thumbnails.
// The worksheet must still work when line visibility in the atelier is set to 0.
export function saveExercise(
  plan: MarkerPlan, mood: string, line: SceneSettings['line'], ink: InkPreview, selected: Recipe,
): boolean {
  const source = document.querySelector<HTMLImageElement>('.inkFrame img');
  if (!source?.complete || !source.naturalWidth) return false;
  const paper = document.createElement('canvas');
  paper.width = source.naturalWidth;
  paper.height = source.naturalHeight;
  const ctx = paper.getContext('2d');
  if (!ctx) return false;
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillRect(0, 0, paper.width, paper.height);
  const { regions } = illustrations(plan, { ...line, opacity:100, dark:true }, ink, selected, true);
  if (!regions.length) return false;
  const outline = paper.toDataURL();
  if (!outline.startsWith('data:image/png')) return false;
  saveHtml('Tusjskolen-ovelse.html', exercisePage(selected, mood, ink, outline, regions));
  return true;
}

export function exercisePage(selected: Recipe, mood: string, ink: InkPreview, outline: string, regions: string[]) {
  const paperOnly = !selected.steps.some(s => s.pen || s.white);
  const hint = paperOnly ? 'La det lilla feltet stå hvitt når du fargelegger rundt det.' :
    'Følg de skraverte feltene i rekkefølge. Prøv fargene på samme papir først. Fargene er anslag.';
  return `<main class="exercise" style="--steps:${selected.steps.length}">
    <header>Tusjskolen · Øv på én flate<span>Ohuhu Honolulu 72</span></header>
    <h1>${text(selected.name)} · ${text(finish(selected) || 'Original')}</h1>
    <p><b>${text(mood)} · ${text(selected.difficulty)}</b> · ${hint}</p>
    <img class="outline" alt="Kaninens soverom, original strek til fargelegging" src="${outline}">
    <ol>${exerciseSteps(selected, ink, regions)}</ol>
  </main>`;
}
