import * as T from 'three';
import type { Part } from '../../scene/model';
import type { SceneSettings } from '../../scene/types';
import type { Source } from './presets';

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
  windowLight.position
    .copy(windowPos)
    .sub(focus)
    .normalize()
    .multiplyScalar(size * 1.6)
    .add(focus);
  const shadow = windowLight.shadow;
  // Each import creates a rig with fixed geometry and window direction.
  // Camera zoom, opaque surface colours and light intensity do not change depth.
  shadow.autoUpdate = false;
  const casters = new Uint8Array(parts.length);
  const invalidateShadow = () => { shadow.needsUpdate = true; };
  renderer.domElement.addEventListener('webglcontextrestored', invalidateShadow);
  Object.assign(shadow.camera, {
    left: -size * 0.65,
    right: size * 0.65,
    top: size * 0.65,
    bottom: -size * 0.65,
    near: 0.01,
    far: size * 4,
  });
  shadow.camera.updateProjectionMatrix();
  shadow.bias = -0.0003;
  shadow.normalBias = size * 0.002;
  shadow.radius = 3;
  renderer.shadowMap.type = T.PCFShadowMap;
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
  const fill = new T.AmbientLight(0xd0daff);
  scene.add(...Object.values(lights), windowLight.target, fill);
  const gain = {
    ambient: 1.65,
    window: 3.1,
    table: 0.105 * size ** 2,
    wall: 0.05 * size ** 2,
    extra: 0.18 * size ** 2,
  };
  return {
    apply(s: SceneSettings) {
      const res = s.shadows === 'Høy' ? 2048 : 1024;
      if (shadow.mapSize.width !== res) {
        shadow.dispose();
        shadow.map = null;
        shadow.mapSize.set(res, res);
      }
      const enabled = s.shadows !== 'Av' && s.lights.window.enabled;
      if (enabled) {
        if (!shadow.map || !windowLight.castShadow) invalidateShadow();
        for (let i = 0; i < parts.length; i++) {
          const mesh = parts[i].mesh;
          const casts = Number(mesh.visible && mesh.castShadow);
          if (casters[i] !== casts) {
            casters[i] = casts;
            invalidateShadow();
          }
        }
      }
      renderer.shadowMap.enabled = windowLight.castShadow = enabled;
      fill.intensity = 0.14 + s.artistic * 0.008;
      renderer.toneMappingExposure = 0.48 + s.light * 0.009;
      lights.extra.position
        .copy(focus)
        .add(
          new T.Vector3(s.extraX / 100, 0.32, s.extraZ / 100).multiplyScalar(
            size,
          ),
        );
      for (const id of Object.keys(lights) as Source[]) {
        const cfg = s.lights[id],
          l = lights[id];
        l.intensity = cfg.enabled ? (cfg.power * gain[id]) / 100 : 0;
        l.color.copy(tint(cfg.kelvin));
      }
      scene.background = new T.Color(0x25345a).lerp(
        lights.window.color,
        Math.min(1, windowLight.intensity / 3),
      );
      for (const p of parts) {
        const lamp = /^Vegglampeskjerm/.test(p.name)
          ? lights.wall
          : /^Lampeskjerm/.test(p.name)
            ? lights.table
            : null;
        if (lamp)
          p.materials.forEach((m, i) => {
            const base = p.originals[i];
            if (
              m instanceof T.MeshStandardMaterial &&
              base instanceof T.MeshStandardMaterial
            ) {
              m.emissive.copy(base.emissive);
              m.emissive.add(
                lamp.color
                  .clone()
                  .multiplyScalar(
                    (lamp.intensity /
                      (lamp === lights.wall ? gain.wall : gain.table)) *
                      0.65,
                  ),
              );
            }
          });
      }
    },
    dispose() {
      renderer.domElement.removeEventListener('webglcontextrestored', invalidateShadow);
      shadow.dispose();
    },
  };
}
