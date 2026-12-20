import test from 'node:test';
import { challengeStops } from '../src/engine/markers/challenge.ts';
import assert from 'node:assert/strict';
import { defaultScene } from '../src/scene/defaults.ts';
import { honolulu } from '../src/engine/markers/honolulu.ts';
import { analyse, planFor } from '../src/engine/markers/markerEngine.ts';
import { renderInk, throughStep } from '../src/engine/markers/ink.ts';
import { exercisePage } from '../src/engine/markers/sheet.ts';
import { strokeDirection } from '../src/engine/markers/lesson.ts';

function chart(colors) {
  const width = colors.length * 16, height = 16;
  const ids = new Uint32Array(width * height).fill(1);
  const rgba = new Uint8Array(ids.length * 4);
  for (let i = 0; i < ids.length; i++) {
    const c = colors[Math.floor((i % width) / 16)];
    rgba.set([c, c, c, 255], 4 * i);
  }
  const surfaces = [{ id: 1, material: 'Bomull', name: 'Dyne', category: 'blanket' }];
  return { width, height, ids, rgba, surfaces };
}
const settings = { ...defaultScene, illustration: false };

test('72 unique new and legacy codes, full barrel labels and no blender as white', () => {
  assert.equal(honolulu.length, 72);
  for (const key of ['code','old']) {
    const codes = new Set(honolulu.map(p => p[key]));
    assert.equal(codes.size, 72);
    assert.equal(codes.has('0'), false);
  }
  assert.equal(honolulu.find(p => p.old === 'YR3').code, 'YR112');
  assert.equal(honolulu.find(p => p.old === 'YR5').code, 'YR515');
});

test('every lit pixel belongs to one zone, with paper separate and no invented shadow on flat areas', () => {
  for (const colors of [[255], [130], [254, 210, 145, 55]]) {
    const frame = chart(colors);
    const data = analyse(frame, settings);
    const plan = planFor(data, 18);
    const r = plan.recipes[0];
    assert.equal(r.count, frame.ids.length);
    assert.equal(r.steps[0].pen === null, colors[0] > 240);
    if (colors.length === 1) assert.equal(r.steps.length, 1);
    for (const [j, st] of r.steps.entries()) {
      assert.equal(plan.zones.filter(value => value === j).length, st.count);
      if (j) assert.notEqual(r.steps[j - 1].pen, st.pen);
    }
    if (colors[0] === 255) assert.equal(plan.pens.length, 0);
    assert.deepEqual(planFor(data, 18), plan);
  }
});

test('two slots on the same mesh stay isolated, including null reset after a locked randomization', () => {
  const f = chart([240, 50]);
  f.surfaces.push({ ...f.surfaces[0], id: 2, material: 'Kant' });
  for (let i = 0; i < f.ids.length; i++) if (i % f.width >= 16) f.ids[i] = 2;
  const plan = planFor(analyse(f, { ...settings, materialOverrides: { blanket:'Fløyel' },
    meshOverrides:{ Dyne:{ material:null, locked:true } } }), 72);
  assert.deepEqual(plan.recipes.map(r => r.finish), ['Bomull','Kant']);
  assert.equal(plan.recipes[0].steps[0].pen, null);
  assert.equal(plan.recipes[1].steps[0].pen.code, '120');
  assert.equal(plan.pens.length, 1);
});

test('difficulty limits bands before the scene palette is shared', () => {
  const frame = chart([218,175,122,45]);
  for (const [difficulty, cap] of [['Enkel',2],['Klassisk',3],['Avansert',4]]) {
    const data = analyse(frame, { ...settings, meshOverrides:{ Dyne:{difficulty} } });
    assert.equal(data.groups[0].samples.length, cap);
    const plan = planFor(data, 3);
    assert.ok(plan.recipes[0].steps.length <= Math.min(cap,3));
  }
});

