import type { Illustration } from './illustration';
import * as T from 'three';

// Texture coordinates are absent on most Blender parts. Measure the local
// surface in fractions of the unzoomed camera width. Neither panning nor
// unit conversion can then make the fabric slide or change thread density.
export const weave = 1, nap = 2, grain = 3, velvet = 4;

const shader = (hasInk:boolean) => /* glsl */ `
  if ( surfacePattern.x > 0.0 ) {
    vec3 p = vSurfacePoint.xyz;
    float height;
    float visibility;
    if (surfacePattern.x == 3.0) {
      // A cut across growth rings. The trunk runs along local X and the
      // centre is offset so the top and front faces both show grain.
      float ring = length(p.yz + vec2(0.31, 0.42))
        + 0.003 * sin(p.x * 29.0 + p.z * 13.0)
        + 0.001 * sin(p.x * 57.0 + p.y * 31.0);
      float radius = ring * surfacePattern.y;
      float phase = radius + 0.33 * sin(radius * 1.63 + sin(p.x * 19.0));
      phase += 0.47 * cos(radius * 0.86 - p.x * 17.0);
      visibility = 1.0 - smoothstep(0.14, 0.45, fwidth(phase));
      float spring = cos(phase * 6.2831853);
      height = 0.38 - pow(0.5 + 0.5 * spring, 2.0);
    } else {
      // Warp and weft run across the three principal planes. Brushed pile
      // instead follows one direction with slightly curved, tapering tips.
      vec2 thread = (p.xy + vec2(0.48, -0.83) * p.z) * surfacePattern.y;
      if (surfacePattern.x != 1.0) {
        float strand = thread.x + 0.4 * sin(thread.y * 0.72 + thread.x * 0.54);
        strand += 0.18 * cos(thread.y * 0.92 + thread.x * 3.5);
        // Curved cheeks turn a single projected strand into concentric
        // rings. Include the full 3D pixel footprint at such tangencies.
        float footprint = length(fwidth(p)) * surfacePattern.y;
        visibility = 1.0 - smoothstep(0.16, 0.39, max(footprint, fwidth(strand)));
        height = sin(strand * 6.2831853) * cos(thread.y * 1.64 - thread.x * 2.19);
        // Short velvet pile absorbs most when viewed head-on. The built-in
        // sheen lobe then supplies the characteristic soft grazing highlights.
        if (surfacePattern.x == 4.0) diffuseColor.rgb *= 1.0 - 0.28 * abs(normal.z);
      } else {
        vec2 width = fwidth(thread);
        visibility = 1.0 - smoothstep(0.19, 0.47, max(width.x, width.y));
        vec2 yarn = cos(thread * 6.2831853);
        height = 0.42 * (yarn.x + yarn.y) + 0.16 * yarn.x * yarn.y;
      }
    }
    // Fade subpixel threads before they alias. Vary diffuse reflection and
    // gloss on the same pattern, leaving the stored colour and maps intact.
    // Reduce the weave beneath ink to prevent moiré at high zoom.
    float relief = height * visibility * surfacePattern.z${hasInk ? ' * (wash.x > .5 ? .16 : 1.)' : ''};
    diffuseColor.rgb *= 1.0 + relief;
    roughnessFactor = clamp(roughnessFactor - 0.4 * relief, 0.04, 1.0);
    if (vSurfacePoint.w >= 0.0) totalEmissiveRadiance *= 1.0 - 0.52 * relief;
  }
  if (vSurfacePoint.w >= 0.0) {
    // The bulb sits below the shade centre. Leave the top edge darker.
    float offset = vSurfacePoint.w - 0.36;
    totalEmissiveRadiance *= 0.57 + 0.66 * exp(-10.0 * offset * offset);
  }
`;

// Project object-space vertices onto the normalised height of the shade.
// Compute this just once, after the static model has its world transforms.
function shadeHeight(mesh: T.Mesh, name: string) {
  const axis = new T.Vector4(0, 0, 0, -1);
  if (!/^(Vegg)?[Ll]ampeskjerm(?:\.\d+)?$/.test(name)) return axis;
  const geometry = mesh.geometry;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const box = geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld);
  const height = box.max.y - box.min.y;
  if (height <= 0) return axis;
  const m = mesh.matrixWorld.elements;
  return axis.set(m[1], m[5], m[9], m[13] - box.min.y).divideScalar(height);
}

// Each editable glTF slot shares the same program across finishes.
// No generated textures or extra UV sets, including when a mesh uses AO.
export function installDetail(m: T.MeshPhysicalMaterial, mesh: T.Mesh, name: string, art?: Illustration) {
  const shade = shadeHeight(mesh, name);
  const pattern = new T.Vector4(0, 0, 0, 1);
  m.onBeforeCompile = (program) => {
    program.uniforms.surfacePattern = { value: pattern };
    program.uniforms.surfaceShade = { value: shade };
    const header = 'uniform vec4 surfacePattern; uniform vec4 surfaceShade; varying vec4 vSurfacePoint;\n';
    program.vertexShader = header + program.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vSurfacePoint.xyz = position * vec3(
        length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)
      ) * surfacePattern.w;
      vSurfacePoint.w = dot(surfaceShade, vec4(position, 1.0));`,
    );
    program.fragmentShader = header + program.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n' + shader(!!art),
    );
    art?.install(program);
  };
  m.customProgramCacheKey = () => art ? 'tusjskolen-ink-1' : 'tusjskolen-surface-1';
  return pattern;
}
