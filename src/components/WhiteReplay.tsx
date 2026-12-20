import { Play, Square } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { strokeDirection } from '../engine/markers/lesson';
import { drawStroke } from '../engine/highlights/brush';
import type { HighlightStroke } from '../engine/highlights/types';
import type { MarkerCapture } from '../engine/markers/capture';
import type { SceneSettings } from '../scene/types';

type Props = {
  frame:MarkerCapture;
  line:SceneSettings['line'];
  stroke:HighlightStroke;
  name:string;
  number:number;
  count:number;
  width:number;
};

function closeup(frame:MarkerCapture, line:Props['line'], stroke:HighlightStroke) {
  // Use unzoomed page coordinates, including the user's calibration.
  // A small crop from the existing capture avoids a second WebGL render.
  const xs=stroke.path.map(p=>p.x), ys=stroke.path.map(p=>p.y);
  const left=Math.min(...xs), right=Math.max(...xs), top=Math.min(...ys), bottom=Math.max(...ys);
  const w=Math.min(frame.width,frame.height*2,Math.max(80,Math.ceil(Math.max(right-left,2*(bottom-top))*2)+40));
  const h=Math.ceil(w/2);
  const x=Math.max(0, Math.min(frame.width-w,Math.round((left+right-w)/2)));
  const y=Math.max(0, Math.min(frame.height-h,Math.round((top+bottom-h)/2)));
  const tile=document.createElement('canvas');
  tile.width=w; tile.height=h;
  const raw=tile.getContext('2d')!;
  const crop=raw.createImageData(w,h);
  for (let j=0;j<h;j++) {
    const src=((y+j)*frame.width+x)*4;
    crop.data.set(frame.rgba.subarray(src,src+w*4),j*w*4);
  }
  raw.putImageData(crop,0,0);
  const base=document.createElement('canvas');
  base.width=480; base.height=240;
  const ctx=base.getContext('2d')!;
  ctx.drawImage(tile,0,0,base.width,base.height);
  const outline=document.querySelector<HTMLImageElement>('.inkFrame img');
  const transform=(target:CanvasRenderingContext2D)=>{
    target.scale(base.width/w,base.height/h);
    target.translate(-x,-y);
  };
  if (outline?.complete && outline.naturalWidth && line.opacity) {
    const iw=frame.width*line.scale/100, ih=iw*outline.naturalHeight/outline.naturalWidth;
    transform(ctx);
    ctx.globalAlpha=line.opacity/100;
    if (line.dark) ctx.filter='brightness(.16)';
    ctx.drawImage(outline,(frame.width-iw)/2+frame.width*line.x/100,(frame.height-ih)/2+frame.height*line.y/100,iw,ih);
  }
  return (dest:CanvasRenderingContext2D,progress:number)=>{
    dest.drawImage(base,0,0);
    if (progress<=0) return;
    dest.save();
    transform(dest);
    drawStroke(dest,stroke,progress);
    dest.restore();
  };
}

export function WhiteReplay({ frame, line, stroke, name, number, count, width }:Props) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const draw=useRef<ReturnType<typeof closeup>>(null);
  const [progress,seek]=useState(1);
  const [playing,play]=useState(false);
  useLayoutEffect(()=>{
    draw.current=closeup(frame,line,stroke);
  },[frame,line,stroke]);
  useLayoutEffect(()=>{
    const ctx=canvas.current?.getContext('2d');
    if (ctx) draw.current?.(ctx,progress);
  },[progress,frame,line,stroke]);
  useEffect(()=>{
    if (!playing) return;
    const start=performance.now();
    let raf=requestAnimationFrame(animate);
    function animate(now:number) {
      const fraction=Math.max(0,Math.min(1,(now-start)/1800));
      seek(fraction);
      if (fraction<1) raf=requestAnimationFrame(animate);
      else play(false);
    }
    return ()=>cancelAnimationFrame(raf);
  },[playing]);
  const action=strokeDirection(stroke.path);
  const length=stroke.mm.toLocaleString('nb-NO',{maximumFractionDigits:1});
  return <div className="whiteReplay">
    <div className="replaySummary"><span>{name} · </span>Strøk {number} av {count} · {width.toLocaleString('nb-NO')} mm penn</div>
    <canvas ref={canvas} width={480} height={240} role="img"
      aria-label={'Nærbilde av høylyset. Dra '+action+'.'}/>
    <div className="replayTools">
      <button onClick={()=>{
        if (!playing) seek(0);
        play(!playing);
      }}>{playing ? <><Square size={12} aria-hidden="true"/>Stopp</> : <><Play size={12} aria-hidden="true"/>Vis strøket</>}</button>
      <input aria-label="Følg strøket" type="range" min={0} max={100} value={Math.round(progress*100)}
        onChange={e=>{play(false);seek(+e.currentTarget.value/100)}}/>
    </div>
    <small>Dra ca. {length} mm {action} ved 17 cm bildebredde.</small>
  </div>;
}