test('outside of ink frame stays empty, bedroom sky is optional and does not mutate the raw capture', () => {
  const f = chart([10,110,210]);
  f.ids[26+f.width*8] = 0;
  assert.equal(planFor(analyse(f, defaultScene), 18).recipes.length, 1);
  const p = planFor(analyse({...f,windowSky:true},defaultScene),18);
  assert.equal(p.recipes.length, 2);
  assert.equal(p.ids[26+f.width*8], 2);
  assert.equal(p.ids[0], 0);
  assert.equal(f.ids[0], 1);
  assert.equal(f.ids[26+f.width*8], 0);
  assert.equal(f.surfaces.length, 1);
});

function litFabric(codes) {
  const frame = chart(codes.map(() => 0));
  const colors = codes.map(code => {
    const rgb = parseInt(honolulu.find(p => p.code === code).hex.slice(1), 16);
    return [rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255];
  });
  for (let i = 0; i < frame.ids.length; i++)
    frame.rgba.set(colors[Math.floor((i % frame.width) / 16)], 4*i);
  return frame;
}

test('the same capture at 3 and 20 pens changes the ink and lists exactly the pigments taught', () => {
  // One swatch per material slot so the budget must cover the entire drawing.
  const frame = litFabric(honolulu.map(p => p.code));
  frame.surfaces = honolulu.map((p,i) => ({...frame.surfaces[0], id:i+1, name:p.code}));
  for (let i=0; i<frame.ids.length; i++) frame.ids[i] = 1 + Math.floor((i % frame.width) / 16);
  frame.highlights = new Uint8Array(frame.ids.length);
  frame.highlights[8*frame.width + frame.width/2] = 255;
  const data = analyse(frame,{...defaultScene,white:'På'});
  const profile = {name:'Test',samples:{R514:'#6a3a52','120':'#251c23',WG27:'#988379',YGY11:'#e4d3bb'}};

  for (const mode of ['layers','nearest']) {
    const paint = (limit,paper) => {
      const plan = planFor(data,limit,paper,mode);
      const ink = renderInk(plan,defaultScene.ink);
      const lessons = [...ink.lessons.values()].flat();
      const codes = new Set(lessons.flatMap(l => l.codes));
      assert.deepEqual(codes,new Set(plan.pens.map(p => p.code)));
      assert.equal(codes.size,plan.pens.length);
      assert.ok(codes.size <= limit && !codes.has('0'));
      assert.ok(limit === 3 ? codes.size === 3 : codes.size > 3);
      assert.equal(lessons.some(l => new Set(l.codes).size < l.codes.length),mode==='layers');
      assert.ok(plan.white);
      for (const r of plan.recipes) r.steps.forEach((step,j) => {
        const order = ink.lessons.get(r.id)[j].codes;
        if (step.pen) assert.ok(order.includes(step.pen.code));
        else assert.deepEqual(order,[]);
      });
      return ink.rgba;
    };
    const few = paint(3), many = paint(20);
    assert.notDeepEqual(few,many);
    const measured = paint(3,profile);
    assert.notDeepEqual(measured,paint(20,profile));
    assert.notDeepEqual(measured,few);
    assert.deepEqual(paint(3),few);
  }
});

test('warm light and a cool shadow of similar brightness remain separate on one cloth', () => {
  for (const codes of [['Y26','B08'], ['YR17','B08'], ['Y26','B08','V416']]) {
    const frame = litFabric(codes);
    const data = analyse(frame, settings);
    for (const limit of [3, 6, 12, 18]) {
      const plan = planFor(data, limit);
      const at = i => plan.recipes[0].steps[plan.zones[8+16*i]].pen.code;
      assert.deepEqual(codes.map((_, i) => at(i)), codes);
      assert.ok(plan.pens.length <= limit);
    }
  }
});

