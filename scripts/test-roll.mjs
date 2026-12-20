import test from 'node:test';
import assert from 'node:assert/strict';
import { moodSettings } from '../src/engine/lighting/presets.ts';
import { anchors, colorsOnly, defaultPlan, everything, loadPlan, toggleAnchor } from '../src/state/dice.ts';
import { shotKinds } from '../src/engine/lighting/shots.ts';
import { defaultScene } from '../src/scene/defaults.ts';
import { editGroup, editMesh, rollScene, rollGroup, rollMesh, visibleColor } from '../src/state/edit.ts';
import { describe, separation, tone } from '../src/state/harmony.ts';
import { fixedDetailColor } from '../src/state/roomStyle.ts';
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

test('the picker and marker guide share names and perceptual lightness', () => {
  assert.deepEqual(describe('#6D91A4'), {hex:'#6D91A4', name:'Gråblå', temperature:'Kjølig', lightness:64});
  assert.deepEqual(describe('#2197C9'), {hex:'#2197C9', name:'Blå', temperature:'Kjølig', lightness:64});
  assert.equal(describe('#ff8100').name, 'Oransje');
  assert.equal(describe('#000000').lightness, 0);
  assert.equal(describe('#ffffff').lightness, 100);
  const purples = ['#7a748e', '#ad7ca6'].map(describe);
  assert.deepEqual(purples.map(p => [p.name,p.lightness]), [['Lilla',57],['Lilla',65]]);
  for (const hex of chips) {
    const {name,lightness} = describe(hex);
    assert.ok(name && Number.isInteger(lightness) && lightness >= 0 && lightness <= 100);
  }
});

