import * as T from 'three';
import type { Part } from '../../scene/model';
import type { SceneSettings } from '../../scene/types';
import { materialLibrary } from './library';

export function editable(m: T.Material) {
  if (
    !(m instanceof T.MeshStandardMaterial) ||
    m instanceof T.MeshPhysicalMaterial
  )
    return m.clone();
  const copy = new T.MeshPhysicalMaterial();
  T.MeshStandardMaterial.prototype.copy.call(copy, m);
  copy.defines = { STANDARD: '', PHYSICAL: '' };
  return copy;
}

// roughness, metallic response, cloth sheen, clear coat
function response(name: string): number[] {
  switch (name) {
    case 'Fløyel':
      return [0.66, 0, 0.95, 0];
    case 'Pels':
      return [0.99, 0, 0.64, 0];
    case 'Tekstilskjerm':
      return [0.72, 0, 0.32, 0];
    case 'Messing':
      return [0.26, 0.82, 0, 0.18];
    case 'Keramikk':
      return [0.19, 0, 0, 0.85];
    case 'Bomull':
      return [0.91, 0, 0.12, 0];
  }
  if (materialLibrary.Tre.some((v) => v === name)) return [0.52, 0.02, 0, 0.15];
  if (materialLibrary.Metall.some((v) => v === name))
    return [0.32, 0.8, 0, 0.1];
  if (materialLibrary.Tekstil.some((v) => v === name)) return [0.8, 0, 0.25, 0];
  return [0.75, 0, 0, 0];
}
export function applyMaterials(parts: Part[], s: SceneSettings) {
  for (const { name, mesh, materials, category, originals } of parts) {
    const edit = s.meshOverrides?.[name];
    const color =
      edit?.color !== undefined
        ? edit.color
        : category && s.colorOverrides?.[category];
    const kind =
      edit?.material !== undefined
        ? edit.material
        : category && s.materialOverrides?.[category];
    materials.forEach((m, i) => {
      const base = originals[i];
      if (!(
        m instanceof T.MeshPhysicalMaterial &&
        base instanceof T.MeshStandardMaterial
      ))
        return;
      if (color) m.color.set(color);
      else m.color.copy(base.color);
      if (mesh.userData.finish === kind) return;
      const physical = base instanceof T.MeshPhysicalMaterial ? base : null;
      const [rough, metal, sheen, coat] = kind
        ? response(kind)
        : [
            base.roughness,
            base.metalness,
            physical?.sheen ?? 0,
            physical?.clearcoat ?? 0,
          ];
      m.roughness = rough;
      m.metalness = metal;
      m.sheen = sheen;
      m.clearcoat = coat;
      m.sheenColor.set(kind ? 0xffeedf : (physical?.sheenColor ?? 0xffffff));
      m.sheenRoughness = kind
        ? kind === 'Fløyel'
          ? 0.38
          : 0.85
        : (physical?.sheenRoughness ?? 1);
      m.clearcoatRoughness = kind ? 0.19 : (physical?.clearcoatRoughness ?? 0);
      m.needsUpdate = true;
    });
    mesh.userData.finish = kind;
  }
}
