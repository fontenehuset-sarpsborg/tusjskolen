import * as T from 'three';
import type { Part } from '../../scene/model';
import type { SceneSettings } from '../../scene/types';

type Sources = {
  window: T.DirectionalLight;
  sky: T.SpotLight;
  table: T.PointLight;
  wall: T.PointLight;
};

// Layer zero stays dedicated to display and picking. Each shadow camera
// sees only its own casters, so shades transmit their own light but still
// cast shadows in daylight or when lit from across the room.
const WINDOW = 1;
const TABLE = 2;
const WALL = 3;
const tableFixture = /^(Lampeskjerm|Skjermstøtte|Pæreholder|Bryter)/i;
const wallFixture = /^(Vegglampeskjerm|Skjermholder)/i;

export function setupShadows(
  renderer: T.WebGLRenderer,
  parts: Part[],
  lights: Sources,
  size: number,
) {
  renderer.shadowMap.type = T.PCFShadowMap;
  const sources = [lights.window, lights.table, lights.wall, lights.sky];
  // In the hard sun study treat the curtain as translucent linen. The
  // window frame and mullions then throw a readable silhouette across
  // the whole room. Keep the cloth in all lamp, contact and pick passes.
  const cloth = parts.filter(({name})=>/^Gardin(?:bånd)?(?:\.\d+)?$/i.test(name));
  let translucent = false;
  const masks = parts.map(({ name, mesh }) => {
    const saved = mesh.layers.mask;
    mesh.layers.enable(WINDOW);
    if (!tableFixture.test(name)) mesh.layers.enable(TABLE);
    if (!wallFixture.test(name)) mesh.layers.enable(WALL);
    return saved;
  });
  // Keep the cutaway ceiling in the sun's path. Otherwise a second wedge
  // of daylight crosses the back wall *above* the physical window.
  const ceiling: { original: T.Mesh; proxy: T.Mesh }[] = [];
  if (parts.some(({ name }) => /^Vindussprosse/i.test(name))) {
    for (const { name, mesh } of parts) {
      if (!/^Himling(?:\.\d+)?$/i.test(name) || !mesh.parent) continue;
      const proxy = new T.Mesh(mesh.geometry, mesh.material);
      proxy.layers.set(WINDOW);
      proxy.matrixAutoUpdate = false;
      proxy.matrix.copy(mesh.matrix);
      proxy.castShadow = true;
      mesh.parent.add(proxy);
      ceiling.push({ original: mesh, proxy });
    }
  }

  const sun = lights.window.shadow;
  sun.camera.layers.set(WINDOW);
  const extent = size * 0.93;
  Object.assign(sun.camera, {
    left: -extent,
    right: extent,
    top: extent,
    bottom: -extent,
    near: size * 0.01,
    far: size * 3,
  });
  sun.camera.updateProjectionMatrix();
  sun.bias = -0.00026;
  sun.normalBias = size * 0.0016;
  // Indirect light already lifts shaded areas. Leaking a large fraction
  // of the direct beam through the walls would flatten them a second time.
  sun.intensity = 0.98;

  const sky = lights.sky.shadow;
  sky.camera.layers.set(WINDOW);
  sky.camera.near = size * 0.025;
  sky.camera.far = size * 1.5;
  sky.camera.updateProjectionMatrix();
  sky.normalBias = size * 0.002;
  sky.bias = -0.00026;
  sky.intensity = 0.87;

  lights.table.shadow.camera.layers.set(TABLE);
  lights.wall.shadow.camera.layers.set(WALL);
  for (const lamp of [lights.table, lights.wall]) {
    const shadow = lamp.shadow;
    shadow.camera.near = size * 0.019;
    shadow.camera.far = size * 1.45;
    shadow.camera.updateProjectionMatrix();
    shadow.normalBias = size * 0.0018;
    shadow.bias = -0.00025;
    shadow.intensity = 0.96;
  }

  // Geometry is static between imports. Visibility, light placement and
  // resolution affect depth. Exposure, tint, fabric colour and zoom do not.
  const casters = new Uint8Array(parts.length);
  const positions = sources.map(light => light.position.clone());
  const target = lights.window.target.position.clone();
  for (const { shadow } of sources) shadow.autoUpdate = false;
  const invalidate = () => {
    for (const { shadow } of sources) shadow.needsUpdate = true;
  };
  // Release the old framebuffers before Three installs a new WebGL context.
  // The first draw after restoration rebuilds only the enabled maps.
  function releaseMaps() {
    for (const { shadow } of sources) {
      shadow.dispose();
      shadow.map = null;
    }
  }
  renderer.domElement.addEventListener('webglcontextlost', releaseMaps);

  return {
    apply(quality: SceneSettings['shadows'], transmit = false) {
      if (transmit !== translucent) {
        for (const {mesh} of cloth) {
          if (transmit) mesh.layers.disable(WINDOW);
          else mesh.layers.enable(WINDOW);
        }
        sun.needsUpdate = sky.needsUpdate = true;
        translucent = transmit;
      }
      for (const { original, proxy } of ceiling) proxy.visible = !original.visible;
      let changed = false;
      for (let i = 0; i < parts.length; i++) {
        const { mesh } = parts[i];
        const active = Number(mesh.visible && mesh.castShadow);
        if (casters[i] !== active) changed = true;
        casters[i] = active;
      }
      if (changed) invalidate();
      if (!target.equals(lights.window.target.position)) {
        target.copy(lights.window.target.position);
        sun.needsUpdate = true;
      }
      const high = quality === 'Høy';
      for (const [i, light] of sources.entries()) {
        const shadow = light.shadow;
        light.castShadow = quality !== 'Av' && light.intensity > 0;
        // A point map has six faces. Keep those smaller and release even
        // inactive high-resolution maps on quality changes or explicit Off.
        const res = (shadow === sun ? 1024 : shadow === sky ? 512 : 256) * (high ? 2 : 1);
        if (shadow.map && (quality === 'Av' || shadow.mapSize.width !== res)) {
          shadow.dispose();
          shadow.map = null;
        }
        if (!light.castShadow) continue;
        shadow.mapSize.set(res, res);
        shadow.radius = high ? 2 : 1.15;
        if (!shadow.map || !positions[i].equals(light.position)) {
          positions[i].copy(light.position);
          shadow.needsUpdate = true;
        }
      }
      renderer.shadowMap.enabled = sources.some(light => light.castShadow);
    },
    dispose() {
      renderer.domElement.removeEventListener('webglcontextlost', releaseMaps);
      releaseMaps();
      for (const { proxy } of ceiling) proxy.removeFromParent();
      parts.forEach(({ mesh }, i) => {
        mesh.layers.mask = masks[i];
      });
    },
  };
}
