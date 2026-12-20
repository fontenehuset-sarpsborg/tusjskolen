import type { HighlightStroke } from './types';

const clamp=(v:number)=>Math.max(0,Math.min(1,v));

/** Brush contact is evaluated in page space, so a zoom or a tutorial
 * enlargement never changes the grain, the lift or the width of a mark. */
export function drawStroke(ctx:CanvasRenderingContext2D, s:HighlightStroke, progress=1) {
  if (progress<=0 || !s.path.length) return;
  const {path,width}=s;
  const xs=path.map(p=>p.x), ys=path.map(p=>p.y);
  const x0=Math.floor(Math.min(...xs)-width-1), y0=Math.floor(Math.min(...ys)-width-1);
  const w=Math.ceil(Math.max(...xs)+width+1-x0),h=Math.ceil(Math.max(...ys)+width+1-y0);
  const scale=4;
  const stamp=document.createElement('canvas');
  stamp.width=w*scale;stamp.height=h*scale;
  const surface=stamp.getContext('2d')!;
  const pixels=surface.createImageData(stamp.width,stamp.height);
  const seed=path[0].x*.63+path[0].y*.21;
  const pressure=[.58,.95,1,.91,.96,.82,.76,.46,.13];
  for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j];
    const span=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)*6));
    for(let k=0;k<=span;k++){
      const f=k/span,t=(j-1+f)/(path.length-1);
      if(t>progress) break;
      const x=a.x+(b.x-a.x)*f, y=a.y+(b.y-a.y)*f;
      const phase=8*clamp(t+.08*Math.sin(seed)*Math.sin(t*Math.PI));
      const i=Math.min(7,Math.floor(phase));
      const force=pressure[i]+(phase-i)*(pressure[i+1]-pressure[i]);
      const r=width*.5*force*(1+.07*Math.cos(seed*3+t*21)+.045*Math.sin(seed+t*39));
      const flow=.96-.07*Math.cos(13*t+seed)-.22*clamp((t-.52)/.47);
      for(let v=Math.floor((y-y0-r-.6)*scale);v<=(y-y0+r+.6)*scale;v++){
        for(let u=Math.floor((x-x0-r-.6)*scale);u<=(x-x0+r+.6)*scale;u++){
          const px=x0+(u+.5)/scale,py=y0+(v+.5)/scale;
          const dx=px-x,dy=py-y;
          const d=Math.sqrt(dx*dx+dy*dy-.19*dx*dy);
          const contact=clamp(.5+(r-d)/.82)*flow;
          if(!contact)continue;
          const tooth=Math.sin(8*px+3*py)*Math.cos(4*py-2.2*px+.6*Math.sin(px));
          const alpha=255*clamp(contact*(s.opacity+.18*tooth*(1.38-contact)));
          const offset=(v*stamp.width+u)*4;
          if(alpha<=pixels.data[offset+3])continue;
          pixels.data[offset]=pixels.data[offset+1]=pixels.data[offset+2]=255;
          pixels.data[offset+3]=alpha;
        }
      }
    }
  }
  surface.putImageData(pixels,0,0);
  ctx.drawImage(stamp,x0,y0,w,h);
}
