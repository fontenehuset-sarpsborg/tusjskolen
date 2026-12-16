import { editable } from '../engine/materials/apply';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { classifyBlenderObject } from './blenderMapping';

export async function loadModel(url: string) {
  const manager = new T.LoadingManager();
  manager.setURLModifier((path) => {
    if (!/^(blob:|data:)/.test(path))
      throw Error('Eksporter med innebygde teksturer.');
    return path;
  });
  const { scene: model } = await new GLTFLoader(manager).loadAsync(url);
  model.updateMatrixWorld(true);
  const parts: Part[] = [];
  model.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return;
    let node: T.Object3D = mesh;
    while (!node.userData.name && node.parent && node.parent !== model)
      node = node.parent;
    const name: string = node.userData.name || mesh.name || 'Uten navn';
    const originals: T.Material[] = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];
    const materials = originals.map(editable);
    mesh.material = Array.isArray(mesh.material) ? materials : materials[0];
    mesh.receiveShadow = true;
    mesh.castShadow = !/^(Bakvegg|Vindusvegg|Gulv$)/.test(name);
    parts.push({
      name,
      mesh,
      materials,
      originals,
      category: classifyBlenderObject(name),
    });
  });
  return {
    model,
    parts,
    dispose() {
      const textures = new Set<T.Texture>();
      for (const { mesh, materials, originals } of parts) {
        mesh.geometry.dispose();
        for (const m of [...materials, ...originals]) {
          Object.values(m).forEach((t) => {
            if (t instanceof T.Texture) textures.add(t);
          });
          m.dispose();
        }
      }
      textures.forEach((t) => t.dispose());
    },
  };
}
export type Part = {
  name: string;
  mesh: T.Mesh;
  materials: T.Material[];
  originals: T.Material[];
  category: ReturnType<typeof classifyBlenderObject>;
};
