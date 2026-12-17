import * as T from 'three';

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
  if (
    ['Hode', 'Hodegavl', 'Nattbord', 'Vindussprosse', 'Bakvegg'].every((name) =>
      model.getObjectByName(name),
    )
  ) {
    const x = 3.6571450233459473,
      y = 3.466073481598869;
    const camera = new T.OrthographicCamera(-x, x, y, -y, 0.1, 1000);
    camera.name = 'Illustrasjon';
    camera.position.set(
      7.358891487121582,
      4.958309173583984,
      6.925790786743164,
    );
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
) {
  camera.zoom = zoom;
  camera.updateProjectionMatrix();
  root.style.aspectRatio = String(
    (camera.right - camera.left) / (camera.top - camera.bottom),
  );
  root.style.setProperty('--zoom', String(zoom));
}

export const cutaway =
  /^(Himling|Dørvegg|Frontvegg|Dørblad|Dørskilt|Dørvrider|Hengseltapp)(?:\.\d+)?$/i;
