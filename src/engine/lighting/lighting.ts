import * as T from 'three';
import { hardWindow } from './shots.ts';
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
  // Steer the sun clear of the mullion and across the quilt. Use a
  // horizontal basis relative to the opening, not fixed GLB coordinates.
  const up = new T.Vector3(0, 1, 0);
  const bearing = windowPos.clone().sub(focus);
  bearing.y = 0;
  if (bearing.lengthSq() < 1e-10) bearing.set(-1, 0, 0);
  bearing.normalize().applyAxisAngle(up, -.305);
  const across = up.clone().cross(bearing);
  const ground = new T.Color(0xe4c8bd);
  const fill = new T.AmbientLight(0xe4e8ff);
  // A broad, shadowed cone just inside the high corner of the window
  // gives a readable silhouette even outside the direct sun. A single
  // cached 2D map covers it, rather than the six faces of a point light.
  const sky = new T.SpotLight(0xffffff, 0, size * 1.3, 1.22, .4, 1.5);
  sky.position.copy(windowPos).lerp(focus, .2)
    .addScaledVector(up, size * .218).addScaledVector(across, size * .135);
  sky.target.position.copy(focus);
  const reflected = new T.PointLight(0xffffff, 0, size * .56, 1.85);
  const shadows = setupShadows(renderer, parts, { ...lights, sky }, size);
  const contact = setupContact(scene, renderer, parts, camera);
  const environment = renderer.extensions.has('EXT_color_buffer_float') ? roomReflections() : null;
  scene.environment = environment;
  const background = new T.Color();
  const night = new T.Color(0x1d2c57);
  const moon = new T.Color(0x78b0ff);
  const paper = new T.Color(0xc1daff);
  scene.background = background;
  scene.add(...Object.values(lights), windowLight.target, fill, sky, sky.target, reflected);

  // An off-centre bulb makes the stem cast a visible shadow on the tabletop.
  lights.table.position.y -= size * .047;
  lights.table.position.lerp(focus, .07).addScaledVector(across, size * .039);
  lights.wall.position.y -= size * .025;
  lights.wall.position.addScaledVector(across, size * .017);
  lights.table.decay = lights.wall.decay = 1.5;
  lights.table.distance = .82 * size;
  lights.wall.distance = .7 * size;
  // Suggest warm reflected light along the pillow and the folds on the
  // near side of the duvet. Rapid falloff protects the far side and stand.
  const tableBounce = lights.table.position.clone().lerp(focus, .49)
    .addScaledVector(across, size * .083).addScaledVector(up, size * .022);
  // A wall lamp shines mostly behind the headboard. Suggest its bounce
  // on the rabbit and the top folds when used as the sole key light.
  const wallBounce = lights.wall.position.clone().lerp(focus, .38)
    .addScaledVector(across, size * .175).addScaledVector(bearing, size * .12);
  const gain = {
    ambient: .87, window: 4.25,
    table: .26 * size ** 1.5, wall: .122 * size ** 1.5,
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
      const hard = hardWindow(s);
      const angle = windowAngle(s.mood, s.lights.window.elevation);
      // Low morning light reaches the back wall. At night a sliver
      // reaches the pillow instead of duplicating the noon pattern.
      const azimuth = hard ? T.MathUtils.clamp(.088 + angle * .016, .2, .56)
        : s.mood === 'Morgen' ? .66 : s.mood === 'Natt' ? .15 : 0;
      windowLight.position.copy(bearing).applyAxisAngle(up, azimuth);
      windowLight.position.y = Math.tan(T.MathUtils.degToRad(angle));
      windowLight.position.normalize().multiplyScalar(size * 1.6).add(focus);
      lights.extra.position.copy(focus).add(
        new T.Vector3(s.extraX / 100, .32, s.extraZ / 100).multiplyScalar(size),
      );
      for (const id of Object.keys(lights) as Source[]) {
        const cfg = s.lights[id];
        const l = lights[id];
        l.intensity = cfg.enabled ? cfg.power / 100 * gain[id] : 0;
        if (cfg.tint && /^#[0-9a-f]{6}$/i.test(cfg.tint)) l.color.set(cfg.tint);
        else l.color.copy(tint(cfg.kelvin));
      }
      const day = windowLight.intensity / gain.window;
      const table = lights.table.intensity / gain.table;
      const wall = lights.wall.intensity / gain.wall;
      sky.color.copy(windowLight.color);
      // Keep the directional beam strong in hard light. The diffuse sky
      // and bounce would otherwise wash out the shape of the window bars.
      sky.intensity = day * (hard ? .052 : .44) * size ** sky.decay;
      const wallKey = s.shot==='Hovedlys' && !table && wall>0;
      reflected.position.copy(wallKey ? wallBounce : tableBounce);
      reflected.color.copy(wallKey ? lights.wall.color : lights.table.color);
      reflected.intensity = (wallKey ? wall*.083 : table*.109) * size ** reflected.decay;
      lights.ambient.groundColor.copy(lights.ambient.color).multiply(ground);
      fill.color.copy(moon).lerp(paper, Math.min(1, lights.ambient.intensity));
      fill.intensity = (.19 + s.artistic * .006) * (hard ? .43 : 1);
      scene.environmentIntensity = .055 + day * .156 + (table + wall) * .036 + lights.ambient.intensity * .09;
      renderer.toneMappingExposure = .44 + s.light * .009;
      background.copy(night).lerp(windowLight.color, Math.min(1, day * .88));
      for (const update of shades) update();
      shadows.apply(s.shadows,hard);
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
