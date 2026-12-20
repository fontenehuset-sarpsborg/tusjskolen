import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { applyMaterials, editable } from '../src/engine/materials/apply.ts';
import { doorMood, moodSettings, preset, windowAngle } from '../src/engine/lighting/presets.ts';
import { shotKinds, shotFor } from '../src/engine/lighting/shots.ts';
import { doorLight, doorway } from '../src/engine/lighting/door.ts';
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

test('both window contributions respect shadows, quality, and the window switch', () => {
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4, 4, 4, -4, .1, 100);
  camera.position.z = 6;
  const renderer = {
    shadowMap: {}, domElement: new EventTarget(), extensions: { has: () => false },
    capabilities: { maxTextureSize: 4096 },
  };
  const lights = rig(scene, renderer, [], camera);
  const [sun] = scene.children.filter(l => l.isDirectionalLight);
  const [sky] = scene.children.filter(l => l.isSpotLight);
  lights.apply(defaultScene);
  assert.ok(sun.castShadow && sky?.castShadow);
  assert.ok(sun.shadow.intensity > .9 && sky.shadow.intensity > .8);
  assert.equal(sky.shadow.camera.layers.mask, sun.shadow.camera.layers.mask);
  const budget = sky.shadow.mapSize.width;
  assert.ok(budget < sun.shadow.mapSize.width);
  lights.apply({ ...defaultScene, shadows: 'Høy' });
  assert.equal(sky.shadow.mapSize.width, 2 * budget);
  lights.apply({ ...defaultScene, shadows: 'Av' });
  assert.ok(!sun.castShadow && !sky.castShadow);
  assert.ok(sun.intensity > 0 && sky.intensity > 0);
  const off = preset('Dagslys');
  off.window.enabled = false;
  lights.apply({ ...defaultScene, lights: off });
  assert.ok(!sun.castShadow && !sky.castShadow);
  assert.equal(sun.intensity + sky.intensity, 0);
  lights.dispose();
});

test('the projected doorway follows the model through unit and origin changes, independent of zoom', () => {
  function project(scale, offset, zoom) {
    const camera = new T.OrthographicCamera(-4*scale,4*scale,4*scale,-4*scale,.1,500);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    const parts = [['Dørvegg',[10,3,9],[.1,6,12]],['Hengseltapp',[10,2,6],[.1,4,.1]],
      ['Dørblad',[10,2,7],[.1,4,2]]].map(([name, position, size]) => {
      const mesh = new T.Mesh(new T.BoxGeometry(...size));
      mesh.position.fromArray(position).multiplyScalar(scale).add(offset);
      mesh.scale.setScalar(scale);
      return { name, mesh };
    });
    const {projection} = doorway(parts, camera);
    const point = new T.Vector3(4,1.9,3.8);
    return point.multiplyScalar(scale).add(offset).applyMatrix4(projection);
  }
  const atRest = project(1,new T.Vector3(),1);
  assert.ok(Math.abs(atRest.y)<1 && Math.abs(atRest.z)<1);
  assert.ok((atRest.x*.5+.5)*1.2-.1 < .48 && atRest.x>-.83);
  assert.ok(project(.01,new T.Vector3(-3,6,4),2.01).distanceTo(atRest)<1e-6);
});

test('door slider reuses the depth map and restores face visibility and renderer state', () => {
  const camera = new T.OrthographicCamera(-4,4,4,-4,.1,500);
  const scene = new T.Scene();
  const nose = part('Nese', new T.MeshStandardMaterial(),'rabbit');
  const eyes = part('Lukkede øyne', new T.MeshStandardMaterial(),'rabbit');
  eyes.mesh.visible = false;
  let target = null, count = 0;
  const renderer = {
    domElement:new EventTarget(), shadowMap:{enabled:true},
    getRenderTarget:()=>target, setRenderTarget:v=>{target=v;},
    render() { count++; assert.equal(nose.mesh.visible,false); },
  };
  const projector = doorLight(scene,renderer,[nose,eyes],camera);
  for (const door of [0,15,48,100]) projector.apply({...defaultScene,door});
  assert.equal(count,1);
  assert.equal(target,null);
  assert.equal(scene.overrideMaterial,null);
  assert.equal(renderer.shadowMap.enabled,true);
  assert.equal(nose.mesh.visible,true);
  assert.equal(eyes.mesh.visible,false);
  projector.apply({...defaultScene,door:48,shadows:'Høy'});
  assert.equal(count,2);
  renderer.domElement.dispatchEvent(new Event('webglcontextlost'));
  projector.apply({...defaultScene,door:48,shadows:'Høy'});
  assert.equal(count,3);
  projector.apply({...defaultScene,door:48,shadows:'Av'});
  assert.equal(projector.uniforms.hallDepth.value,null);
  assert.equal(projector.uniforms.aperture.value.x,.48);
  projector.apply({...defaultScene,door:48,illustration:false});
  assert.equal(projector.uniforms.aperture.value.x,0);
  projector.dispose();
});