test('warm and cool colours on separate material slots keep their unmodified brightness', () => {
  const frame = litFabric(['Y26','B08']);
  frame.surfaces.push({ ...frame.surfaces[0], id:2, material:'Kant' });
  for (let i=0; i<frame.ids.length; i++) if (i % frame.width >= 16) frame.ids[i] = 2;
  const data = analyse(frame, settings);
  assert.deepEqual([...new Set(data.tones)], [188,179]);
});

test('pinpoints of starlight stay bare paper in the sky and in the marker layers', () => {
  const frame = chart([45,45,45]);
  frame.ids.fill(0);
  const star = 8 * frame.width + 24;
  frame.rgba.set([255,243,206,255], 4 * star);
  const plan = planFor(analyse({ ...frame, windowSky:true }, defaultScene), 3);
  const sky = plan.recipes[0];
  assert.equal(sky.name, 'Himmel');
  assert.equal(sky.steps[0].pen, null);
  assert.equal(sky.steps[0].count, 1);
  const ink = renderInk(plan, defaultScene.ink);
  assert.deepEqual([...ink.rgba.slice(star*4, star*4+4)], [255,253,250,255]);
  assert.match(ink.lessons.get(sky.id)[0].text, /stjerne/);
});

function stackChart(challenge) {
  const scene = {...settings,challenge};
  const stops = challengeStops(scene);
  const frame = chart(stops.map(()=>0));
  for (let i=0; i<frame.ids.length; i++) {
    const {hex} = stops[Math.floor((i%frame.width)/16)];
    const rgb = parseInt(hex.slice(1),16);
    frame.rgba.set([rgb>>16,(rgb>>8)&255,rgb&255,255],4*i);
  }
  return {data:analyse(frame,scene),stops};
}

test('a dry challenge retains the exact layers in each region, even with one pen and no extra budget', () => {
  for (const challenge of [['BV310'], ['YR17','B115']]) {
    const {data,stops} = stackChart(challenge);
    const plan = planFor(data,72,undefined,'nearest');
    assert.equal(plan.challenge,true);
    assert.equal(plan.mode,'layers');
    assert.deepEqual(plan.pens.map(p=>p.code),challenge);
    const ink = renderInk(plan,{passes:1,wet:true,softness:100});
    const [r] = plan.recipes;
    assert.equal(r.steps.length,stops.length);
    assert.deepEqual(ink.lessons.get(r.id).map(l=>l.codes),stops.map(s=>s.codes));
    for (const [index,{hex,codes}] of stops.entries()) {
      const p = 8+16*index;
      assert.equal(plan.zones[p],index);
      assert.equal(r.steps[index].count,16*16);
      assert.equal(r.steps[index].layers?.length??0,codes.length);
      const rgb = parseInt(hex.slice(1),16);
      assert.deepEqual([...ink.rgba.slice(4*p,4*p+4)],[rgb>>16,(rgb>>8)&255,rgb&255,255]);
    }
    assert.deepEqual(renderInk(plan,{passes:3,wet:false,softness:0}),ink);
  }
});

test('dry challenge samples apply by exact order without remapping the scene zones', () => {
  const {data} = stackChart(['YR17','B115']);
  const plan = planFor(data,18,{name:'Prøve',samples:{
    'YR17+B115:dry':'#443322','B115+YR17:dry':'#001122','YR17+B115:wet':'#998877',
  }});
  assert.deepEqual(plan.zones,planFor(data,18).zones);
  const ink = renderInk(plan,defaultScene.ink);
  const mix = plan.recipes[0].steps[4];
  assert.equal(mix.preview,'#443322');
  assert.equal(ink.lessons.get(1)[4].measured,'#443322');
  const p = (8+16*4)*4;
  assert.deepEqual([...ink.rgba.slice(p,p+4)],[68,51,34,255]);
  assert.equal(ink.lessons.get(1)[5].measured,undefined);
});

