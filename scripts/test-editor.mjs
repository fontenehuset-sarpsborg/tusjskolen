// Run with node --experimental-strip-types --test scripts/test-editor.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { everything } from '../src/state/dice.ts';
import { defaultScene } from '../src/scene/defaults.ts';
import { editGroup, editMesh, rollScene } from '../src/state/edit.ts';
import { cutaway } from '../src/scene/view.ts';
import { classifyBlenderObject } from '../src/scene/blenderMapping.ts';

test('cutaway keeps the window and rear wall', () => {
  for (const name of ['Bakvegg', 'Vindusvegg', 'Vegglampeskjerm'])
    assert.equal(cutaway.test(name), false);
  for (const name of ['Dørblad', 'Himling.001', 'Frontvegg', 'Dørvegg'])
    assert.ok(cutaway.test(name));
});
test('roll preserves original GLB slots and explicit choices independently', () => {
  const a = editMesh(defaultScene, 'Kaninøre.001', { locked: true });
  const b = editMesh(a, 'Hode', {
    color: '#123456',
    locked: true,
    material: 'Pels',
  });
  const c = rollScene(b,[],everything);
  assert.equal(c.meshOverrides['Kaninøre.001'].color, null);
  assert.equal(c.meshOverrides['Kaninøre.001'].material, null);
  assert.equal(c.meshOverrides.Hode.color, '#123456');
  assert.equal(c.meshOverrides.Hode.material, 'Pels');
  const d = editGroup(c, 'rabbit', { color: '#ababab' });
  assert.equal(d.meshOverrides.Hode.color, undefined);
  assert.equal(d.meshOverrides.Hode.material, 'Pels');
  assert.ok(d.meshOverrides.Hode.locked);
  assert.equal(c.meshOverrides.Hode.color, '#123456');
  assert.deepEqual(defaultScene.meshOverrides, {});
});
test('category lock and inherited color survive randomization', () => {
  const a = editGroup(defaultScene, 'curtain', { color: '#123456' });
  const b = editMesh(a, 'Gardin.001', { locked: true });
  const c = editGroup(b, 'bed', {
    locked: { all: true, color: false, material: false, difficulty: false },
  });
  const d = rollScene(c);
  assert.equal(d.colorOverrides.bed, undefined);
  assert.equal(d.meshOverrides['Gardin.001'].color, '#123456');
  assert.equal(classifyBlenderObject('Dyne • Fluffy'), 'blanket');
});

import { Group, OrthographicCamera, Vector3 } from 'three';
import { illustrationCamera } from '../src/scene/view.ts';

test('V7 without camera uses illustration framing even with distant helper geometry', () => {
  const model = new Group();
  for (const name of [
    'Hode',
    'Nattbord',
    'Hodegavl',
    'Vindussprosse',
    'Bakvegg',
    'Cube.005',
  ]) {
    const node = new Group();
    node.name = name;
    model.add(node);
  }
  model.getObjectByName('Cube.005').position.x = -18.43;
  const camera = illustrationCamera(model);
  camera.updateMatrixWorld();
  const head = new Vector3(3.820292, 1.751122, 3.447802).project(camera);
  assert.ok(Math.abs(head.x) < 0.15 && Math.abs(head.y) < 0.15);
  assert.ok(Math.abs(camera.right / camera.top - 2048 / 1941) < 0.0001);
  const imported = new OrthographicCamera(-4, 4, 3, -3);
  imported.name = 'Illustrasjon';
  model.add(imported);
  assert.equal(illustrationCamera(model).right, 4);
  assert.equal(illustrationCamera(new Group()).name, 'Reservekamera');
});

import { rollMesh } from '../src/state/edit.ts';
test('individual roll respects group locks and still permits manual edits', () => {
  const locked = {all:true, color:true, material:false, difficulty:true};
  const a = editGroup(defaultScene,'rabbit',{locked});
  assert.equal(rollMesh(a,'Hode'),a);
  const b = editMesh(a,'Hode',{color:'#112233',difficulty:'Avansert'});
  const c = rollMesh(editGroup(b,'rabbit',{locked:{...locked,all:false}}),'Hode',[],'material');
  assert.equal(c.meshOverrides.Hode.color,'#112233');
  assert.equal(c.meshOverrides.Hode.difficulty,'Avansert');
  assert.ok(c.meshOverrides.Hode.material);
});

