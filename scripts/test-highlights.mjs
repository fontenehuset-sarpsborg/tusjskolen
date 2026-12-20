import {finishingLayer} from '../src/engine/highlights/layer.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chooseHighlights} from '../src/engine/highlights/choose.ts';
import {defaultScene} from '../src/scene/defaults.ts';

const scene={...defaultScene,illustration:true,stil:'Tusj',white:'Auto',door:45};
function example(material='Keramikk', side=1){
  const width=300,height=240,ids=new Uint32Array(width*height);
  const rgba=new Uint8Array(ids.length*4),illumination=new Uint8Array(ids.length);
  const outline=new Uint8Array(ids.length);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x,radius=Math.hypot(x-150,y-120);
    if(radius>92)continue;
    ids[i]=1;
    // Deliberately offset the original ink from the edge of the 3D mesh.
    // Both halves have the same pigment but one half is in shadow.
    if(radius>78 && radius<83)outline[i]=255;
    rgba.set([114,124,200,255],4*i);
    if((x-150)*side>25)illumination[i]=200;
  }
  const surfaces=[{id:1,name:'Nytt objekt',material,category:'plant'}];
  return {frame:{width,height,ids,rgba,illumination,surfaces},outline};
}
test('the lit side moves with the light, deterministic strokes stay on ink-free pixels of the correct mesh',()=>{
  for(const side of [-1,1]){
    const {frame,outline}=example('Keramikk',side);
    const before=frame.rgba.slice();
    const marks=chooseHighlights(frame,scene,outline);
    assert.equal(marks.length,1);
    assert.deepEqual(chooseHighlights(frame,scene,outline),marks);
    assert.deepEqual(frame.rgba,before);
    for(const p of marks[0].path){
      assert.ok((p.x-150)*side>25);
      const index=Math.floor(p.y)*frame.width+Math.floor(p.x);
      assert.equal(frame.ids[index],marks[0].id);
      assert.equal(outline[index],0);
    }
    assert.ok(marks[0].mm>=1 && marks[0].mm<15);
    const wide=chooseHighlights(frame,{...scene,whiteWidth:.7},outline);
    assert.ok(wide[0].width>marks[0].width);
    outline.fill(255);
    assert.equal(chooseHighlights(frame,scene,outline).length,0);
  }
});
test('explicit mesh finishes override category edits and original materials',()=>{
  const {frame,outline}=example('Bomull');
  const count=patch=>chooseHighlights(frame,{...scene,...patch},outline).length;
  assert.equal(count({}),0);
  const materialOverrides={plant:'Messing'};
  assert.equal(count({materialOverrides}),1);
  assert.equal(count({materialOverrides,meshOverrides:{'Nytt objekt':{material:null}}}),0);
  for(const material of ['Silke','Klart glass','Krom','Lakkert tre']){
    assert.equal(count({meshOverrides:{'Nytt objekt':{material}}}),1);
  }
  frame.surfaces[0].name='Blomst.003';
  frame.surfaces[0].material='Messing';
  assert.equal(count({}),0);
});
test('neither forced white nor an RGB white field bypasses the paper, light and style rules',()=>{
  const {frame,outline}=example();
  for(const patch of [{white:'Av'},{challenge:['V010']},{challenge:['YR17','BV29']},
    {illustration:false},{stil:'3D'},{door:0,lights:Object.fromEntries(Object.keys(scene.lights).map(k=>[k,{enabled:false,power:0}]))}]){
    assert.equal(chooseHighlights(frame,{...scene,white:'På',...patch},outline).length,0);
  }
  frame.illumination.fill(0);
  assert.equal(chooseHighlights(frame,scene,outline).length,0);
  frame.illumination.fill(255);frame.rgba.fill(255);
  assert.equal(chooseHighlights(frame,scene,outline).length,0);
});

test('the atelier joins an already scheduled highlight pass without losing its preview', () => {
  const previous = globalThis.window;
  const timers = new Map();
  let id = 0, captures = 0;
  globalThis.window = {
    setTimeout(fn) { timers.set(++id,fn); return id; },
    clearTimeout(id) { timers.delete(id); },
  };
  try {
    const layer = finishingLayer({dataset:{}}, ()=>({width:++captures}), ()=>{});
    const image = {complete:true, naturalWidth:0};
    const received = [];
    layer.update(scene,image,undefined,true);
    layer.update(scene,image,frame=>received.push(frame.width),true);
    assert.equal(timers.size,1);
    for (const run of timers.values()) run();
    timers.clear();
    assert.deepEqual(received,[1]);
    layer.update({...scene,markerLimit:3},image,frame=>received.push(frame.width),true);
    assert.deepEqual(received,[1,1]);
    assert.equal(captures,1);
    layer.update({...scene,door:80},image,()=>assert.fail('stale request'),true);
    layer.update({...scene,door:30},image,frame=>received.push(frame.width));
    assert.deepEqual(received,[1,1,2]);
    assert.equal(timers.size,0);
    layer.reset();
  } finally {
    if (previous===undefined) delete globalThis.window;
    else globalThis.window=previous;
  }
});