test('the nearest method paints each target with one calibrated chip and no edge blends', () => {
  const data = analyse(chart([200,170,130,95,30]),settings);
  const plan = planFor(data,3,undefined,'nearest');
  const ink = renderInk(plan,defaultScene.ink);
  assert.ok(plan.pens.length<=3);
  assert.ok(ink.lessons.get(1).every(s=>s.codes.length===1 && !s.overlap));
  assert.ok(!ink.joins.some(Boolean));
  for (let i=0; i<plan.ids.length; i++) {
    const pen = plan.recipes[0].steps[plan.zones[i]].pen;
    const rgb = parseInt(pen.hex.slice(1),16);
    assert.deepEqual([...ink.rgba.slice(i*4,i*4+3)],[rgb>>16,(rgb>>8)&255,rgb&255]);
  }
  assert.notDeepEqual(ink.rgba,renderInk(planFor(data,3),defaultScene.ink).rgba);
});

test('opaque white is the last mark, separate from both bare paper and the Honolulu budget', () => {
  const frame = chart([248,153,54]);
  const mark = frame.width*7+24;
  frame.highlights = new Uint8Array(frame.ids.length);
  frame.highlights[mark] = 255;
  for (const mode of ['layers','nearest']) {
    const plan = planFor(analyse(frame,{...defaultScene,white:'På'}),3,undefined,mode);
    const [r] = plan.recipes, last = r.steps.at(-1);
    assert.equal(r.steps[0].pen,null);
    assert.ok(!r.steps[0].white && plan.white && last.white);
    assert.equal(last.pen,null);
    assert.equal(last.count,1);
    assert.equal(plan.zones[mark],r.steps.length-1);
    const ink = renderInk(plan,defaultScene.ink);
    const lessons = ink.lessons.get(r.id);
    assert.match(lessons.at(-1).text,/Posca/);
    assert.ok(!lessons.at(-2).undercoat);
    const before = throughStep(plan,ink,r,r.steps.length-2);
    const plain = planFor(analyse(frame,{...defaultScene,white:'Av'}),3,undefined,mode);
    assert.equal(plan.underpaint[mark],plain.zones[mark]);
    assert.ok(!r.steps[plan.underpaint[mark]].white);
    assert.equal(plain.white,false);
    assert.deepEqual(before,renderInk(plain,defaultScene.ink).rgba);
    assert.deepEqual([...ink.rgba.slice(4*mark,4*mark+4)],[255,255,255,255]);
    assert.ok(plan.pens.length<=3);
  }
});

test('pure RGB white, window sky, faint edges and marker challenges do not create Posca steps', () => {
  const frame = chart([255,153,54]);
  const settings = {...defaultScene,white:'På'};
  assert.equal(planFor(analyse(frame,settings),3).white,false);
  const highlights = new Uint8Array(frame.ids.length);
  const sky = frame.width*7+24;
  frame.ids[sky] = 0;
  highlights[sky] = 255;
  highlights[sky+1] = 1;
  highlights[frame.width*7+8] = 255; // Reserved paper
  highlights[0] = 255;
  frame.windowSky = true;
  frame.highlights = highlights;
  assert.equal(planFor(analyse(frame,settings),3).white,false);
  highlights[sky+2] = 255;
  for (const scene of [{challenge:['BV310']},{challenge:['YR17','B115']},{stil:'3D'},{illustration:false}])
    assert.equal(planFor(analyse(frame,{...settings,...scene}),3).white,false);
});

