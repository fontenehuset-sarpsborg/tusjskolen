import { honolulu } from '../markers/honolulu.ts';
import { project, type Photo, type Point } from './sample.ts';

export type Cell = { codes: string[]; wet?: boolean; white: Point; ink: Point };

// Geometry in mm on an A4 sheet with a 9 mm margin. Both the printed marks
// and the app's sampling grid use this frame, independent of printer scale.
const frame = { x: 8, y: 42, width: 176, height: 202 };
const points = [[0,0], [1,0], [1,1], [0,1]] as const;
const position = (x: number, y: number) => ({
  x: (x - frame.x) / frame.width,
  y: (y - frame.y) / frame.height,
});

// One solid block per page, bookended by two fixed guards. Requiring both
// guards prevents a sideways tap error from selecting an adjacent page.
const marks = [117, 127, 137, 147, 157, 167];
const markY = 43;

export function detectPage(photo: Photo, corners: Point[]): number | null {
  const { width, height, data } = photo;
  if (width < 100 || height < 100 || data.length !== width*height*4) return null;
  const levels: number[] = [];
  try {
    for (const cx of marks) {
      let light = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const p = project(corners, position(cx + dx*1.6, markY + dy));
          const i = 4 * (Math.floor(p.y*height) * width + Math.floor(p.x*width));
          if (data[i+3] < 250) return null;
          light += .21 * data[i] + .72 * data[i+1] + .07 * data[i+2];
        }
      }
      levels.push(light/9);
    }
  } catch {
    return null;
  }
  const inner = levels.slice(1, 5);
  const index = inner.indexOf(Math.min(...inner));
  const dark = Math.max(levels[0], levels[5], inner[index]);
  const paper = Math.min(...inner.filter((_, i) => i !== index));
  return paper >= 110 && dark < .56*paper ? index + 1 : null;
}

function pageMarks(page: number) {
  return marks.map((x,i) => i === 0 || i === page || i === 5
    ? `<rect x="${x-4}" y="${markY-4}" width="8" height="8" rx=".45" fill="#211a22"/>`
    : `<path class="line" d="M${x-4} ${markY+4}h8"/>`).join('');
}

function sample(x: number, y: number, codes: string[], wet?: boolean): Cell {
  const pair = { codes, white: position(x, y), ink: position(x + 18, y) };
  return wet == null ? pair : { ...pair, wet };
}

const duvet = ['BGY15', 'BGY24', 'B115'];
const pairs = [...duvet.map(code => [code, code]), duvet.slice(0, 2), duvet.slice(1)];

export function cells(page: number): Cell[] {
  if (!Number.isInteger(page) || page < 1 || page > 4) return [];
  const codes = page === 4 ? duvet : honolulu.slice((page - 1) * 24, page * 24).map(p => p.code);
  const grid = codes.map((code, i) =>
    sample(39 + 58 * (i % 3), 60.75 + 23.5 * Math.floor(i / 3), [code]));
  if (page === 4) {
    pairs.forEach((pair, i) => {
      const y = 110 + i * 28;
      grid.push(sample(87, y, [...pair], true), sample(145, y, [...pair], false));
    });
  }
  return grid;
}

function targets() {
  return points.map(([u,v], i) => {
    const x = frame.x + frame.width * u, y = frame.y + frame.height * v;
    return `<g class="target" transform="translate(${x} ${y})">
      <circle r="3.6"/><path d="M-5 0H5M0 -5V5"/>
      <text x="${u ? -8.8 : 8.8}" y="1.55" class="heavy" text-anchor="middle">${i+1}</text>
    </g>`;
  }).join('');
}

function fields(cell: Cell) {
  const x = frame.x + frame.width * cell.white.x, y = frame.y + frame.height * cell.white.y;
  const inkX = frame.x + frame.width * cell.ink.x;
  const label = cell.wet === false ? '' : `
    <text x="${cell.wet ? 12 : x-27}" y="${y-.45}" class="heavy">${cell.codes.join(' → ')}</text>
    <text x="${cell.wet ? 12 : x-27}" y="${y+5.15}" class="muted">${cell.codes.map(c => honolulu.find(p => p.code === c)!.old).join(' → ')}</text>`;
  return `${label}<circle class="paper" cx="${x}" cy="${y}" r="6.4"/>
    <rect class="ink" x="${inkX-8}" y="${y-8}" width="16" height="16" rx=".9"/>`;
}

