import type { Point } from './types';

/** Distance on the unzoomed sheet. Neither a neighbouring 3D surface nor
 * a line within the same surface (e.g. a fabric seam) can be crossed. */
export function clearance(width:number, height:number, ids:Uint32Array, ink:Uint8Array, allowed:boolean[]) {
  const d=new Float32Array(ids.length);
  const left=Math.ceil(.067*width),right=Math.floor(.925*width);
  const top=Math.ceil(.051*height),bottom=Math.floor(.954*height);
  // Chamfer distance. Outside the frame and unpaintable materials start at zero.
  for(let y=top;y<bottom;y++)for(let i=y*width+left;i<y*width+right;i++){
    const id=ids[i];
    if(!allowed[id] || ink[i]>35 || ids[i-1]!==id || ids[i+1]!==id ||
       ids[i-width]!==id || ids[i+width]!==id) continue;
    d[i]=Math.min(d[i-1]+1,d[i-width]+1,d[i-width-1]+1.414,d[i-width+1]+1.414);
  }
  for(let i=(bottom-1)*width+right-1;i>=top*width+left;i--){
    if(d[i]>1)d[i]=Math.min(d[i],d[i+1]+1,d[i+width]+1,d[i+width-1]+1.414,d[i+width+1]+1.414);
  }
  return d;
}

/** Walk the directed boundary of the inset. Integer grid vertices are
 * unique except at diagonal contacts, where we end the current walk. */
export function paths(d:Float32Array,w:number,inset:number):Point[][] {
  const edges=new Map<number,number>();
  for(let i=0;i<d.length;i++){
    if(d[i]<inset) continue;
    if(d[i-w]<inset)edges.set(i,i+1);
    if(d[i+1]<inset)edges.set(i+1,i+w+1);
    if(d[i+w]<inset)edges.set(i+w+1,i+w);
    if(d[i-1]<inset)edges.set(i+w,i);
  }
  const result:Point[][]=[];
  for(const start of edges.keys()){
    const vertices:number[]=[];
    let at=start;
    while(edges.has(at)){
      vertices.push(at);
      const next=edges.get(at)!;
      edges.delete(at);
      at=next;
    }
    if(vertices.length<17)continue;
    const loop=at===start;
    const curve:Point[]=[];
    for(let j=loop?0:4;j<vertices.length-(loop?0:4);j++){
      let x=0,y=0;
      for(let k=-4;k<=4;k++){
        const pt=vertices[(j+k+vertices.length)%vertices.length];
        const weight=5-Math.abs(k);
        x+=weight*(pt%w); y+=weight*Math.floor(pt/w);
      }
      curve.push({x:x/25,y:y/25});
    }
    if(loop)curve.push(...curve.slice(0,Math.min(40,curve.length-1)));
    result.push(curve);
  }
  return result;
}
