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
