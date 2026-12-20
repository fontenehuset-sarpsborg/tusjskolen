import type { HighlightStroke } from '../highlights/types';
import * as T from 'three';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { Part } from '../../scene/model';

export type MarkerSurface = {
  id: number;
  name: string;
  material: string;
  baseHex?: string;
  category: Part['category'];
};

export type MarkerCapture = {
  width: number;
  height: number;
  /** Unzoomed sRGB pixels, top row first. The DOM line art stays separate. */
  rgba: Uint8Array;
  /** Zero denotes background, otherwise look up surfaces[id - 1]. */
  ids: Uint32Array;
  surfaces: MarkerSurface[];
  /** Light arriving at the surface, including shadows, independent of its paint. */
  illumination?: Uint8Array;
  highlights?: Uint8Array;
  strokes?: HighlightStroke[];
  /** The bedroom shows the clear colour through the window, without a mesh. */
  windowSky?: boolean;
};

function flipRows(pixels: Uint8Array, stride: number) {
  const row = new Uint8Array(stride);
  for (let a = 0, b = pixels.length - stride; a < b; a += stride, b -= stride) {
    row.set(pixels.subarray(a, a + stride));
    pixels.copyWithin(a, b, b + stride);
    pixels.set(row, b);
  }
}

/** Capture immediately after a normal draw so the shadow maps and AO are current. */
export function captureMarkers(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.OrthographicCamera,
  parts: Part[],
  lightPass?: (enabled:boolean)=>void,
): MarkerCapture {
  const view = camera.clone();
  view.zoom = 1;
  view.clearViewOffset();
  const aspect = (view.right - view.left) / (view.top - view.bottom);
  const width = Math.max(1, Math.round(1024 * Math.min(1, aspect)));
  const height = Math.max(1, Math.round(1024 / Math.max(1, aspect)));
  const rgba = new Uint8Array(width * height * 4);
  const ids = new Uint32Array(width * height);
  const surfaces: MarkerSurface[] = [];
  const keys = new Map<string, number>();
  const masks: T.MeshBasicMaterial[] = [];
  const saved = new Map<T.Mesh, T.Mesh['material']>();
  const target = renderer.getRenderTarget();
  const face = renderer.getActiveCubeFace();
  const mip = renderer.getActiveMipmapLevel();
  const { autoUpdate, needsUpdate } = renderer.shadowMap;
  const background = scene.background;
  const skyTransform = background instanceof T.Texture ? background.matrix.clone() : null;
  const floatBuffer = renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float');
  const hdr = new T.WebGLRenderTarget(width, height, {
    type: floatBuffer ? T.HalfFloatType : T.UnsignedByteType,
  });
  const bytes = new T.WebGLRenderTarget(width, height);
  const output = new OutputPass();
  try {
    renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false;
    // The guide samples the full sheet, even if the atelier is panned.
    if (background instanceof T.Texture) background.matrix.identity();
    renderer.setRenderTarget(hdr);
    lightPass?.(true);
    try { renderer.render(scene, view); }
    finally { lightPass?.(false); }
    // Ordinary render targets are linear. Apply the selected display exposure and
    // display transform as the canvas, once, before reading colour samples.
    output.render(renderer, bytes, hdr, 0, false);
    renderer.readRenderTargetPixels(bytes, 0, 0, width, height, rgba);
    flipRows(rgba, width * 4);

    // Keep the actual geometry, layers, groups and cutaway. Unlit, single-
    // sample RGB encodes exact IDs, never blended across object boundaries.
    scene.background = new T.Color(0);
    for (const { name, mesh, category, originals, materials } of parts) {
      if (!mesh.visible) continue;
      const slots = materials.map((slot, i) => {
        const material = originals[i].name;
        const key = JSON.stringify([name, material || originals[i].id]);
        let id = keys.get(key);
        if (!id) {
          id = surfaces.length + 1;
          keys.set(key, id);
          const baseHex = slot instanceof T.MeshStandardMaterial ? '#'+slot.color.getHexString() : undefined;
          surfaces.push({ id, name, material, category, baseHex });
        }
        const mask = new T.MeshBasicMaterial({
          color: new T.Color().setHex(id, T.LinearSRGBColorSpace),
          side: slot.side, visible: slot.visible, blending: T.NoBlending,
          fog: false, toneMapped: false,
        });
        masks.push(mask);
        return mask;
      });
      saved.set(mesh, mesh.material);
      mesh.material = Array.isArray(mesh.material) ? slots : slots[0];
    }
    renderer.setRenderTarget(bytes);
    renderer.render(scene, view);
    const pixels = new Uint8Array(ids.buffer);
    renderer.readRenderTargetPixels(bytes, 0, 0, width, height, pixels);
    flipRows(pixels, width * 4);
    // Three clears the sky directly in display space, without tone mapping.
    const sky = background instanceof T.Color ? background.getHex(renderer.outputColorSpace) : null;
    for (let i = 0, p = 0; i < ids.length; i++, p += 4) {
      ids[i] = (pixels[p] << 16) | (pixels[p + 1] << 8) | pixels[p + 2];
      if (!ids[i] && sky !== null) {
        rgba[p] = sky >> 16;
        rgba[p + 1] = (sky >> 8) & 255;
        rgba[p + 2] = sky & 255;
      }
    }
    // Only the offscreen colour pass writes light to alpha. Restore opaque
    // coverage for the paper preview; the regular WebGL frame is unchanged.
    const illumination = lightPass ? new Uint8Array(ids.length) : undefined;
    if (illumination) for (let i=0; i<ids.length; i++) {
      illumination[i]=rgba[4*i+3];
      rgba[4*i+3]=255;
    }
    return { width, height, rgba, ids, surfaces, illumination };
  } finally {
    if (skyTransform && background instanceof T.Texture) background.matrix.copy(skyTransform);
    for (const [mesh, material] of saved) mesh.material = material;
    scene.background = background;
    renderer.shadowMap.autoUpdate = autoUpdate;
    renderer.shadowMap.needsUpdate = needsUpdate;
    renderer.setRenderTarget(target, face, mip);
    for (const mask of masks) mask.dispose();
    output.dispose();
    bytes.dispose();
    hdr.dispose();
  }
}
