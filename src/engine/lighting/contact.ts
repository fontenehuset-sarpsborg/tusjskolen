import * as T from 'three';
import type { Part } from '../../scene/model';

// The illustration is static in world space. Project once in the uncropped
// camera, so the cached contact map survives zoom, pan and colour changes.
export function setupContact(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  parts: Part[],
  camera: T.OrthographicCamera,
) {
  const view = camera.clone();
  view.clearViewOffset();
  view.zoom = 1;
  view.updateProjectionMatrix();
  view.updateMatrixWorld(true);
  const span = view.right - view.left;
  const aspect = span / (view.top - view.bottom);
  const targets: T.MeshStandardMaterial[] = [];
  const shared = new Map<T.BufferGeometry, number>();
  for (const { mesh } of parts)
    shared.set(mesh.geometry, (shared.get(mesh.geometry) ?? 0) + 1);
  const projection = new T.Matrix4().multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse);
  const p = new T.Vector3();
  for (const { mesh, materials } of parts) {
    const g = mesh.geometry;
    // Never overwrite a glTF channel or project one instance onto another.
    if (g.hasAttribute('uv2') || shared.get(g) !== 1 || mesh instanceof T.SkinnedMesh || mesh instanceof T.InstancedMesh) continue;
    const slots = materials.filter((m): m is T.MeshStandardMaterial =>
      m instanceof T.MeshStandardMaterial && !m.aoMap && !m.transparent);
    if (!slots.length) continue;
    const pos = g.getAttribute('position');
    const uv = new T.BufferAttribute(new Float32Array(pos.count * 2), 2);
    const mvp = projection.clone().multiply(mesh.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(mvp);
      uv.setXY(i, p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
    }
    g.setAttribute('uv2', uv);
    targets.push(...slots);
  }

  // Estimate the local horizon around each visible surface. Orthographic
  // depth is linear, so all distances here are fractions of the image width.
  const normals = new T.MeshNormalMaterial({ side: T.DoubleSide });
  const shader = new T.ShaderMaterial({
    uniforms: {
      normals: { value: null },
      depths: { value: null },
      range: { value: (view.far - view.near) / span },
      aspect: { value: aspect },
    },
    vertexShader: /* glsl */`
      varying vec2 coord;
      void main() { coord = uv; gl_Position = vec4(position.xy, 0., 1.); }
    `,
    fragmentShader: /* glsl */`
      varying vec2 coord;
      uniform sampler2D normals, depths;
      uniform float range, aspect;
      void main() {
        float here = texture2D(depths, coord).r;
        if (here >= 1.) { gl_FragColor = vec4(1.); return; }
        vec3 n = normalize(texture2D(normals, coord).xyz * 2. - 1.);
        float covered = 0.;
        // Interleave the sampling angles over a 4 x 4 cell to avoid
        // projecting identical spokes and distances onto flat walls.
        vec2 cell = mod(floor(gl_FragCoord.xy), 4.);
        float angle = (cell.x + 4. * cell.y) * .049087385;
        vec2 ray = vec2(cos(angle), sin(angle));
        for (int i = 0; i < 8; i++) {
          float horizon = 0.;
          float radius = .0021 + .0018 * fract(dot(cell, vec2(.375, .6875)) + float(i) * .618);
          for (int j = 0; j < 6; j++) {
            vec2 delta = ray * radius;
            float z = texture2D(depths, coord + delta * vec2(1., aspect)).r;
            vec3 diff = vec3(delta, (here - z) * range);
            float len = length(diff);
            float facing = max(0., dot(n, diff) / len - .055);
            horizon = max(horizon, facing * (1. - smoothstep(.01, .155, len)));
            radius *= 2.02;
          }
          covered += horizon;
          ray = mat2(.7071068, .7071068, -.7071068, .7071068) * ray;
        }
        gl_FragColor = vec4(vec3(max(.08, 1. - covered * .26)), 1.);
      }
    `,
    depthTest: false, depthWrite: false,
  });
  // Average interleaved samples on the same surface. A depth gate keeps
  // the blanket's shadow off the rabbit and the window clear of dark halos.
  const smooth = new T.ShaderMaterial({
    uniforms: {
      raw: { value: null }, depths: shader.uniforms.depths,
      range: shader.uniforms.range, stepSize: { value: new T.Vector2() },
    },
    vertexShader: shader.vertexShader,
    fragmentShader: /* glsl */`
      varying vec2 coord;
      uniform sampler2D raw, depths;
      uniform float range;
      uniform vec2 stepSize;
      void main() {
        float z = texture2D(depths, coord).r;
        float sum = 0., weights = 0.;
        for (int x = -2; x <= 2; x++) {
          for (int y = -2; y <= 2; y++) {
            vec2 shift = vec2(float(x), float(y));
            vec2 uv = coord + stepSize * shift;
            float dz = (texture2D(depths, uv).r - z) * range;
            float weight = (1. - smoothstep(.003, .018, abs(dz))) / (1. + .24 * dot(shift, shift));
            sum += weight * texture2D(raw, uv).r;
            weights += weight;
          }
        }
        gl_FragColor = vec4(vec3(sum / weights), 1.);
      }
    `,
    depthTest: false, depthWrite: false,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), shader);
  plane.frustumCulled = false;
  const quad = new T.Scene();
  quad.add(plane);
  const map = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  map.texture.channel = 2;
  let dirty = true;
  const invalidate = () => { map.dispose(); dirty = true; };
  renderer.domElement.addEventListener('webglcontextlost', invalidate);

  function bake(width: number) {
    const height = Math.min(renderer.capabilities.maxTextureSize, Math.max(1, Math.round(width / aspect)));
    const raw = new T.WebGLRenderTarget(width, height, { depthBuffer: false });
    const depth = new T.WebGLRenderTarget(width, height, {
      depthTexture: new T.DepthTexture(width, height, T.UnsignedIntType),
    });
    const override = scene.overrideMaterial;
    const active = renderer.getRenderTarget();
    const shadows = renderer.shadowMap.enabled;
    try {
      renderer.shadowMap.enabled = false;
      scene.overrideMaterial = normals;
      renderer.setRenderTarget(depth);
      renderer.render(scene, view);
      shader.uniforms.normals.value = depth.texture;
      shader.uniforms.depths.value = depth.depthTexture;
      plane.material = shader;
      renderer.setRenderTarget(raw);
      renderer.render(quad, view);
      smooth.uniforms.raw.value = raw.texture;
      smooth.uniforms.stepSize.value.set(1 / width, 1 / height);
      plane.material = smooth;
      map.setSize(width, height);
      renderer.setRenderTarget(map);
      renderer.render(quad, view);
      dirty = false;
    } finally {
      scene.overrideMaterial = override;
      renderer.shadowMap.enabled = shadows;
      renderer.setRenderTarget(active);
      shader.uniforms.normals.value = shader.uniforms.depths.value = null;
      smooth.uniforms.raw.value = null;
      raw.dispose();
      depth.dispose();
    }
  }
  return {
    apply(strength: number, high: boolean) {
      const width = high ? 1536 : 896;
      if (targets.length && strength > 0 && (dirty || width !== map.width)) bake(width);
      for (const m of targets) {
        if (!m.aoMap && !dirty) {
          m.aoMap = map.texture;
          m.needsUpdate = true;
        }
        m.aoMapIntensity = strength;
      }
    },
    dispose() {
      renderer.domElement.removeEventListener('webglcontextlost', invalidate);
      for (const m of targets) if (m.aoMap === map.texture) m.aoMap = null;
      map.dispose();
      normals.dispose();
      plane.geometry.dispose();
      shader.dispose();
      smooth.dispose();
    },
  };
}