test('highlights preserve every dry colour and overlap under the mark, on either side of a boundary', () => {
  const frame = chart([193,173,146,92,53]);
  const highlights = new Uint8Array(frame.ids.length);
  const line = 8 * frame.width;
  for (let i=12;i<69;i++) highlights[line+i] = i===12 ? 128 : 255;
  frame.highlights=highlights;
  frame.strokes=[{id:1,mm:4,width:2,opacity:1,path:[{x:12,y:8},{x:68,y:8}]}];
  const scene={...defaultScene,white:'På',whiteWidth:.7};
  const data=analyse(frame,scene);
  for (const mode of ['layers','nearest']) {
    const plan=planFor(data,6,undefined,mode);
    const plain=planFor(analyse(frame,{...scene,white:'Av'}),6,undefined,mode);
    const r=plan.recipes[0], base=plain.recipes[0];
    assert.deepEqual(r.steps.slice(0,-1),base.steps);
    assert.equal(r.count,base.count);
    assert.equal(r.steps.at(-1).count,57);
    assert.deepEqual(plan.strokes,frame.strokes);
    assert.deepEqual(plan.pens,plain.pens);
    assert.deepEqual(plan.underpaint,plain.zones);
    assert.deepEqual(plan.tones,plain.tones);
    assert.equal(plan.zones[line+12],r.steps.length-1);
    const ink=renderInk(plan,scene.ink), dry=renderInk(plain,scene.ink);
    assert.deepEqual(ink.joins,dry.joins);
    for(let j=0;j<base.steps.length;j++) {
      assert.deepEqual(throughStep(plan,ink,r,j),throughStep(plain,dry,base,j));
    }
    for(let i=0;i<frame.ids.length;i++){
      const p=i*4;
      if(!highlights[i]) assert.deepEqual(ink.rgba.subarray(p,p+4),dry.rgba.subarray(p,p+4));
    }
    const p=(line+12)*4;
    assert.ok(ink.rgba[p]>dry.rgba[p] && ink.rgba[p]<255);
    const page=exercisePage(r,'Natt',ink,'line.png',r.steps.map((_,i)=>i+'.png'));
    assert.match(page,/Hvit Posca<\/b> · 0,7 mm/);
    assert.match(page,/tørke/);
    assert.match(page,/4 mm mot høyre/);
  }
});

test('stroke directions follow the actual gesture on the paper', () => {
  const fromHere = (x,y) => strokeDirection([{x:6,y:7},{x,y}]);
  assert.equal(fromHere(7,0),'oppover');
  assert.equal(fromHere(6,17),'nedover');
  assert.equal(fromHere(1,8),'mot venstre');
  assert.equal(fromHere(13,14),'skrått ned mot høyre');
  assert.equal(fromHere(1,2),'skrått opp mot venstre');
});

test('the same warm vase needs a cooler pen where the rendered light is blue', () => {
  const frame = litFabric(['YR17','B08']);
  frame.surfaces[0] = {...frame.surfaces[0],name:'Vase',material:'Keramikk',baseHex:'#ee7e26'};
  for (const mode of ['layers','nearest']) {
    const plan = planFor(analyse(frame,settings),18,undefined,mode);
    const ink = renderInk(plan,defaultScene.ink);
    const recipe = plan.recipes[0];
    assert.equal(recipe.steps[plan.zones[8]].pen.code,'YR17');
    assert.equal(recipe.steps[plan.zones[24]].pen.code,'B08');
    assert.match(ink.lessons.get(1)[plan.zones[24]].text,/kjølig.*papir.*B08/);
  }
});

test('the three-coat lesson includes the measured second coat even when only the deepest zone is visible', () => {
  const code = 'BV310';
  const scene = {...settings,challenge:[code]};
  const frame = chart([0]);
  const rgb = parseInt(challengeStops(scene).at(-1).hex.slice(1),16);
  for (let i=0; i<frame.ids.length; i++) frame.rgba.set([rgb>>16,(rgb>>8)&255,rgb&255,255],4*i);
  const plan = planFor(analyse(frame,scene),18,{name:'Prøve',samples:{'BV310+BV310:dry':'#445566'}});
  assert.equal(plan.recipes[0].steps.length,1);
  const lesson = renderInk(plan,scene.ink).lessons.get(1)[0];
  assert.deepEqual(lesson.codes,[code,code,code]);
  assert.equal(lesson.strip[16],'#445566');
});
