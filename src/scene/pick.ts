import * as T from 'three';
import type { Part } from './model';
export function pick(
  e: MouseEvent,
  canvas: HTMLCanvasElement,
  camera: T.OrthographicCamera,
  parts: Part[],
) {
  const r = canvas.getBoundingClientRect(),
    ray = new T.Raycaster();
  const point = new T.Vector2(
    (2 * (e.clientX - r.left)) / r.width - 1,
    1 - (2 * (e.clientY - r.top)) / r.height,
  );
  ray.setFromCamera(point, camera);
  ray.near = camera.near;
  ray.far = camera.far;
  const [hit] = ray.intersectObjects(
    parts.filter((p) => p.mesh.visible).map((p) => p.mesh),
    false,
  );
  const part = parts.find((p) => p.mesh === hit?.object);
  if (!part) return;
  return describe(part);
}

export function describe(part: Part) {
  const mat = part.originals[0];
  return {
    name: part.name,
    category: part.category,
    originalColor:
      mat instanceof T.MeshStandardMaterial
        ? '#' + mat.color.getHexString()
        : '#999999',
    originalMaterial: mat.name,
  };
}
