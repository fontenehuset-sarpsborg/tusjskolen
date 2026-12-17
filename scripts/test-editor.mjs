// Run with node --experimental-strip-types --test scripts/test-editor.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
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
  const c = rollScene(b);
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
