import * as T from 'three';
import type { Part } from '../../scene/model';
import type { SceneSettings } from '../../scene/types';

// Project light through the aperture from the hall. The projection is also
// the shadow camera, so a stripe on the duvet can stop at the rabbit's ear.
// The cutaway door and jambs are landmarks only. Never rotate the user's GLB.
export function doorway(parts: Part[], camera: T.OrthographicCamera) {
  const span = camera.right - camera.left;
  const box = (pattern: RegExp) => {
    const b = new T.Box3();
    for (const p of parts) if (pattern.test(p.name)) b.expandByObject(p.mesh);
    return b;
  };
  const hinge = box(/^Hengseltapp(?:\.\d+)?$/i);
  const wall = box(/^Dørvegg(?:\.\d+)?$/i);
  const door = box(/^Dørblad(?:\.\d+)?$/i);
  const jamb = hinge.getCenter(new T.Vector3());
  const axis = new T.Vector3(1, 0, 0);
  // The standard room's back wall runs along X. A replacement room
  // without the named construction parts gets an opening relative to its focus.
  if (hinge.isEmpty()) {
    const head = box(/^Hode$/i);
    if (head.isEmpty()) {
      camera.getWorldDirection(jamb).multiplyScalar(span).add(camera.position);
    } else head.getCenter(jamb);
    jamb.addScaledVector(new T.Vector3(.855, .087, .31), span);
  }
  if (!wall.isEmpty()) jamb.x = wall.getCenter(new T.Vector3()).x;
  const size = door.getSize(new T.Vector3());
  const width = Math.hypot(size.x, size.z) || span * .306;
  const height = Math.max(size.y, hinge.getSize(new T.Vector3()).y) || span * .578;
  const distance = width * 4.9;
  const far = distance + 2 * span;
  const lamp = jamb.clone().add(new T.Vector3(distance, .235 * distance, .84 * width + .585 * distance));
  const view = new T.PerspectiveCamera(45, 1, distance, far);
  view.position.copy(lamp);
  view.lookAt(lamp.clone().sub(axis));
  view.updateMatrixWorld(true);

  // Small extra margin around the actual opening for the warm penumbra.
  const left = lamp.z - (jamb.z + width);
  const top = jamb.y + height / 2 - lamp.y;
  view.projectionMatrix.makePerspective(left - width * .1, left + width * 1.1,
    top + height * .1, top - height * 1.1, distance, far);
  view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
  return { view, projection: new T.Matrix4().multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse) };
}

export function doorLight(scene:T.Scene, renderer:T.WebGLRenderer, parts:Part[], camera:T.OrthographicCamera) {
  const { view, projection } = doorway(parts, camera);
  const solid = new T.MeshDepthMaterial({
    side:T.DoubleSide,
    // The comparison footprint covers neighbouring texels. Offset the
    // caster by its depth slope to avoid stripes on fabric and floors.
    polygonOffset:true, polygonOffsetFactor:2.9, polygonOffsetUnits:3,
  });
  const uniforms = {
    hallProjection:{value:projection},
    hallDepth:{value:null as T.DepthTexture | null},
    aperture:{value:new T.Vector2()},
  };
  // The stitched face is drawn on the fur. Its fine seams must not
  // project a second dark line across the face from the hall.
  const stitches = parts.filter(p => /^(Lukkede øyne|Nese|Tøffeløye)(?:\.\d+)?$/i.test(p.name));
  let map: T.WebGLRenderTarget | undefined;
  function release() {
    map?.dispose();
    map = undefined;
    uniforms.hallDepth.value = null;
  }
  // Only the aperture changes when the slider moves. One static depth
  // pass when opening the door suffices for all widths, styles and zooms.
  function bake(size:number) {
    const active = renderer.getRenderTarget();
    const visible = stitches.filter(({mesh}) => mesh.visible);
    const saved = scene.overrideMaterial;
    const shadows = renderer.shadowMap.enabled;
    try {
      release();
      const depthTexture = new T.DepthTexture(size, size, T.UnsignedIntType);
      depthTexture.compareFunction = T.LessEqualCompare;
      depthTexture.minFilter = depthTexture.magFilter = T.LinearFilter;
      map = new T.WebGLRenderTarget(size, size, {depthTexture});
      renderer.shadowMap.enabled = false;
      for (const {mesh} of visible) mesh.visible = false;
      scene.overrideMaterial = solid;
      renderer.setRenderTarget(map);
      renderer.render(scene, view);
      uniforms.hallDepth.value = map.depthTexture;
    } finally {
      for (const {mesh} of visible) mesh.visible = true;
      scene.overrideMaterial = saved;
      renderer.shadowMap.enabled = shadows;
      renderer.setRenderTarget(active);
    }
  }
  renderer.domElement.addEventListener('webglcontextlost', release);
  return {
    uniforms,
    apply(s:SceneSettings) {
      const opening = s.illustration ? T.MathUtils.clamp(s.door / 100, 0, 1) : 0;
      const size = opening && s.shadows !== 'Av' ? (s.shadows === 'Høy' ? 1024 : 512) : 0;
      if (size && map?.width !== size) bake(size);
      if (!size && map) release();
      uniforms.aperture.value.set(opening, size ? 1 / size : 0);
    },
    dispose() {
      renderer.domElement.removeEventListener('webglcontextlost', release);
      release();
      solid.dispose();
    },
  };
}

export const doorGLSL = /* glsl */ `
  uniform highp sampler2DShadow hallDepth;
  uniform vec2 aperture;
  varying vec4 vHall;
  vec2 hallLight(float facing) {
    if (aperture.x <= 0.0 || vHall.w <= 0.0) return vec2(0.);
    vec3 p = .5 + .5 * vHall.xyz / vHall.w;
    // The latch edge is fixed. Move the opposite edge as the door opens.
    vec2 uv = 1.2 * p.xy - .1;
    vec2 bounds = min(uv, vec2(aperture.x, 1.) - uv) * vec2(1., 1.86);
    float edge = min(bounds.x, bounds.y);
    if (edge < -.18 || p.z < 0. || p.z > 1.) return vec2(0.);
    float hallShadow = 1.;
    if (aperture.y > 0.) {
      float here = p.z - (.00085 + .0015 * (1. - facing));
      // Each hardware-filtered comparison covers four neighbours.
      // Keep the visible softness similar at both map resolutions.
      vec2 r = vec2(1., -1.) * (.0017 + .26 * aperture.y);
      hallShadow = .25 * (
        texture(hallDepth,vec3(p.xy + r.xx,here)) +
        texture(hallDepth,vec3(p.xy + r.xy,here)) +
        texture(hallDepth,vec3(p.xy + r.yx,here)) +
        texture(hallDepth,vec3(p.xy + r.yy,here)));
    }
    float energy = smoothstep(0.,.035,aperture.x);
    float beam = smoothstep(-.018,.018,edge) * (.22 + .78 * hallShadow);
    float spill = smoothstep(-.18, .03, edge) * (.45 + .55 * hallShadow);
    return vec2(beam,spill) * energy;
  }
`;