test('a full shuffle keeps the portrait clear, preserves details and uses the 72 set', () => {
  let s = defaultScene;
  const blankets = new Set();
  for (let i=0;i<12;i++) {
    s = rollScene(s,names,everything);
    const materials = s.materialOverrides;
    const colors = s.colorOverrides;
    assert.ok(['Bomull','Lin','Quilt'].includes(materials.blanket));
    assert.equal(materials.rabbit,'Pels');
    assert.ok(shotKinds.includes(s.shot));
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
    s=rollMesh(s,'Hode',[],'material');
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
    s=rollScene(s,names,{...everything,lighting:false});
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
  const s=rollGroup(defaultScene,'rabbit',names,'material');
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

test('explicit colour-only throw changes only colours, retaining original material slots, techniques and custom light', () => {
  let before=editMesh(defaultScene,'Dyne • Fluffy',{material:'Silke',difficulty:'Avansert'});
  before={...before,lights:{...before.lights,extra:{...before.lights.extra,enabled:true}}};
  const next=rollScene(before,names,colorsOnly);
  assert.equal(next.mood,'Dagslys');
  assert.equal(next.lights,before.lights);
  assert.ok(next.colorOverrides.blanket);
  assert.equal(next.materialOverrides,before.materialOverrides);
  for (const [name,mesh] of Object.entries(next.meshOverrides)) {
    assert.equal(mesh.material,before.meshOverrides[name]?.material);
    assert.equal(mesh.difficulty,before.meshOverrides[name]?.difficulty);
  }
  assert.deepEqual(next.objects.map(o=>o.difficulty),before.objects.map(o=>o.difficulty));
});

test('all 16 option combinations leave excluded fields and protected parts alone', () => {
  const bow=names.filter(n=>anchors[1].match.test(n));
  assert.equal(bow.length,3);
  assert.ok(!bow.some(n=>n.includes('veske')));
  const old=toggleAnchor(rollScene(defaultScene,names,everything),bow);
  for (let flags=0;flags<16;flags++) {
    const plan={color:!!(flags&1),material:!!(flags&2),difficulty:!!(flags&4),lighting:!!(flags&8)};
    const next=rollScene(old,names,plan);
    if (!flags) assert.equal(next,old);
    if (!plan.color) {
      assert.deepEqual(next.colorOverrides,old.colorOverrides);
      assert.equal(next.paletteHistory,old.paletteHistory);
      assert.equal(next.paletteTitle,old.paletteTitle);
    }
    if (!plan.material) assert.deepEqual(next.materialOverrides,old.materialOverrides);
    if (plan.lighting) assert.notEqual(next.mood,old.mood);
    else assert.equal(next.lights,old.lights);
    assert.equal(next.markerLimit,old.markerLimit);
    for (const k of ['color','material','difficulty']) {
      if (!plan[k]) assert.deepEqual(next.objects.map(o=>o[k]),old.objects.map(o=>o[k]));
      for (const name of bow) {
        const effective=s=>s.meshOverrides[name]?.[k] ?? s.objects.find(o=>o.id==='decor')[k];
        assert.equal(effective(next),effective(old));
      }
    }
  }
});

test('no empty undo or new palette with every colour or all meshes locked', () => {
  const s=rollScene(defaultScene,names);
  const fixed={...s,objects:s.objects.map(o=>({...o,locked:{...locks,color:true}}))};
  assert.equal(rollScene(fixed,names,colorsOnly),fixed);
  assert.equal(rollScene(fixed,names,everything).paletteHistory,s.paletteHistory);
  const held=toggleAnchor(s,names);
  assert.equal(rollScene(held,names,{...everything,lighting:false}),held);
  assert.equal(rollGroup(held,'blanket',names),held);
  const rabbit=rollGroup(s,'rabbit',names,'material');
  assert.equal(rollGroup(rabbit,'rabbit',names,'material'),rabbit);
});

test('individual and category material throws skip the current fabric when possible', t => {
  t.mock.method(Math,'random',()=>0);
  const name='Dyne • Fluffy';
  let s=editGroup(defaultScene,'blanket',{material:'Bomull'});
  for (let i=0;i<8;i++) {
    const before=s.meshOverrides[name]?.material ?? s.materialOverrides.blanket;
    s=i%2===0 ? rollMesh(s,name,names,'material') : rollGroup(s,'blanket',names,'material');
    const after=s.meshOverrides[name]?.material ?? s.materialOverrides.blanket;
    assert.ok(['Bomull','Lin','Quilt'].includes(after));
    assert.notEqual(after,before);
  }
  const fur=editMesh(s,'Hode',{material:'Pels'});
  assert.equal(rollMesh(fur,'Hode',names,'material'),fur);
});

test('individual dice follow the selected tab independently of whole-room settings', () => {
  const name='Dyne • Fluffy';
  const s=editMesh(defaultScene,name,{color:'#123456',material:'Silke',difficulty:'Avansert'});
  for (const key of ['color','material','difficulty']) {
    const next=rollMesh(s,name,names,key);
    for (const other of ['color','material','difficulty']) {
      if(key===other) assert.notEqual(next.meshOverrides[name][other],s.meshOverrides[name][other]);
      else assert.equal(next.meshOverrides[name][other],s.meshOverrides[name][other]);
    }
    assert.equal(next.lights,s.lights);
  }
  assert.equal(rollScene(s,names,{...colorsOnly,color:false}),s);
});

test('individual details vary near their locked anchors without recolouring neighbours', t => {
  let seed=1234;
  t.mock.method(Math,'random',()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296));
  const details=['Vase','Urne','Lampeskaft','Blomst','Blomst.001','Blomst.002','Veskeklaff',
    'Gulvteppe • blomst','Bilderamme','Bilderamme.001','Veskesløyfe','Veskesløyfe.001',
    'Sløyfebånd','Sløyfebånd.001','Sløyfeknute på veske'];
  const pinned=['Sløyfe','Hodepute','Gardin','Hodegavl'];
  const surfaces=[...pinned,...details];
  const base=toggleAnchor(rollScene(defaultScene,surfaces,everything),pinned);
  for (const name of details) {
    assert.equal(fixedDetailColor(name),false);
    const anchor=tone(base.meshOverrides[name].color);
    let current=base;
    const seen=new Set();
    for (let i=0;i<15;i++) {
      const next=rollMesh(current,name,surfaces);
      const color=next.meshOverrides[name].color;
      assert.notEqual(color,current.meshOverrides[name].color,name);
      assert.ok(chips.has(color),name);
      assert.ok(separation(tone(color),anchor)<.15,name);
      assert.deepEqual(next,editMesh(current,name,{color}),name);
      seen.add(color);
      current=next;
    }
    assert.ok(seen.size>=3,name);
    const locked=editMesh(current,name,{locked:true});
    assert.equal(rollMesh(locked,name,surfaces),locked);
  }
});

test('fixed details keep manual colours on an individual throw', () => {
  for (const name of ['Nese','Tøffeløye.002','Lukkede øyne','Skuff','Gulvteppe • blomst • søm',
      'Gardinbånd.003','Jord','Madrass','Blomst.003','Tøffelsåle.001']) {
    assert.equal(fixedDetailColor(name),true,name);
    const s=editMesh(defaultScene,name,{color:'#336699'});
    assert.equal(rollMesh(s,name,names),s,name);
    assert.notEqual(rollMesh(s,name,names,'difficulty'),s,name);
  }
});

test('the door follows the lighting setting, the drawing style never follows a roll', () => {
  const door={...defaultScene,...moodSettings('Dør på gløtt'),stil:'Blåtime'};
  assert.equal(door.door,48);
  assert.equal(door.lights.table.enabled,false);
  assert.equal(door.lights.wall.enabled,false);
  assert.ok(door.lights.ambient.kelvin>8000);
  const tuned={...door,door:71};
  const rolled=rollScene(tuned,names,colorsOnly);
  assert.equal(rolled.door,71);
  assert.equal(rolled.lights,door.lights);
  assert.equal(rolled.stil,'Blåtime');
  const changed=rollScene(rolled,names,{...colorsOnly,lighting:true});
  assert.notEqual(changed.mood,rolled.mood);
  assert.equal(changed.door,0);
  assert.equal(changed.stil,'Blåtime');
});

test('default casts vary light and offer occasional one- and two-pen studies without changing techniques', t => {
  let seed=7242;
  t.mock.method(Math,'random',()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296));
  let s=defaultScene;
  const kinds=new Set(), studies=[0,0,0], sets=new Set();
  let distinctValues=0;
  for(let i=0;i<130;i++) {
    const next=rollScene(s,names);
    assert.notEqual(next.shot,s.shot);
    assert.notDeepEqual(next.lights,s.lights);
    assert.equal(next.stil,s.stil);
    assert.equal(next.materialOverrides,s.materialOverrides);
    assert.deepEqual(next.objects.map(o=>o.difficulty),s.objects.map(o=>o.difficulty));
    assert.equal(next.markerLimit,s.markerLimit);
    assert.ok(next.colorOverrides.blanket);
    const c=next.colorOverrides;
    if(Math.abs(tone(c.blanket).L-tone(c.bed).L)>=.085) distinctValues++;
    kinds.add(next.shot);
    const study=next.challenge??[];
    assert.ok(study.length<=2);
    assert.equal(new Set(study).size,study.length);
    assert.ok(study.every(code=>honolulu.some(p=>p.code===code)));
    studies[study.length]++;
    if (study.length) {
      assert.ok(!s.challenge?.length);
      assert.ok(!s.recentStudies?.some(prev=>prev.join(' ')===study.join(' ')));
      assert.deepEqual(next.recentStudies.at(-1),study);
      assert.ok(next.recentStudies.length<=4);
      sets.add(study.join(' '));
    }
    s=next;
  }
  assert.deepEqual(kinds,new Set(shotKinds));
  assert.ok(studies[0]>80 && studies[1]>=3 && studies[2]>=6,studies.join(' '));
  assert.ok(sets.size>9);
  assert.ok(distinctValues>93,'bed and quilt need contrast beyond hue');
});

test('fixed shot and pen count stay independent of locked fabric, colour-only and light-only throws', () => {
  const name='Dyne • Fluffy', locked={color:'#485982',locked:true};
  let s=editMesh(defaultScene,name,locked);
  for(const shot of shotKinds) {
    for(const practice of ['one','two','free']) {
      s=rollScene(s,names,{...defaultPlan,shot,practice});
      assert.equal(s.shot,shot);
      assert.deepEqual(s.meshOverrides[name],locked);
      assert.equal(s.challenge?.length??0,practice==='one'?1:practice==='two'?2:0);
      const colors=rollScene(s,names,colorsOnly);
      assert.equal(colors.lights,s.lights);
      assert.equal(colors.challenge,s.challenge);
      const lit=rollScene(s,names,{...defaultPlan,color:false});
      assert.equal(lit.colorOverrides,s.colorOverrides);
      assert.equal(lit.challenge,s.challenge);
      assert.notEqual(lit.shot,shot);
    }
  }
  const raw=rollScene({...s,illustration:false},names,{...defaultPlan,practice:'one'});
  assert.ok(!raw.challenge?.length);
  const off=rollScene({...s,shadows:'Av',shot:'Hovedlys'},names,{...defaultPlan,practice:'one'});
  assert.ok(shotKinds.includes(off.shot) && off.shot!=='Slagskygge');
  assert.equal(off.shadows,'Av');
});

test('existing dice preferences take precedence and corrupt storage falls back to the new standard', () => {
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  try {
    let raw=null;
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>raw}});
    assert.deepEqual(loadPlan(),defaultPlan);
    raw=JSON.stringify(colorsOnly);
    assert.deepEqual(loadPlan(),colorsOnly);
    const plan={...defaultPlan,shot:'Tre lys',practice:'two'};
    raw=JSON.stringify(plan);
    assert.deepEqual(loadPlan(),plan);
    raw=JSON.stringify({...colorsOnly,shot:'?',practice:'unknown'});
    assert.deepEqual(loadPlan(),colorsOnly);
    raw='{';
    assert.deepEqual(loadPlan(),defaultPlan);
  } finally {
    if(original)Object.defineProperty(globalThis,'localStorage',original);
    else delete globalThis.localStorage;
  }
});
