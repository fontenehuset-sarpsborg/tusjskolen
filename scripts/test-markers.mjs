import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultScene } from '../src/scene/defaults.ts';
import { honolulu } from '../src/engine/markers/honolulu.ts';
import { analyse, planFor } from '../src/engine/markers/markerEngine.ts';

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
