import * as T from 'three';

// GLTFLoader sanitizes node names, but preserves Blender's spelling in userData.
export function bedroomAnchors(model: T.Group) {
  const landmarks = new Set(['Hode','Hodegavl','Nattbord','Vindussprosse','Bakvegg']);
  const found = new Map<string,T.Object3D>();
  model.traverse(node => {
    const name = node.userData.name || node.name;
    const base = name.replace(/\.?\d{3}$/, '');
    if (landmarks.has(base) && (!found.has(base) || base === name)) found.set(base,node);
  });
  return found;
}

export function illustrationCamera(model: T.Group) {
  const cameras: T.OrthographicCamera[] = [];
  model.traverse((o) => {
    if (o instanceof T.OrthographicCamera) cameras.push(o);
  });
  const source =
    cameras.find((c) =>
      /^Illustrasjon(?:\.\d+)?$/i.test(c.userData.name || c.name),
    ) ?? cameras[0];
  if (source) {
    const camera = source.clone();
    source.getWorldPosition(camera.position);
    source.getWorldQuaternion(camera.quaternion);
    camera.scale.setScalar(1);
    return camera;
  }
  // V7 omitted cameras. Its bedroom uses the V6 illustration coordinates.
  // A bounding box would also include off-stage Blender construction meshes.
  const anchors = bedroomAnchors(model);
  if (anchors.size >= 4) {
    // Only apply a unit conversion if a second independent landmark agrees.
    const head = anchors.get('Hode')?.getWorldPosition(new T.Vector3());
    const table = anchors.get('Nattbord')?.getWorldPosition(new T.Vector3());
    const board = anchors.get('Hodegavl')?.getWorldPosition(new T.Vector3());
    const origin = new T.Vector3(3.8202925,1.7511222,3.4478023);
    const offset = new T.Vector3();
    let scale = 1;
    if (head && table && board) {
      const units = table.distanceTo(head) / origin.distanceTo(new T.Vector3(7.2217484,1.0535,3.5223882));
      const check = board.distanceTo(head) / origin.distanceTo(new T.Vector3(3.5594072,1.6631076,2.7624998));
      if (units > 0 && Math.abs(check/units - 1) < 0.001) {
        scale = units;
        offset.copy(head).addScaledVector(origin,-scale);
      }
    }
    const x = 3.6571450233459473*scale, y = 3.466073481598869*scale;
    const camera = new T.OrthographicCamera(-x, x, y, -y, 0.1*scale, 1000*scale);
    camera.name = 'Illustrasjon';
    camera.position.set(
      7.358891487121582,
      4.958309173583984,
      6.925790786743164,
    );
    camera.position.multiplyScalar(scale).add(offset);
    camera.quaternion
      .set(
        -0.27781590819358826,
        0.3649716377258301,
        0.11507511883974075,
        0.8811196088790894,
      )
      .normalize();
    return camera;
  }
  const box = new T.Box3().setFromObject(model),
    center = box.getCenter(new T.Vector3());
  const r = box.getSize(new T.Vector3()).length() / 2 || 1;
  const camera = new T.OrthographicCamera(-r, r, r, -r, 0.001, r * 8);
  camera.position.copy(center).addScalar(2 * r);
  camera.lookAt(center);
  camera.name = 'Reservekamera';
  return camera;
}

export function layout(
  camera: T.OrthographicCamera,
  root: HTMLElement,
  zoom: number,
  panX = 0,
  panY = 0,
) {
  camera.zoom = zoom;
  // Move the frustum opposite the visible image. Raycaster uses this same projection.
  camera.setViewOffset(1, 1, -panX, -panY, 1, 1);
  root.style.setProperty('--pan-x', panX * 100 + '%');
  root.style.setProperty('--pan-y', panY * 100 + '%');
  root.style.aspectRatio = String(
    (camera.right - camera.left) / (camera.top - camera.bottom),
  );
  root.style.setProperty('--zoom', String(zoom));
}

export const cutaway =
  /^(Himling|Dørvegg|Frontvegg|Dørblad|Dørskilt|Dørvrider|Hengseltapp)(?:\.\d+)?$/i;
