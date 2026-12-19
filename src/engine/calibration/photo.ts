import { measure, project, type Point, type Photo, type Measurement } from './sample.ts';
import { cells, detectPage } from './chart.ts';
import { sampleKey } from './profile.ts';
import { honolulu } from '../markers/honolulu.ts';

export async function decodePhoto(file: File): Promise<ImageData> {
  if (!file.size || file.size > 32_000_000) throw Error('Velg et bilde under 32 MB.');
  if (!/^image\/(png|jpeg|webp|heic|heif|avif)$/i.test(file.type))
    throw Error('Velg et fotografi. JPEG eller PNG fungerer best.');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    try { await img.decode(); } catch { throw Error('Kunne ikke åpne bildet. Prøv JPEG eller PNG.'); }
    if (Math.min(img.naturalWidth,img.naturalHeight) < 100) throw Error('Bildet er for lite. Ta et nærbilde.');
    const scale = Math.min(1,2200/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth*scale);
    canvas.height = Math.round(img.naturalHeight*scale);
    try {
      const ctx = canvas.getContext('2d', {colorSpace:'srgb'})!;
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      return ctx.getImageData(0,0,canvas.width,canvas.height);
    } finally {
      canvas.width = canvas.height = 1;
    }
  } finally { URL.revokeObjectURL(url); }
}

export type Reading = Measurement & {key:string; white:Point; ink:Point; radius:number};
export function readSheet(photo:Photo, corners:Point[], page:number) {
  const found = detectPage(photo,corners);
  const readings:Reading[] = cells(found ?? page).map(cell=>{
    const white = project(corners,cell.white);
    const ink = project(corners,cell.ink);
    const radius = .16*Math.hypot((white.x-ink.x)*photo.width,(white.y-ink.y)*photo.height);
    return {white,ink,radius,key:sampleKey(cell.codes,cell.wet),...measure(photo,white,ink,radius)};
  });
  return {readings,found};
}

export function checkOrder(r:Reading) {
  const standard = honolulu.find(p=>p.code===r.key);
  if (!standard || !r.hex) return false;
  const rgb = (color:string) => [1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  const a = rgb(standard.hex);
  return Math.hypot(...rgb(r.hex).map((v,i)=>v-a[i])) > 105;
}
