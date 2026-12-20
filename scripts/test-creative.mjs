import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultScene } from '../src/scene/defaults.ts';
import { creativeModes, defaultPlan, loadPlan, selectMode } from '../src/state/dice.ts';
import { rollScene, editMesh } from '../src/state/edit.ts';
import { candidateCount, creativeScore } from '../src/state/creative.ts';
import { challengeStops } from '../src/engine/markers/challenge.ts';
import { greyscale, tone } from '../src/state/harmony.ts';
import { sceneFile, readSceneFile } from '../src/state/sceneFile.ts';
import { publishedModel } from './published-model.mjs';

const {bytes}=publishedModel('published-models');
const {nodes}=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
const meshes=nodes.filter(n=>n.mesh!=null).map(n=>n.name);
function seeded(t) {
  let seed=631772;
  const previous=Math.random;
  t.after(()=>{Math.random=previous});
  Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
}

test('creative presets retain opt-ins, reject invalid preferences and keep old plans',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  try {
    let plan;
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify(plan)}});
    for(const mode of [undefined,...creativeModes]){
      plan=selectMode({...defaultPlan,material:true,shot:'To lys'},mode);
      assert.equal(plan.material,true);
      assert.equal(plan.shot,undefined);
      assert.deepEqual(loadPlan(),plan);
    }
    plan={...defaultPlan,mode:'stale'};
    assert.deepEqual(loadPlan(),defaultPlan);
    plan={...defaultPlan,mode:'Utfordring',practice:'free'};
    assert.deepEqual(loadPlan(),selectMode(defaultPlan,'Utfordring'));
    plan={...defaultPlan,practice:'two'};
    assert.deepEqual(loadPlan(),plan);
    assert.equal(selectMode(plan,'Utfordring').practice,'two');
  } finally {
    if(original)Object.defineProperty(globalThis,'localStorage',original);
    else delete globalThis.localStorage;
  }
});

test('each direction produces multiple matching lighting designs and one history entry per cast',t=>{
  seeded(t);
  assert.equal(candidateCount,8);
  const allowed={
    Vakkert:['Mykt lys','To lys','Tre lys'],
    Kult:['Slagskygge','To lys','Tre lys'],
    Utfordring:['Hovedlys','Slagskygge'],
    Stemning:['Hovedlys','To lys'],
  };
  for(const mode of creativeModes){
    const plan=selectMode(defaultPlan,mode);
    const shots=new Set(),palettes=new Set(),studies=new Set(),counts=new Set();
    let s=structuredClone(defaultScene),pools=0;
    for(let i=0;i<24;i++){
      const before=structuredClone(s);
      const next=rollScene(s,meshes,plan);
      assert.deepEqual(s,before);
      assert.equal(next.paletteHistory.length,i+1);
      assert.deepEqual(next.paletteHistory.slice(0,-1),s.paletteHistory??[]);
      assert.ok(allowed[mode].includes(next.shot));
      for(const key of ['line','shadows','light','artistic','markerLimit','white','materialOverrides'])
        assert.deepEqual(next[key],s[key]);
      assert.deepEqual(next.objects.map(o=>o.difficulty),s.objects.map(o=>o.difficulty));
      assert.equal(readSceneFile(sceneFile(next)).shot,next.shot);
      shots.add(next.shot);
      palettes.add(next.paletteHistory.at(-1));
      if(next.door || next.mood==='Natt')pools++;
      if(mode==='Utfordring'){
        const pens=next.challenge;
        counts.add(pens.length);
        studies.add(pens.join('/'));
        assert.ok(!pens.some(p=>s.challenge?.includes(p)));
        const ramp=challengeStops(next).map(({hex})=>greyscale(tone(hex)));
        assert.equal(ramp.length,2+2*pens.length);
        for(let j=1;j<ramp.length;j++)assert.ok(ramp[j-1]-ramp[j]>=.05);
        assert.deepEqual(next.recentStudies,[...(s.recentStudies??[]).slice(-3),pens]);
      } else assert.ok(!next.challenge?.length);
      s=next;
    }
    assert.ok(shots.size>=2 && palettes.size>=20,mode);
    if(mode==='Utfordring'){
      assert.deepEqual(counts,new Set([1,2]));
      assert.ok(studies.size>=10);
      assert.ok(pools>12,'do not let hard daylight dominate ink exercises');
    }
    if(mode==='Stemning')assert.ok(pools>=6);
  }
});

test('score rewards separation in the actual mesh colours after locks',()=>{
  const scene={...defaultScene,colorOverrides:{rabbit:'#fdf9ef',blanket:'#957baf',decor:'#b25367'}};
  const flat=editMesh(editMesh(scene,'Sløyfe',{color:'#fdf9ef',locked:true}),'Dyne • Fluffy',{color:'#fdf9ef',locked:true});
  for(const mode of creativeModes){
    assert.ok(creativeScore(scene,defaultScene,meshes,mode)>creativeScore(flat,defaultScene,meshes,mode));
    const prev={...defaultScene,paletteTitle:'Blå + oker'};
    const reversed={...scene,paletteTitle:'Oker + blå'};
    assert.ok(creativeScore(scene,prev,meshes,mode)>creativeScore(reversed,prev,meshes,mode));
  }
});

test('creative casts respect shot, pen count, held meshes and fields, even without shadows',t=>{
  seeded(t);
  const held={color:'#ac1402',locked:true};
  let s=editMesh({...defaultScene,shadows:'Av'},'Sløyfe',held);
  const study=selectMode(defaultPlan,'Utfordring');
  for(const practice of ['one','two']){
    s=rollScene(s,meshes,{...study,practice,shot:'Hovedlys'});
    assert.equal(s.challenge.length,practice==='one'?1:2);
    assert.equal(s.shot,'Hovedlys');
    assert.deepEqual(s.meshOverrides['Sløyfe'],held);
  }
  const noPaper={...s,illustration:false};
  assert.equal(rollScene(noPaper,meshes,study),noPaper);
  for(const mode of creativeModes){
    const plan=selectMode(defaultPlan,mode);
    const next=rollScene(s,meshes,{...plan,lighting:false});
    assert.deepEqual(next.lights,s.lights);
    assert.deepEqual(next.meshOverrides['Sløyfe'],held);
    if(mode!=='Utfordring'){
      assert.deepEqual(next.challenge,[]);
      const lights=rollScene(s,meshes,{...plan,color:false});
      for(const key of ['challenge','objects','paletteHistory','meshOverrides','colorOverrides'])
        assert.deepEqual(lights[key],s[key]);
      assert.notEqual(lights.shot,'Slagskygge');
    }
  }
});
