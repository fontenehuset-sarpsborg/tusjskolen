import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultScene } from '../src/scene/defaults.ts';
import { editGroup, editMesh, rollScene, rollGroup, rollMesh, visibleColor } from '../src/state/edit.ts';
import { honolulu } from '../src/engine/markers/honolulu.ts';
import { classifyBlenderObject } from '../src/scene/blenderMapping.ts';
import { publishedModel } from './published-model.mjs';

const {bytes} = publishedModel('published-models');
const glb = JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
const names = glb.nodes.filter(n=>n.mesh!=null).map(n=>n.name);
const chips = new Set(honolulu.map(p=>p.hex.toLowerCase()));
const initial = structuredClone(defaultScene);
const metals = /Messing|Kobber|Krom|Gull|Sølv|Bronse|stål/;
const locks = {all:false,color:false,material:false,difficulty:false};

test('a full shuffle keeps the portrait clear, preserves details and uses the 72 set', () => {
  let s = defaultScene;
  const blankets = new Set();
  for (let i=0;i<12;i++) {
    s = rollScene(s,names);
    const materials = s.materialOverrides;
    const colors = s.colorOverrides;
    assert.ok(['Bomull','Lin','Quilt'].includes(materials.blanket));
    assert.equal(materials.rabbit,'Pels');
    assert.notEqual(s.mood,'Natt');
    assert.equal(s.markerLimit,defaultScene.markerLimit);
    assert.equal(s.meshOverrides['Lukkede øyne'].color,null);
    assert.equal(s.meshOverrides['Skuff'].color,null);
    assert.equal(s.meshOverrides['Jord'].material,'Jord');
    assert.equal(s.meshOverrides['Blomst.003'].material,'Matt maling');
    assert.notEqual(colors.rabbit,colors.pillow);
    assert.notEqual(colors.slippers,colors.rug);
    assert.notEqual(colors.floor,colors.table);
    assert.equal(s.meshOverrides['Gulvteppe • blomst'].material,'Ull');
    assert.equal(s.meshOverrides.Rammebakside.material,'Malt tre');
    assert.notEqual(colors.rabbit,s.meshOverrides['Sløyfe'].color);
    assert.equal(s.meshOverrides['Sløyfe'].color,s.meshOverrides['Veskesløyfe'].color);
    for (const value of [...Object.values(colors),...Object.values(s.meshOverrides).map(m=>m.color)])
      if(value) assert.ok(chips.has(value.toLowerCase()),value);
    for(const value of [...Object.values(materials),...Object.values(s.meshOverrides).map(m=>m.material)])
      assert.doesNotMatch(value ?? '',metals);
    blankets.add(colors.blanket);
  }
  assert.equal(blankets.size,12);
  assert.deepEqual(defaultScene,initial);
});

test('an individual throw respects the object, even without a previous scene throw', () => {
  let s=defaultScene;
  for(let i=0;i<40;i++){
    s=rollMesh(s,'Hode');
    assert.equal(s.meshOverrides.Hode.material,'Pels');
    assert.ok(['#efe4c6','#f5f5f3','#e3e8ec','#d5ccc3'].includes(s.meshOverrides.Hode.color));
    assert.deepEqual(Object.keys(s.meshOverrides),['Hode']);
    assert.equal(s.mood,initial.mood);
  }
});

test('locked details, properties, manual choices, light and budget survive throws', () => {
  let s={...defaultScene,keepLighting:true,markerLimit:7};
  s=editGroup(s,'blanket',{material:'Messing',locked:{...locks,material:true}});
  s=editMesh(s,'Sløyfe',{color:'#5486b1',material:'Silke',locked:true});
  s=editGroup(s,'plant',{color:'#bb8842',locked:{...locks,color:true}});
  s=editGroup(s,'table',{locked:{...locks,all:true}});
  for(let i=0;i<30;i++){
    s=rollScene(s,names);
    assert.equal(s.meshOverrides.Sløyfe.color,'#5486b1');
    assert.equal(s.meshOverrides.Sløyfe.material,'Silke');
    assert.equal(s.materialOverrides.blanket,'Messing');
    assert.equal(s.colorOverrides.plant,'#bb8842');
    assert.equal(s.colorOverrides.table,undefined);
    assert.equal(s.markerLimit,7);
    assert.deepEqual(s.lights,initial.lights);
    for(const [name,p] of Object.entries(s.meshOverrides)){
      if (classifyBlenderObject(name)==='plant') assert.equal(p.color,undefined);
    }
  }
});

test('category casts keep individual embroidery and all three locks prevent empty undo entries', () => {
  const s=rollGroup(defaultScene,'rabbit',names);
  assert.deepEqual(Object.keys(s.materialOverrides),['rabbit']);
  assert.equal(s.materialOverrides.rabbit,'Pels');
  assert.equal(s.meshOverrides['Lukkede øyne'].material,null);
  assert.deepEqual(s.lights,initial.lights);
  const locked=editGroup(s,'rabbit',{locked:{...locks,color:true,material:true,difficulty:true}});
  assert.equal(rollGroup(locked,'rabbit',names),locked);
  assert.equal(rollMesh(locked,'Hode'),locked);
});

test('swatches reflect the visible mesh, including locked original and manual colours', () => {
  const mesh={name:'Dyne • Fluffy',category:'blanket',originalColor:'#77bbbd'};
  const untouched=rollScene(editMesh(defaultScene,mesh.name,{locked:true}),names);
  assert.equal(visibleColor(untouched,mesh),mesh.originalColor);
  const changed=editMesh(untouched,mesh.name,{color:'#6d91a4'});
  assert.equal(visibleColor(rollScene(changed,names),mesh),'#6d91a4');
  const manual=editGroup(changed,'blanket',{color:'#ffcc88'});
  assert.equal(visibleColor(manual,mesh),'#ffcc88');
});

test('restoring a saved series avoids repeating a palette across the cycle boundary', () => {
  let s=defaultScene;
  for (let i=0;i<36;i++) {
    const next=rollScene(JSON.parse(JSON.stringify(s)),names);
    assert.notEqual(next.paletteHistory.at(-1),s.paletteHistory?.at(-1));
    assert.equal(next.paletteHistory.length,i%12+1);
    assert.equal(new Set(next.paletteHistory).size,next.paletteHistory.length);
    s=next;
  }
});
