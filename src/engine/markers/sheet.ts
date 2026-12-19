import type { SceneSettings } from '../../scene/types';
import type { Pen } from './honolulu';
import type { MarkerPlan } from './markerEngine';

// GLB names and saved settings are user input. Only known hex colours enter CSS.
function text(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function swatch(pen: Pen | null) {
  const color = pen && /^#[0-9a-f]{6}$/i.test(pen.hex) ? pen.hex : '#ffffff';
  return `<i style="border-color:${color}"></i><b>${pen ? text(pen.code) : 'Papir'}</b>`;
}

// Reproduce the full-frame projection and ink calibration, independent of pan or zoom.
function preview({ width, height, ids, zones, recipes }: MarkerPlan, line: SceneSettings['line']) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const image = ctx.createImageData(width, height);
  const colors = new Map(recipes.map(recipe => [
    recipe.id, recipe.steps.map(step => step.pen ? parseInt(step.pen.hex.slice(1), 16) : 0xffffff),
  ]));
  for (let i = 0; i < ids.length; i++) {
    const rgb = colors.get(ids[i])?.[zones[i]];
    if (rgb === undefined) continue;
    image.data[4 * i] = rgb >> 16;
    image.data[4 * i + 1] = (rgb >> 8) & 255;
    image.data[4 * i + 2] = rgb & 255;
    image.data[4 * i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  const ink = document.querySelector<HTMLImageElement>('.inkFrame img');
  if (ink?.complete && ink.naturalWidth && line.opacity) {
    const w = width * line.scale / 100;
    const h = w * ink.naturalHeight / ink.naturalWidth;
    ctx.globalAlpha = line.opacity / 100;
    if (line.dark) ctx.filter = 'brightness(.16)';
    ctx.drawImage(ink, (width-w)/2 + width*line.x/100, (height-h)/2 + height*line.y/100, w, h);
  }
  return `<img alt="Fargekart for motivet" src="${canvas.toDataURL()}">`;
}

const styles = `
@page{size:A4;margin:13mm}
*{box-sizing:border-box}
body{margin:0 auto;max-width:860px;padding:20px;font:14px/1.4 system-ui,sans-serif;color:#2d2534}
h1,h2,h3,p{margin:0 0 .55em}
h1{font:700 2.4em Georgia,serif;letter-spacing:-.03em}
h2{font-size:1.4em}
h3{font-size:1.1em}
small,p{color:#544d5c}
header{display:flex;justify-content:space-between;gap:1em;align-items:baseline;flex-wrap:wrap;
  color:#7e4764;font-size:.85em;letter-spacing:.1em;text-transform:uppercase;font-weight:700;
  border-bottom:2px solid;padding-bottom:.6em;margin-bottom:1em}
section{display:flex;align-items:center;gap:1em;margin-bottom:1em}
img{width:56%;max-height:98mm;object-fit:contain}
ul{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(4,1fr);column-gap:1em}
label{display:flex;align-items:center;gap:.45em;padding:.42em 0;border-bottom:1px solid #dfdae1;cursor:pointer}
input{margin:0;width:1em;height:1em;accent-color:#7e4764}
i{display:inline-block;border:solid .57em;border-radius:50%;vertical-align:middle;outline:1px solid #0002}
article{margin-top:2em;break-before:page}
table{width:100%;table-layout:fixed;border-collapse:collapse;text-align:left}
th,td{padding:.45em 0;border-bottom:1px solid #d5cfd8;overflow-wrap:anywhere}
th:first-child,td:first-child{width:32%;padding-right:1em}
td small{display:block}
tr,li{break-inside:avoid}
.steps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.35em}
.steps i{margin-right:.25em}
@media screen and (max-width:690px){
  ul{grid-template-columns:repeat(2,1fr)}
  section,table,tbody,td,tr{display:block}
  img,td:first-child{width:100%}
  thead{display:none}
  td:first-child{border:0;padding-bottom:0}
  .steps{grid-template-columns:repeat(auto-fit,minmax(5em,1fr))}
}
@media print{
  body{font-size:9pt;padding:0;print-color-adjust:exact;-webkit-print-color-adjust:exact}
  article{margin-top:0}
  label{padding:.29em 0}
}`;

export function saveSheet(plan: MarkerPlan, mood: string, line: SceneSettings['line']): void {
  const checklist = plan.pens.map(pen =>
    `<li><label><input type="checkbox">${swatch(pen)} <small>${text(pen.old)}</small></label></li>`).join('');
  const recipes = [...plan.recipes].sort((a, b) =>
    a.name.localeCompare(b.name, 'nb', { numeric: true }) || a.material.localeCompare(b.material, 'nb'));
  const rows = recipes.map(recipe => {
    const material = [...new Set([recipe.material, recipe.finish].filter(Boolean))].join(' → ');
    const steps = recipe.steps.map(step =>
      `<div>${swatch(step.pen)}<small>${text(step.label)}</small></div>`).join('');
    return `<tr><td><b>${text(recipe.name)}</b><small>${text([material, recipe.difficulty].filter(Boolean).join(' · '))}</small></td>
      <td><div class="steps">${steps}</div></td></tr>`;
  }).join('');
  const html = `<!doctype html>
<html lang="nb"><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tusjskolen · Kaninens soverom</title><style>${styles}</style>
<header>Tusjskolen<span>Ohuhu Honolulu 72</span></header>
<h1>Kaninens soverom</h1>
<section>${preview(plan, line)}<div>
<h3>${text(mood)} · ${recipes.length} flater</h3>
<p>Les hvert felt fra venstre mot høyre. La markerte høylys stå igjen som hvitt papir.</p>
<p>Bruk tusjguiden i appen for å se nøyaktig hvor hvert trinn hører hjemme.</p>
<h3>Prøv på et eget ark</h3>
<p>Fargene er digitale anslag. Test på samme papir først. Blender 0 er fargeløs og kan flytte blekk.</p>
</div></section>
<h2>Finn frem ${plan.pens.length} ${plan.pens.length === 1 ? 'tusj' : 'tusjer'}</h2>
<p>Ny kode står i <b>fet skrift</b>. Den lille koden er for eldre sett.</p>
<ul>${checklist}</ul>
<article><h2>Oppskrifter · ${text(mood)}</h2>
<table><thead><tr><th>Flate og materiale</th><th>Trinn i rekkefølge · nye koder</th></tr></thead>
<tbody>${rows}</tbody></table></article></html>`;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  link.download = 'Tusjskolen-Honolulu-72.html';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
