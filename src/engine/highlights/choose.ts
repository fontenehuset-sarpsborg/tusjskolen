import { usesWhite } from '../markers/challenge.ts';
import type { MarkerCapture,MarkerSurface } from '../markers/capture';
import type { SceneSettings } from '../../scene/types';
import { clearance,paths } from './contours.ts';
import type { HighlightStroke,Point } from './types';

function response(surface:MarkerSurface,s:SceneSettings){
  const {name,category,material}=surface;
  const edit=s.meshOverrides?.[name]?.material;
  const changed=edit!==undefined?edit:category && s.materialOverrides?.[category];
  // V10's flower centre borrows a brass slot for its pigment (see apply.ts).
  if(!changed && name==='Blomst.003' && material==='Messing')return;
  const finish=changed||material.replace(/\.\d{3}$/,'');
  if(/^(Messing|Kobber|Krom|Gull|Sølv|Bronse|Børstet stål)$/i.test(finish))
    return {strength:1.08,opacity:.99,width:1,length:31};
  if(/^(Keramikk|Porselen|Klart glass|Farget glass|Glass)$/i.test(finish))
    return {strength:1.12,opacity:1,width:1.04,length:22};
  if(/^(Silke|Sateng)$/i.test(finish))
    return {strength:.92,opacity:.88,width:.86,length:27};
  if(/^(Lakk|Lakkert tre|Blank maling)$/i.test(finish))
    return {strength:.78,opacity:.8,width:.76,length:18};
}

type Candidate=HighlightStroke & {score:number; center:Point; name:string};
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);

/** Choose gestures in the calibrated illustration, with no named positions,
 * image-space templates or per-roll randomness. Input light includes the
 * door, direct light and reflections after occlusion in the 3D scene. */
export function chooseHighlights(frame:MarkerCapture, s:SceneSettings, ink:Uint8Array):HighlightStroke[]{
  if(!usesWhite(s) || !frame.illumination)return [];
  const {window,wall,extra,table}=s.lights;
  if(!s.door && ![window,wall,extra,table].some(light=>light.enabled && light.power>0))return [];
  const {width:w,height:h,ids,rgba,illumination:light,surfaces}=frame;
  const finishes=[undefined,...surfaces.map(a=>response(a,s))];
  if(!finishes.some(Boolean))return [];
  const forced=s.white==='På';
  const nib=(s.whiteWidth??.4)*w/170;
  const inset=Math.max(4,Math.ceil(.5*nib+2.6));
  const d=clearance(w,h,ids,ink,finishes.map(Boolean));
  const y=new Uint8Array(ids.length);
  const values=finishes.map(()=>({sum:0,count:0,peak:0}));
  for(let i=0;i<ids.length;i++){
    if(!d[i])continue;
    y[i]=Math.round(.23*rgba[4*i]+.65*rgba[4*i+1]+.12*rgba[4*i+2]);
    const row=values[ids[i]];
    row.count++;row.sum+=y[i];row.peak=Math.max(row.peak,light[i]);
  }
  const index=(p:Point)=>Math.floor(p.y)*w+Math.floor(p.x);
  const best=new Map<number,Candidate>();
  for(const curve of paths(d,w,inset)){
    const id=ids[index(curve[0])],finish=finishes[id];
    if(!finish)continue;
    const stats=values[id];
    if(stats.peak<(forced?9:20) || stats.count<85)continue;
    const mean=stats.sum/stats.count;
    for(let j=0;j<curve.length-7;j+=3){
      let total=0,energy=0,length=0,min=255,parallel=0,turn=0;
      for(let k=j;k<curve.length && k<=j+42;k++){
        const p=curve[k],i=index(p);
        if(ids[i]!==id || d[i]<nib*.55+1.25 || y[i]<43 || y[i]>226 ||
           light[i]<Math.max(forced?5:12,stats.peak*.11))break;
        if(k>j)length+=distance(curve[k-1],p);
        if(length>finish.length)break;
        // Reject hooks, corners and tight S-curves. Their chord alone can
        // be long even though a real pen would need two changes of direction.
        if(k>=j+6){
          const a=curve[k-6],b=curve[k-5],c=curve[k-1];
          const ux=b.x-a.x,uy=b.y-a.y,vx=p.x-c.x,vy=p.y-c.y;
          if(ux*vx+uy*vy<.5*Math.hypot(ux,uy)*Math.hypot(vx,vy))break;
        }
        if(k>=j+8){
          const a=curve[k-8],b=curve[k-4];
          const ux=b.x-a.x,uy=b.y-a.y,vx=p.x-b.x,vy=p.y-b.y;
          const angle=Math.abs(Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy));
          turn+=angle/4;
          if(angle>.90 || turn>1.70)break;
        }
        total+=y[i];energy+=light[i];min=Math.min(min,light[i]);
        // Favour real contours in the drawing over a hidden material boundary.
        if(k%3===0){
          const a=curve[Math.max(j,k-2)],b=curve[Math.min(curve.length-1,k+2)];
          const reach=(inset+2)/Math.max(.1,distance(a,b));
          const line=index({x:p.x+(b.y-a.y)*reach,y:p.y-(b.x-a.x)*reach});
          if(ink[line]>80)parallel++;
        }
        if(length<Math.max(6,nib*2) || (k-j)%3)continue;
        const direct=distance(curve[j],p);
        if(direct<length*.78)break;
        const size=k-j+1,lit=energy/size,bright=total/size;
        if(lit<stats.peak*.32 || bright<mean-(forced?18:6))continue;
        const contrast=Math.min(1,(248-bright)/46);
        const arc=Math.min(1,(1-direct/length)*22);
        const focus=1+.08*(1-Math.min(1,2*distance(p,{x:w*.5,y:h*.5})/w));
        const score=finish.strength*contrast*focus*(.49*Math.sqrt(lit/255)+.12*min/255+
          .15*Math.min(1,parallel*3/size)+.18*Math.min(1,length/finish.length)+
          .13*Math.min(1,(bright-mean)/46)+.07*arc-.10*Math.max(0,turn-.85));
        if(score<(forced ? .40 : .57) || score<=(best.get(id)?.score??0))continue;
        const path=curve.slice(j,k+1);
        // The paper is normally worked top to bottom, or left to right.
        const deltaX=p.x-path[0].x,deltaY=p.y-path[0].y;
        if((Math.abs(deltaY)>Math.abs(deltaX)?deltaY:deltaX)<0)path.reverse();
        best.set(id,{id,path,score,name:surfaces[id-1].name,center:path[Math.floor(size/2)],
          mm:length*170/w,width:nib*finish.width,opacity:finish.opacity});
      }
    }
  }
  const selected:Candidate[]=[];
  // Spread accents across the picture. Several glints on the same
  // small lamp easily overwhelm a single reflection elsewhere.
  const candidates=[...best.values()];
  while(candidates.length && selected.length<(forced?6:3)){
    let winner:Candidate|undefined,top=0;
    for(const c of candidates){
      if(selected.some(s=>s.name===c.name || distance(s.center,c.center)<w*(forced ? .06 : .115)))continue;
      const near=selected.some(s=>distance(s.center,c.center)<w*.18);
      const score=c.score*(near ? .76 : 1);
      if(score>top){winner=c;top=score}
    }
    if(!winner || (selected.length && top<selected[0].score*(forced ? .51 : .69)))break;
    selected.push(winner);
  }
  return selected;
}