function rules(page: number) {
  const stop = page === 4 ? 72.5 : 237;
  const divider = (y: number) => `<path class="line" d="M10 ${y}H182"/>`;
  const top = `<path class="line" d="M67 49V${stop}M125 49V${stop}"/>`;
  if (page !== 4) return top + Array.from({length:7}, (_,i) => divider(72.5 + i*23.5)).join('');
  return top + divider(72.5) + `
    <text class="label" x="12" y="82">TO LAG</text>
    <text class="heavy" x="96" y="82" text-anchor="middle">Vått i vått</text>
    <text class="heavy" x="154" y="82" text-anchor="middle">La tørke</text>
    <text class="muted" x="12" y="89">Følg pilen i hvert felt.</text>
    <text class="muted" x="96" y="89" text-anchor="middle">Legg lag to med én gang.</text>
    <text class="muted" x="154" y="89" text-anchor="middle">Vent til lag én er tørt.</text>
    <path class="line" d="M67 96V236M125 96V236"/>
    ${Array.from({length:5}, (_,i) => divider(96 + i*28)).join('')}`;
}

function sheet(page: number) {
  const practice = page === 4;
  const title = practice ? 'Lag på lag' : 'Fargeprøver';
  const start = (page - 1) * 24 + 1;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 276" role="img" aria-label="Ark ${page} av 4. ${title}">
    <text x="8" y="6" class="label">TUSJSKOLEN</text>
    <text x="184" y="6" class="label" text-anchor="end">OHUHU HONOLULU 72</text>
    <text x="8" y="19" class="title">${title}</text>
    <text x="184" y="18" text-anchor="end" class="heavy">Ark ${page} av 4  ·  ${practice ? 'Dyna i V10' : 'Tusj '+start+'–'+(start+23)}</text>
    <text x="8" y="27">${practice ? 'Prøv ett lag av hver tusj øverst. I radene under fyller du hele firkanten to ganger.' :
      'Bruk samme papir som til motivet. Fyll hver firkant med ett jevnt lag av tusjen som står til venstre.'}</text>
    <text x="8" y="33">Stor skrift viser ny kode. Bruk den lille koden hvis du har eldre tusjer.</text>
    ${targets()}${pageMarks(page)}
    <circle class="paper" cx="27" cy="42" r="2.5"/>
    <text x="32" y="43.25">La papiret stå hvitt</text>
    <rect class="ink" x="72.5" y="39.5" width="5" height="5" rx=".5"/>
    <text x="80" y="43.25">Fyll med tusj</text>
    ${rules(page)}
    ${cells(page).map(fields).join('')}
    <text x="34" y="245">Papir</text><text x="119" y="245">Dato</text>
    <path class="ink" d="M46 245h62M130 245h29"/>
    <path class="accent" d="M8 253H184"/>
    <text x="8" y="261" class="label">FOTOGRAFER</text>
    <text x="8" y="267">La blekket tørke. Ta bildet rett ovenfra i jevnt</text>
    <text x="8" y="272">lys uten skygger. Få med alle fire hjørnemerker.</text>
    <text x="102" y="261" class="label">LES INN I TUSJSKOLEN</text>
    <text x="102" y="267">Velg ark ${page}. Trykk midt i kryssene fra 1 til 4.</text>
    <text x="102" y="272">Kontroller papir og tusj for hvert felt før lagring.</text>
  </svg>`;
}

export function chartHTML(): string {
  return `<!doctype html>
<html lang="nb"><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tusjskolen · Prøveark for Ohuhu Honolulu 72</title>
<style>
@page { size:A4 portrait; margin:9mm }
body{margin:0;background:#efecef;-webkit-text-size-adjust:100%;text-size-adjust:100%}
svg{display:block;width:100%;max-width:192mm;height:auto;margin:6mm auto;background:white;font:3.65px Arial,sans-serif;fill:#272230}
.title{font:bold 10.6px Georgia,serif}
.heavy{font-weight:bold;font-size:4.6px}
.label{font-size:3.15px;letter-spacing:.55px;font-weight:bold;fill:#7d345a}
.muted{font-size:3.5px;fill:#615968}
.line,.ink,.paper,.target circle,.target path,.accent{fill:none;stroke:#948997;stroke-width:.3}
.line{stroke:#d4cdd5}
.ink{stroke:#726071;stroke-width:.38}
.paper{stroke-dasharray:1.3 1}
.target circle,.target path{stroke:#211a22;stroke-width:.55}
.accent{stroke:#7d345a;stroke-width:.5}
@media print {
 body{background:white}
 svg{margin:0 auto;break-inside:avoid}
 svg+svg{break-before:page}
}
</style><body>${[1,2,3,4].map(sheet).join('')}</body></html>`;
}
