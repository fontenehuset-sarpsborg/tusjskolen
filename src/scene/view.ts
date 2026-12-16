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
