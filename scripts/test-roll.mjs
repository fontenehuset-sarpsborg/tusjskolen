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

test('restored scenes keep drawing new visible colour combinations beyond the previous deck', t => {
  let n=1234;
  t.mock.method(Math,'random',()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296));
  let s={...defaultScene,paletteHistory:['Havbris','Lavendel']};
  const rows = new Set(), quilts = new Set(), recent=[];
  for (let i=0;i<180;i++) {
    const next=rollScene(JSON.parse(JSON.stringify(s)),names);
    const c=next.colorOverrides;
    const key=[c.blanket,c.bed,c.pillow,c.curtain,c.wall].join(',');
    assert.ok(!recent.slice(-32).includes(key));
    assert.notEqual(c.blanket,s.colorOverrides?.blanket);
    assert.equal(next.paletteHistory.length,Math.min(i+1,48));
    assert.equal(next.paletteHistory.at(-1),[c.blanket,c.bed,c.pillow,c.curtain,c.wall,next.meshOverrides['Sløyfe'].color].join('/'));
    rows.add(key);
    quilts.add(c.blanket);
    recent.push(key);
    s=next;
  }
  assert.ok(rows.size>170,rows.size+' colour combinations');
  assert.ok(quilts.size>20,quilts.size+' distinct duvet colours');
});

test('a locked duvet influences unlocked neighbours without losing its custom colour', t => {
  function draw(hex) {
    const s=editMesh(defaultScene,'Dyne • Fluffy',{color:hex,locked:true});
    const result=rollScene(s,names);
    assert.equal(result.meshOverrides['Dyne • Fluffy'].color,hex);
    assert.equal(result.paletteHistory.at(-1).split('/')[0],hex);
    const c=result.colorOverrides;
    return [c.bed,c.pillow,c.curtain,result.meshOverrides['Sløyfe'].color];
  }
  t.mock.method(Math,'random',()=>.5);
  assert.notDeepEqual(draw('#db3863'),draw('#37b2e8'));
});

test('similar fabric choices cannot empty the slipper colour pool', async () => {
  const {roomStyle}=await import('../src/state/roomStyle.ts');
  const room=roomStyle({quilt:'RV08',pillow:'RV08',drape:'RV08',ribbon:'RV08',
    frame:'V010',wall:'E22',wood:'YR313',leaf:'G113'});
  assert.ok(chips.has(room.slippers.color));
  assert.notEqual(room.slippers.color,room.rug.color);
});

test('throwing one fabric or bed mesh uses its own previous edit', t => {
  let n=220;
  t.mock.method(Math,'random',()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296));
  for (const name of ['Dyne • Fluffy','Hodegavl','Hodepute','Hode','Sløyfe']) {
    let s=rollScene(defaultScene,names);
    for(let i=0;i<25;i++) {
      const prev=s.meshOverrides[name]?.color ?? s.colorOverrides[classifyBlenderObject(name)];
      s=rollMesh(s,name,names);
      assert.notEqual(s.meshOverrides[name].color,prev,name);
    }
  }
});

test('a locked sibling does not pin the unlocked member of the same category', t => {
  let n=335;
  t.mock.method(Math,'random',()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296));
  for (const [first,second] of [['Hodegavl','Fotgavl'],['Sløyfe','Sløyfe.001'],['Bakvegg','Vindusvegg']]) {
    let s=editMesh(defaultScene,first,{locked:true,color:'#377ea4'});
    const results=new Set();
    for(let i=0;i<25;i++) {
      s=rollMesh(s,second,names);
      results.add(s.meshOverrides[second].color);
      assert.equal(s.meshOverrides[first].color,'#377ea4');
    }
    assert.ok(results.size>=3,second);
  }
});

test('a locked white quilt stays distinct from fur on scene, category and mesh throws', () => {
  const locked=editMesh(defaultScene,'Dyne • Fluffy',{color:'#f5f5f3',locked:true});
  const warmGreys=['#d5ccc3','#bdb5b3'];
  const scene=rollScene(locked,names);
  assert.ok(warmGreys.includes(scene.colorOverrides.rabbit));
  const group=rollGroup(scene,'rabbit',names);
  assert.ok(warmGreys.includes(group.colorOverrides.rabbit));
  assert.notEqual(group.colorOverrides.rabbit,scene.colorOverrides.rabbit);
  const mesh=rollMesh(group,'Hode',names);
  assert.ok(warmGreys.includes(mesh.meshOverrides.Hode.color));
  assert.notEqual(mesh.meshOverrides.Hode.color,group.colorOverrides.rabbit);
});
