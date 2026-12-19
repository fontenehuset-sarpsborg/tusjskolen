import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { applyMaterials, editable } from '../src/engine/materials/apply.ts';
import { preset, windowAngle } from '../src/engine/lighting/presets.ts';
import { rig } from '../src/engine/lighting/lighting.ts';
import { defaultScene } from '../src/scene/defaults.ts';

function part(name, base, category = 'lamp') {
  const m = editable(base);
  const mesh = new T.Mesh(new T.BoxGeometry(), m);
  mesh.castShadow = true;
  return { name, mesh, originals: [base], materials: [m], category };
}

test('window angle has a fallback for saved scenes and bounded manual values', () => {
  assert.ok(windowAngle('Morgen') < windowAngle('Dagslys'));
  assert.equal(windowAngle('Natt', 24), 24);
  assert.equal(windowAngle('Skumring', 99), 65);
  assert.equal(windowAngle('Dagslys', -1), 5);
  assert.equal(windowAngle('Natt', NaN), preset('Natt').window.elevation);
});

test('glTF slots stay independent through manual material changes and reset', () => {
  const base = new T.MeshStandardMaterial({ color: 0xfebb42, roughness: .27, metalness: .72 });
  base.name = 'Messing';
  const flower = part('Blomst.003', base, 'plant');
  const foot = part('Lampefot', base);
  const parts = [flower, foot];
  const f = flower.mesh.material, b = foot.mesh.material;
  applyMaterials(parts, defaultScene);
  assert.equal(f.metalness, 0);
  assert.equal(b.metalness, .72);
  const version = b.version;
  applyMaterials(parts, { meshOverrides: { 'Blomst.003': { color: '#abcdef', material: 'Messing' } } });
  assert.ok(f.metalness > .7);
  assert.equal(f.color.getHex(), 0xabcdef);
  assert.equal(b.version, version);
  assert.equal(b.color.getHex(), base.color.getHex());
  applyMaterials(parts, defaultScene);
  assert.equal(f.metalness, 0);
  assert.equal(f.color.getHex(), 0xfebb42);
  assert.equal(base.metalness, .72);
});

test('the rig caches contacts, keeps the lamps independent and restores shade colours', () => {
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4, 4, 4, -4, .1, 100);
  camera.position.z = 6;
  const base = new T.MeshStandardMaterial({ color: 0xf0d6a5 });
  base.name = 'Papir';
  const parts = [part('Lampeskjerm', base), part('Vegglampeskjerm', base)];
  scene.add(camera, ...parts.map(p => p.mesh));
  scene.updateMatrixWorld(true);
  let passes = 0;
  const renderer = {
    shadowMap: {}, domElement: new EventTarget(), extensions: { has: () => false },
    capabilities: { maxTextureSize: 4096 },
    getRenderTarget: () => null, setRenderTarget() {}, render() { passes++; },
  };
  const lights = rig(scene, renderer, parts, camera);
  function draw(settings) {
    applyMaterials(parts, settings, 8);
    lights.apply(settings);
  }
  const night = { ...defaultScene, mood: 'Natt', lights: preset('Natt') };
  night.lights.window.enabled = false;
  night.lights.table.power = 200;
  draw(night);
  const [table, wall] = parts.map(p => p.mesh.material);
  const sources = scene.children.filter(o => o.isPointLight && o.castShadow);
  assert.equal(sources.length, 1);
  const shadowCamera = sources[0].shadow.camera;
  assert.equal(parts[0].mesh.layers.test(shadowCamera.layers), false);
  assert.equal(parts[1].mesh.layers.test(shadowCamera.layers), true);
  assert.ok(table.emissive.r > 0);
  assert.equal(wall.emissive.r, 0);
  const initial = passes;
  assert.ok(initial > 0);
  const gold = table.emissive.clone();
  draw({ ...night, meshOverrides: { Lampeskjerm: { color: '#6d91a4' } } });
  assert.ok(table.emissive.r < gold.r);
  assert.equal(wall.color.getHex(), 0xf0d6a5);
  assert.equal(base.emissive.r, 0);
  draw({ ...night, contact: 45, light: 20 });
  assert.equal(table.aoMapIntensity, .45);
  assert.equal(passes, initial);
  draw({ ...night, shadows: 'Av' });
  assert.equal(renderer.shadowMap.enabled, false);
  assert.equal(table.aoMapIntensity, 0);
  draw({ ...night, shadows: 'Høy' });
  assert.equal(passes, initial * 2);
  draw({ ...night, lights: preset('Dagslys') });
  assert.equal(table.emissive.r, 0);
  assert.equal(table.color.getHex(), base.color.getHex());
  lights.dispose();
  assert.equal(table.aoMap, null);
  assert.equal(parts[0].mesh.layers.mask, 1);
});