test('shot choices are repeatable as data and scoped to lights, including door and gel resets', () => {
  let seed = 18463;
  const random = Math.random;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  try {
    for (const kind of shotKinds) {
      const variants = new Set();
      let s = { ...defaultScene, stil:'Blåtime', shadows:'Av' };
      let doors = 0;
      for (let i=0; i<100; i++) {
        const original = structuredClone(s);
        const patch = shotFor(s,kind);
        assert.deepEqual(s,original);
        assert.deepEqual(Object.keys(patch).sort(), ['door','lights','mood','shot']);
        assert.equal(patch.shot,kind);
        assert.notEqual(s.mood,patch.mood);
        s = { ...s, ...patch };
        variants.add(JSON.stringify(patch));
        assert.equal(s.door > 0,s.mood === doorMood);
        if (s.door) doors++;
        const active = [s.lights.window,s.lights.table,s.lights.wall].filter(l => l.enabled);
        if (kind === 'Tre lys' || kind === 'To lys') {
          assert.equal(active.length,kind==='Tre lys' ? 3 : 2);
          assert.equal(new Set(active.map(l=>l.tint)).size,active.length);
          for (const light of active) assert.match(light.tint,/^#[0-9a-f]{6}$/i);
        } else if (kind==='Hovedlys' && !s.door) assert.equal(active.length,1);
        for (const l of Object.values(s.lights)) {
          assert.ok(l.power > 0 && l.power <= 200);
          assert.ok(l.kelvin >= 2000 && l.kelvin <= 11000);
        }
        const reset = { ...s, ...moodSettings('Dagslys') };
        assert.equal(reset.door,0);
        assert.deepEqual(reset.lights,defaultScene.lights);
      }
      assert.ok(variants.size >= 95);
      if (kind==='Slagskygge' || kind==='Hovedlys') assert.ok(doors > 0 && doors < 60);
    }
  } finally { Math.random = random; }
});

test('a light gel affects only its own source and is removable without changing geometry', () => {
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4,4,4,-4,.1,100);
  const renderer = {
    shadowMap:{}, domElement:new EventTarget(), extensions:{has:()=>false},
    capabilities:{maxTextureSize:4096},
  };
  const setup = rig(scene, renderer, [], camera);
  const s = {...defaultScene,...shotFor(defaultScene,'Tre lys')};
  setup.apply(s);
  const window = scene.children.find(l=>l.isDirectionalLight);
  const [table,wall] = scene.children.filter(l=>l.isPointLight && l.castShadow);
  const hex = l => '#'+l.color.getHexString();
  assert.deepEqual([window,table,wall].map(hex),[s.lights.window,s.lights.table,s.lights.wall].map(l=>l.tint));
  const normal = window.position.clone();
  const custom = {...s.lights,table:{...s.lights.table,tint:'#76a5fa'}};
  setup.apply({...s,lights:custom});
  assert.deepEqual([window,table,wall].map(hex),[s.lights.window.tint,'#76a5fa',s.lights.wall.tint]);
  assert.ok(normal.equals(window.position));
  setup.apply({...s,lights:{...s.lights,table:{...s.lights.table,tint:undefined,kelvin:2000}}});
  assert.equal(hex(table),'#ff812b');
  setup.dispose();
});

test('hard sunlight transmits through curtain only for window shadows and resets without touching selection', () => {
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4,4,4,-4,.1,100);
  const renderer = {
    shadowMap:{}, domElement:new EventTarget(), extensions:{has:()=>false},
    capabilities:{maxTextureSize:4096},
  };
  const parts = ['Gardin.001','Vindussprosse','Gardinlist'].map(name=>part(name,new T.MeshStandardMaterial(),'curtain'));
  const setup = rig(scene, renderer, parts, camera);
  const sun = scene.children.find(l=>l.isDirectionalLight);
  const table = scene.children.find(l=>l.isPointLight);
  const hard = { ...defaultScene, illustration:false, shot:'Slagskygge' };
  setup.apply(hard);
  const visible = c => parts.map(p=>p.mesh.layers.test(c.layers));
  assert.deepEqual(visible(camera),[true,true,true]);
  assert.deepEqual(visible(sun.shadow.camera),[false,true,true]);
  assert.deepEqual(visible(table.shadow.camera),[true,true,true]);
  const pos = sun.position.clone();
  setup.apply({...hard,door:5});
  assert.ok(sun.position.equals(pos));
  setup.apply({...hard,shot:undefined});
  assert.deepEqual(visible(sun.shadow.camera),[true,true,true]);
  setup.dispose();
  assert.deepEqual(parts.map(p=>p.mesh.layers.mask),[1,1,1]);
});