test('renamed window and uniform export scale leave V7 head projection intact', () => {
  const room = new Group();
  for (const [name,xyz] of Object.entries({
    Hode:[3.8202925,1.7511222,3.4478023],
    Nattbord:[7.2217484,1.0535,3.5223882],
    Hodegavl:[3.5594072,1.6631076,2.7624998],
    'Vindussprosse.001':[1.2385,2.5877,4.5621],
  })) {
    const node = new Group();
    node.name = name;
    node.position.fromArray(xyz);
    room.add(node);
  }
  function projected() {
    const camera = illustrationCamera(room);
    assert.equal(camera.name,'Illustrasjon');
    camera.updateMatrixWorld();
    return room.getObjectByName('Hode').getWorldPosition(new Vector3()).project(camera);
  }
  const before = projected();
  room.scale.setScalar(0.01);
  room.position.set(3,0,4);
  assert.ok(before.distanceTo(projected())<1e-5);
});

import { localCopy, readLocalModel, saveLocalModel, forgetLocalModel } from '../src/scene/modelStore.ts';

test('late IndexedDB opens cannot undo a newer save or deletion', async t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
  const pending = [];
  let active;
  const db = {
    close() {},
    transaction(store, mode) {
      assert.equal(store, 'models');
      assert.equal(mode, 'readwrite');
      const tx = {objectStore: () => ({
        get() {
          const request = {result:active};
          queueMicrotask(() => request.onsuccess());
          return request;
        },
        put(value) {active = value; return {};},
        delete() {active = undefined; return {};},
      })};
      queueMicrotask(() => queueMicrotask(() => tx.oncomplete()));
      return tx;
    },
  };
  Object.defineProperty(globalThis, 'indexedDB', {configurable:true, value:{
    open() {
      const request = {result:db};
      pending.push(() => request.onsuccess());
      return request;
    },
  }});
  try {
    const a = localCopy(new Blob(['A'])), b = localCopy(new Blob(['B']));
    for (const action of [saveLocalModel, forgetLocalModel]) {
      const first = saveLocalModel(a);
      const last = action === saveLocalModel ? action(b) : action(b.revision);
      pending.pop()();
      await last;
      pending.shift()();
      await assert.rejects(first, {name:'AbortError'});
      assert.equal(active, action === saveLocalModel ? b : undefined);
    }
    await t.test('an older tab cannot delete a newer import of the same file', async () => {
      active = a.blob; // Legacy databases stored the file without a revision.
      const open = promise => { pending.shift()(); return promise; };
      const old = await open(readLocalModel());
      assert.equal(old.blob, a.blob);
      assert.equal((await open(readLocalModel())).revision, old.revision);
      const latest = localCopy(a.blob);
      await open(saveLocalModel(latest));
      assert.notEqual(latest.revision, old.revision);
      assert.equal(await open(forgetLocalModel(old.revision)), false);
      assert.equal(active, latest);
      assert.equal(await open(forgetLocalModel(latest.revision)), true);
      assert.equal(await open(readLocalModel()), null);
    });
  } finally {
    if (original) Object.defineProperty(globalThis,'indexedDB',original);
    else delete globalThis.indexedDB;
  }
});

import { boundedPan } from '../src/scene/pan.ts';
import { layout } from '../src/scene/view.ts';
import { illustrationClip } from '../src/engine/lineart/frame.ts';

test('corner radii follow the ink at minimum zoom and after panning', () => {
  for (const zoom of [.45, 1, 2.01]) {
    const scale = zoom * 1.08;
    const pan = boundedPan(.35, -.4, zoom);
    const clip = illustrationClip(scale, pan.x, pan.y);
    const radii = clip.split(' round ')[1].split(' / ');
    // Convert the CSS percentages back into pixels of the original drawing.
    for (const [axis, size] of [2048, 1941].entries()) {
      const pixels = radii[axis].split(' ').map(r => Math.round(parseFloat(r) / 100 * size / scale));
      assert.deepEqual(pixels, [33, 27, 44, 25]);
    }
  }
});

test('zoomed camera follows the ink offset and recenters at fit', () => {
  const camera = new OrthographicCamera(-2, 2, 1, -1, .1, 100);
  const style = { setProperty(key, value) { this[key] = value; } };
  const pan = boundedPan(.25, -.9, 2);
  layout(camera, { style }, 2.16, pan.x, pan.y);
  const point = new Vector3(0, 0, -2).project(camera);
  assert.ok(Math.abs(point.x / 2 - .25) < 1e-6);
  assert.ok(Math.abs(-point.y / 2 + .5) < 1e-6);
  assert.equal(style['--pan-x'], '25%');
  assert.equal(style['--pan-y'], '-50%');
  assert.deepEqual(boundedPan(.25, -.5, 1), { x: 0, y: 0 });
});
