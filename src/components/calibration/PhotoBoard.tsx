import {useLayoutEffect, useRef, useState, type PointerEvent} from 'react';
import type {Point} from '../../engine/calibration/sample';
import type {Reading} from '../../engine/calibration/photo';

const clamp = (n:number)=>Math.max(0,Math.min(1,n));
type Props = {
  photo: ImageData; points:Point[]; batch:boolean; prompt:string; readings:Reading[];
  onPoint:(p:Point)=>void;
};

export function PhotoBoard({photo,points,batch,prompt,readings,onPoint}:Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const active = useRef<number|null>(null);
  const lens = useRef<HTMLCanvasElement>(null);
  const [aim, setAim] = useState<Point|null>(null);
  const {width,height} = photo;
  const radius = Math.max(2,.015*Math.min(width,height));
  useLayoutEffect(()=>{canvas.current?.getContext('2d')?.putImageData(photo,0,0);},[photo]);
  useLayoutEffect(()=>{
    const ctx = lens.current?.getContext('2d');
    if (!canvas.current || !ctx || !aim) return;
    ctx.clearRect(0,0,120,120);
    const scale = Math.min(width,height) / 11;
    ctx.drawImage(canvas.current,aim.x*width-scale/2,aim.y*height-scale/2,scale,scale,0,0,120,120);
  },[aim,width,height]);
  function position(e:PointerEvent<HTMLCanvasElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    return {x:clamp((e.clientX-box.x)/box.width),y:clamp((e.clientY-box.y)/box.height)};
  }
  function mark(p:Point,r:number,color:string,key:string) {
    return <circle key={key} cx={p.x*width} cy={p.y*height} r={r} fill="none" stroke={color}
      strokeWidth={1.6} vectorEffect="non-scaling-stroke"/>;
  }
  return <div className="photoBox"><div className="photoTarget">
    <canvas width={width} height={height} tabIndex={0} role="button" ref={canvas} aria-label={prompt}
      onPointerDown={e=>{
        if (!e.isPrimary || e.button!==0) {active.current=null; setAim(null);return;}
        active.current=e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        setAim(position(e));
      }}
      onPointerMove={e=>{if(e.isPrimary && active.current===e.pointerId) setAim(position(e));}}
      onPointerCancel={e=>{if(e.isPrimary) { active.current=null;setAim(null); }}}
      onPointerUp={e=>{
        if(!e.isPrimary || active.current!==e.pointerId) return;
        active.current=null;
        onPoint(position(e)); setAim(null);
      }}
      onKeyDown={e=>{
        const d = e.shiftKey ? 10 : 1;
        const p = aim ?? points.at(-1) ?? {x:.5,y:.5};
        if (e.key==='Enter' || e.key===' ') {e.preventDefault(); onPoint(p);setAim(null);}
        if (!e.key.startsWith('Arrow')) return;
        e.preventDefault();
        setAim({x:clamp(p.x+(e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0)/width),
          y:clamp(p.y+(e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0)/height)});
      }}/>
    <svg viewBox={'0 0 '+width+' '+height} aria-hidden="true">
      {batch && readings.map(row=>mark(row.ink,row.radius,row.hex?'#34bfa5':'#e14a56',row.key))}
      {!batch && points.map((p,i)=>mark(p,radius,i?'#fbda72':'#81eee7','r'+i))}
      {aim && mark(aim,batch ? radius/2 : radius,'#fff','aim')}
    </svg>
    {points.map((p,i)=><span key={i} style={{left:p.x*100+'%',top:p.y*100+'%'}}>{i+1}</span>)}
    {aim && <div className="photoLens" style={aim.x>.5?{left:4}:{right:4}}><canvas ref={lens} width={120} height={120}/></div>}
  </div></div>;
}
