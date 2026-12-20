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

test('a broken saved marker limit falls back locally without losing edits, but fails file import', t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  let raw;
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>raw}});
  t.after(()=>{
    if (previous) Object.defineProperty(globalThis,'localStorage',previous);
    else delete globalThis.localStorage;
  });
  for (const limit of [undefined,null,'7',2,3.5,73,3,20,72]) {
    raw = sceneFile({...defaultScene,markerLimit:limit,door:42});
    const loaded = loadScene();
    assert.equal(loaded.door,42);
    if ([3,20,72].includes(limit)) {
      assert.equal(loaded.markerLimit,limit);
      assert.equal(readSceneFile(raw).markerLimit,limit);
    } else {
      assert.equal(loaded.markerLimit,defaultScene.markerLimit);
      assert.throws(()=>readSceneFile(raw));
    }
  }
});

test('study stacks and colour gels round-trip, reject unknown pens and leave older scenes valid',()=>{
  const colors={...defaultScene.lights, window:{...defaultScene.lights.window,tint:'#42baff'}};
  const room={...defaultScene,shot:'To lys',white:'Auto',whiteWidth:.7,challenge:['YR17','BV29'],recentStudies:[['G114'],['YR17','BV29']],lights:colors};
  assert.deepEqual(readSceneFile(sceneFile(room)),room);
  const saved=sceneFile(defaultScene);
  assert.equal(readSceneFile(saved).challenge,undefined);
  for (const invalid of [{challenge:['YR17','YR17']},{challenge:['0']},{challenge:['123']},
    {challenge:['YR17','R28','BV29']},{challenge:'B115'},{recentStudies:['B115']},{recentStudies:[[]]},{white:'Ja'},{whiteWidth:'0.4'},{whiteWidth:.5},{shot:'Studio'},
    {lights:{...colors,window:{...colors.window,tint:'not a color'}}}])
    assert.throws(()=>readSceneFile(sceneFile({...room,...invalid})));
});

test('digital exercise values remain separable in greyscale, white is always paper in a study',async t=>{
  const {pickChallenge,challengeStops,usesWhite}=await import('../src/engine/markers/challenge.ts');
  const {lab}=await import('../src/engine/markers/oklab.ts');
  let seed=554;
  t.mock.method(Math,'random',()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const variants=new Set();
  for (let i=0;i<800;i++) {
    const count=i%2+1;
    const scene={...defaultScene,challenge:pickChallenge(count,defaultScene),white:'På'};
    assert.equal(usesWhite(scene),false);
    assert.equal(new Set(scene.challenge).size,count);
    const stops=challengeStops(scene);
    assert.equal(stops[0].codes.length,0);
    assert.equal(stops.length,count===1?4:6);
    const values=stops.map(({hex})=>{
      const v=Number.parseInt(hex.slice(1),16);
      return lab(v>>16,v>>8&255,v&255).L;
    });
    assert.ok(values.every((v,j)=>j===0||values[j-1]-v>=.04));
    variants.add(scene.challenge.join('/'));
  }
  assert.ok(variants.size>45);
});

test('the vase lesson compares the same object under different light without editing the room',async()=>{
  const {vaseStudy}=await import('../src/engine/markers/vase.ts');
  const before=sceneFile(defaultScene), cool=vaseStudy(true), day=vaseStudy(false);
  assert.deepEqual(day.meshOverrides,cool.meshOverrides);
  assert.ok(cool.lights.extra.enabled && cool.lights.extra.tint);
  assert.equal(day.lights.extra.enabled,false);
  assert.equal(sceneFile(defaultScene),before);
  assert.deepEqual(readSceneFile(sceneFile(cool)),cool);
});

test('creative casts can resume with partial locks, lights and line data in local storage',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const saved={...defaultScene,line:null,lights:{table:{power:62}},
    objects:[{id:'blanket',locked:{color:true}},{id:'decor',locked:null}],
    colorOverrides:{blanket:'#afdffe'}};
  try {
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify(saved)}});
    const s=loadScene();
    assert.deepEqual(s.line,defaultScene.line);
    assert.equal(s.lights.table.power,62);
    assert.equal(s.lights.window.power,defaultScene.lights.window.power);
    const next=rollScene(s,['Dyne • Fluffy','Sløyfe'],{
      color:true,lighting:false,material:false,difficulty:false,mode:'Vakkert',practice:'free',
    });
    assert.equal(next.colorOverrides.blanket,'#afdffe');
    assert.equal(next.objects.find(o=>o.id==='decor').locked.color,false);
    assert.ok(next.paletteTitle);
  } finally {
    if(original)Object.defineProperty(globalThis,'localStorage',original);
    else delete globalThis.localStorage;
  }
});

test('scene exports remember the chosen ink method without embedding paper profiles',()=>{
  for(const markerMethod of ['layers','nearest']) {
    const scene={...defaultScene,markerMethod,markerLimit:3};
    assert.deepEqual(readSceneFile(sceneFile(scene)),scene);
  }
  assert.throws(()=>readSceneFile(sceneFile({...defaultScene,markerMethod:'unknown'})));
  assert.equal(readSceneFile(sceneFile(defaultScene)).markerMethod,undefined);
});
