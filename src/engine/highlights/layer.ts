import type { MarkerCapture } from '../markers/capture';
import type { SceneSettings } from '../../scene/types';
import { usesWhite } from '../markers/challenge.ts';
import { drawStroke } from './brush.ts';
import { chooseHighlights } from './choose.ts';

// Apply the same centring and calibration as .inkFrame, before pan and zoom.
function outline(img:HTMLImageElement, {width:w,height:h}:MarkerCapture, line:SceneSettings['line']){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d')!;
  const width=w*line.scale/100,height=width*img.naturalHeight/img.naturalWidth;
  ctx.drawImage(img,(w-width)/2+line.x*w/100,(h-height)/2+line.y*h/100,width,height);
  const data=ctx.getImageData(0,0,w,h).data;
  const alpha=new Uint8Array(w*h);
  for(let i=0;i<alpha.length;i++)alpha[i]=data[i*4+3];
  return alpha;
}

function paint(canvas:HTMLCanvasElement,frame:MarkerCapture){
  const {width:w,height:h,strokes}=frame;
  canvas.width=w*2;canvas.height=h*2;
  const ctx=canvas.getContext('2d')!;
  ctx.scale(2,2);
  for(const s of strokes??[])drawStroke(ctx,s);
  if(!strokes?.length)return;
  // Downsample the actual nib coverage for the tutorial and print masks.
  const small=document.createElement('canvas');
  small.width=w;small.height=h;
  const reduced=small.getContext('2d')!;
  reduced.drawImage(canvas,0,0,w,h);
  const pixels=reduced.getImageData(0,0,w,h).data;
  const mask=new Uint8Array(w*h);
  for(let i=0;i<mask.length;i++)mask[i]=pixels[4*i+3];
  frame.highlights=mask;
}

type Receive = (frame:MarkerCapture|null)=>void;

/** One cache per loaded model. Panning, zooming, inspecting and entering a
 * tutorial reuse the exact same placement. Sliders only sample after settling. */
export function finishingLayer(canvas:HTMLCanvasElement, capture:()=>MarkerCapture,
  count:(n:number|null)=>void) {
  let base:MarkerCapture|undefined, finished:MarkerCapture|undefined;
  let baseKey='',key='',timer=0;
  let waiting: Receive | undefined;
  function reset(){
    window.clearTimeout(timer);timer=0;
    key='';baseKey='';base=finished=waiting=undefined;
  }
  function show(n:number){
    canvas.hidden=!n;
    canvas.dataset.count=String(n);
    count(n);
  }
  function update(s:SceneSettings, image:HTMLImageElement|null, receive?: Receive, defer=false){
    const enabled=usesWhite(s);
    const source=JSON.stringify([s.illustration,s.stil,s.shot,s.challenge,s.door,s.lights,s.mood,
      s.light,s.artistic,s.shadows,s.contact,s.extraX,s.extraZ,s.meshOverrides,s.colorOverrides,s.materialOverrides]);
    const next=JSON.stringify([source,enabled,s.white,s.whiteWidth,s.line.scale,s.line.x,s.line.y,!!image?.naturalWidth]);
    if(next===key && finished){
      receive?.(finished);
      return;
    }
    if(next!==key){
      window.clearTimeout(timer);timer=0;
      key=next;finished=waiting=undefined;
      canvas.hidden=true;canvas.dataset.count='';
      if(source!==baseKey)base=undefined;
      if(!enabled)show(0);else count(null);
    }
    if(!enabled && !receive)return;
    if(enabled && (!image || !image.complete))return;
    // A white-only job may already be queued when the user finishes
    // calibrating. Attach the current consumer to the existing job.
    if(receive)waiting=receive;
    if(timer && (!receive || defer))return;
    const process=()=>{
      timer=0;
      const deliver=waiting;
      waiting=undefined;
      try{
        if(!base){base=capture();baseKey=source}
        const result={...base};
        if(enabled && image?.naturalWidth){
          const mask=outline(image,result,s.line);
          result.strokes=chooseHighlights(result,s,mask);
          paint(canvas,result);
        }
        finished=result;
        show(result.strokes?.length??0);
        deliver?.(result);
      }catch(error){
        console.warn('Kunne ikke beregne tusjlag eller høylys.',error);
        show(0);
        deliver?.(base??null);
      }
    };
    // Keep the lit scene responsive during slider drags. A guide request
    // takes precedence over the scheduled atelier sample.
    if(receive && !defer){
      window.clearTimeout(timer);
      process();
    }else timer=window.setTimeout(process,100);
  }
  return {update,reset};
}
