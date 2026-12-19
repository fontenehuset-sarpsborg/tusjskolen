import * as T from 'three';
import type { Part } from '../../scene/model';
import type { SceneSettings } from '../../scene/types';
import { windowAngle, type Source } from './presets.ts';
import { roomReflections } from './reflections.ts';
import { setupShadows } from './shadows.ts';
import { setupContact } from './contact.ts';

// Approximate display RGB, interpolated in linear light.
function tint(k: number) {
  const stops = [
    0xff812b, 0xffb463, 0xffd59d, 0xffebd1, 0xfff8f2, 0xe7f2ff, 0xc2dcff,
    0xa4c8ff, 0x89afff, 0x749cff,
  ];
  const i = T.MathUtils.clamp(k / 1000 - 2, 0, 9);
  return new T.Color(stops[Math.floor(i)]).lerp(
    new T.Color(stops[Math.ceil(i)]),
    i % 1,
  );
}
export function rig(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  parts: Part[],
  camera: T.OrthographicCamera,
) {
  const size = camera.right - camera.left;
  const center = (pattern: RegExp, fallback: T.Vector3) => {
    const box = new T.Box3();
    parts
      .filter((p) => pattern.test(p.name))
      .forEach((p) => box.expandByObject(p.mesh));
    return box.isEmpty() ? fallback : box.getCenter(new T.Vector3());
  };
  const focus = center(
    /^Hode$/,
    camera
      .getWorldDirection(new T.Vector3())
      .multiplyScalar(size)
      .add(camera.position),
  );
  const windowLight = new T.DirectionalLight();
  windowLight.target.position.copy(focus);
  const windowPos = center(
    /^Vindussprosse/,
    focus.clone().add(new T.Vector3(-size, size * 0.3, size * 0.4)),
  );
  const lights = {
    ambient: new T.HemisphereLight(0xffffff, 0xdcd0d8),
    window: windowLight,
    table: new T.PointLight(),
    wall: new T.PointLight(),
    extra: new T.PointLight(),
  };
  lights.table.position.copy(
    center(
      /^Lampeskjerm/,
      focus.clone().add(new T.Vector3(0.4, 0.3, 0).multiplyScalar(size)),
    ),
  );
  lights.wall.position.copy(
    center(
      /^Vegglampeskjerm/,
      focus.clone().add(new T.Vector3(0, 0.36, -0.1).multiplyScalar(size)),
    ),
  );
  // Offset the beam from the mullion. Its horizontal bearing follows
  // the model, even if the room is moved or scaled on re-export.
  const bearing = windowPos.clone().sub(focus);
  bearing.y = 0;
  if (bearing.lengthSq() < 1e-10) bearing.set(-1, 0, 0);
  bearing.normalize().applyAxisAngle(new T.Vector3(0, 1, 0), .21);
  const ground = new T.Color(0xe4baa9);
  const fill = new T.AmbientLight(0xe4e8ff);
  // A broad contribution from the opening lifts curved surfaces even
  // outside the direct beam. Both are tied to the same window control.
  const sky = new T.PointLight(0xffffff, 0, size * 1.2, 1.45);
  sky.position.copy(windowPos).lerp(focus, .16);
  const reflected = new T.PointLight(0xffffff, 0, size * .68, 1.3);
  const shadows = setupShadows(renderer, parts, lights, size);
  const contact = setupContact(scene, renderer, parts, camera);
  const environment = renderer.extensions.has('EXT_color_buffer_float') ? roomReflections() : null;
  scene.environment = environment;
  const background = new T.Color();
  const night = new T.Color(0x1d2c57);
  const moon = new T.Color(0x9ab5ff);
  const paper = new T.Color(0xfff7f0);
  scene.background = background;
  scene.add(...Object.values(lights), windowLight.target, fill, sky, reflected);

  // Locate light just inside the hem. A short warm spill towards the bed
  // approximates the light reflected by the tabletop and wall.
  lights.table.position.y -= size * .033;
  lights.wall.position.y -= size * .022;
  lights.table.decay = lights.wall.decay = 1.5;
  lights.table.distance = .82 * size;
  lights.wall.distance = .7 * size;
  reflected.position.copy(lights.table.position).lerp(focus, .39);
  reflected.position.y += size * .025;
  const gain = {
    ambient: .98, window: 2.2,
    table: .134 * size ** 1.5, wall: .078 * size ** 1.5,
    extra: .12 * size ** 2,
  };
  const shades = parts.flatMap(({ name, materials, originals }) => {
    const id = /^Vegglampeskjerm/i.test(name) ? 'wall' : /^Lampeskjerm/i.test(name) ? 'table' : null;
    if (!id) return [];
    return materials.flatMap((m, i) => {
      const base = originals[i];
      if (!(m instanceof T.MeshStandardMaterial && base instanceof T.MeshStandardMaterial)) return [];
      const transmitted = new T.Color();
      return [() => {
        const lamp = lights[id];
        const power = lamp.intensity / gain[id];
        // Light passes through tinted cloth. Retain the selected colour
        // even when the emitter is bright, and restore glTF emission at zero.
        transmitted.copy(m.color).multiplyScalar(.94).addScalar(.06).multiply(lamp.color);
        m.emissive.copy(base.emissive).add(transmitted.multiplyScalar(1.02 * power ** .8));
      }];
    });
  });

  return {
    apply(s: SceneSettings) {
      const angle = windowAngle(s.mood, s.lights.window.elevation);
      windowLight.position.copy(bearing);
      windowLight.position.y = Math.tan(T.MathUtils.degToRad(angle));
      windowLight.position.normalize().multiplyScalar(size * 1.6).add(focus);
      lights.extra.position.copy(focus).add(
        new T.Vector3(s.extraX / 100, .32, s.extraZ / 100).multiplyScalar(size),
      );
      for (const id of Object.keys(lights) as Source[]) {
        const cfg = s.lights[id];
        const l = lights[id];
        l.intensity = cfg.enabled ? cfg.power / 100 * gain[id] : 0;
        l.color.copy(tint(cfg.kelvin));
      }
      const day = windowLight.intensity / gain.window;
      const table = lights.table.intensity / gain.table;
      const wall = lights.wall.intensity / gain.wall;
      sky.color.copy(windowLight.color);
      sky.intensity = day * .218 * size ** sky.decay;
      reflected.color.copy(lights.table.color);
      reflected.intensity = table * .054 * size ** reflected.decay;
      lights.ambient.groundColor.copy(lights.ambient.color).multiply(ground);
      fill.color.copy(moon).lerp(paper, Math.min(1, lights.ambient.intensity));
      fill.intensity = .12 + s.artistic * .0056;
      scene.environmentIntensity = .055 + day * .21 + (table + wall) * .043 + lights.ambient.intensity * .09;
      renderer.toneMappingExposure = .44 + s.light * .009;
      background.copy(night).lerp(windowLight.color, Math.min(1, day * .88));
      for (const update of shades) update();
      shadows.apply(s.shadows);
      contact.apply(s.illustration && s.shadows !== 'Av' ? s.contact / 100 : 0, s.shadows === 'Høy');
    },
    dispose() {
      scene.environment = null;
      environment?.dispose();
      shadows.dispose();
      contact.dispose();
    },
  };
}
