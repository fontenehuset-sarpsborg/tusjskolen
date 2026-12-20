import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultScene} from '../src/scene/defaults.ts';
import {loadScene,saveScene} from '../src/state/storage.ts';
import {activeLine,adjustLine,readSceneFile,restoreScene,sceneFile} from '../src/state/sceneFile.ts';
import {rollScene, editMesh} from '../src/state/edit.ts';
import {everything} from '../src/state/dice.ts';
import {revealStep} from '../src/scene/pan.ts';

test('failed storage signals the UI and retry keeps pending edits and other-tab changes',()=>{
  const base=defaultScene;
  let raw=JSON.stringify(base),full=true;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>raw,setItem:(_,v)=>{if(full)throw Error('quota');raw=v;}
  }});
  const edited=editMesh(base,'Vase',{color:'#719999'});
  assert.throws(()=>saveScene(edited,base),/quota/);
  assert.deepEqual(JSON.parse(raw),base);
  full=false;
  raw=JSON.stringify({...base,light:25});
  const saved=saveScene({...edited,markerLimit:8},base);
  assert.equal(saved.light,25);
  assert.equal(saved.markerLimit,8);
  assert.equal(JSON.parse(raw).meshOverrides.Vase.color,'#719999');
});

test('JSON restores a full scene and exposes only the active line adjustment',()=>{
  const original=rollScene(defaultScene,['Dyne • Fluffy','Vase','Hode','Sløyfe'],everything);
  const adjusted=adjustLine(original,'local-abc',{...defaultScene.line,x:5});
  assert.equal(activeLine(adjusted,'V10').x,0);
  assert.equal('privateNote' in readSceneFile(JSON.stringify({...original,privateNote:'omit'})),false);
  assert.equal(activeLine(adjusted,'local-abc').x,5);
  assert.equal(activeLine(adjusted,'V11').x,0);
  const file=sceneFile(adjusted,'local-abc');
  assert.ok(!file.includes('local-abc'));
  const next=restoreScene(defaultScene,readSceneFile(file),'local-def');
  assert.equal(activeLine(next,'V10').x,0);
  assert.equal(activeLine(next,'local-def').x,5);
  assert.deepEqual(JSON.parse(sceneFile(next,'local-def')), JSON.parse(file));
});

test('invalid files and partial settings cannot silently reset the current scene',()=>{
  for (const raw of ['{','{}','null','{"objects":[]}',...[
    {objects:defaultScene.objects.slice(1)},
    {objects:defaultScene.objects.map((item,i)=>i===3 ? defaultScene.objects[0]:item)},
    {ink:{passes:12}}, {selected:'missing'}, {line:{x:1}}, {objects:[{}]}, {meshOverrides:{Vase:null}},
    {meshOverrides:{Vase:{color:'red'}}}, {lights:{}}, {markerLimit:-5}, {extraX:'x'},
    {paletteHistory:[{}]}, {mood:'constructor'}
  ].map(patch=>JSON.stringify({...defaultScene,...patch}))]) assert.throws(()=>readSceneFile(raw));
});

test('guide brings a real part of a split step into view only when hidden',()=>{
  const ids=new Uint32Array(100),zones=new Uint8Array(100);
  ids[11]=ids[88]=7;ids[55]=7;zones[55]=1;
  const plan={ids,width:10,height:10};
  const origin={x:0,y:0};
  assert.equal(revealStep(plan,zones,7,1,origin,3),origin);
  assert.equal(revealStep(plan,zones,7,0,origin,1),origin);
  const pan=revealStep(plan,zones,7,0,origin,3);
  assert.ok(Math.abs(pan.x)>.8 && Math.abs(pan.y)>.8 && pan.x*pan.y>0);
  assert.equal(revealStep(plan,zones,7,0,pan,3),pan);
});

test('style and door survive JSON without invalidating pre-style backups', () => {
  assert.equal(defaultScene.stil,'Tusj');
  assert.equal(defaultScene.door,0);
  const edited={...defaultScene,mood:'Dør på gløtt',stil:'Blåtime',door:68};
  assert.deepEqual(readSceneFile(sceneFile(edited)),edited);
  const old=readSceneFile(sceneFile({...defaultScene,stil:undefined,door:undefined}));
  assert.equal(old.stil,'3D');
  assert.equal(old.door,0);
  for (const bad of [{stil:'Ukjent'},{door:'10'},{door:null},{door:101},{door:-1}])
    assert.throws(()=>readSceneFile(sceneFile({...edited,...bad})));
});

test('automatic startup offers Tusj while preserving a returning user’s colors', t => {
  const stored={...defaultScene,stil:undefined,door:undefined,colorOverrides:{blanket:'#719999'}};
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify(stored)}});
  t.after(()=>{
    if (previous) Object.defineProperty(globalThis,'localStorage',previous);
    else delete globalThis.localStorage;
  });
  const opened=loadScene();
  assert.equal(opened.stil,'Tusj');
  assert.equal(opened.door,0);
  assert.deepEqual(opened.colorOverrides,stored.colorOverrides);
  stored.stil='Blåtime';
  stored.door=53;
  assert.equal(loadScene().stil,'Blåtime');
  assert.equal(loadScene().door,53);
});
