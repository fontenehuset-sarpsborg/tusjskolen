import type { Illustration } from './illustration';
import * as T from 'three';
import type { Part } from '../../scene/model';
import type { SceneSettings } from '../../scene/types';
import { materialLibrary } from './library.ts';
import { grain, installDetail, nap, velvet, weave } from './detail.ts';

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

type Finish = {
  roughness: number;
  metalness?: number;
  sheen?: number;
  sheenRoughness?: number;
  coat?: number;
  coatRoughness?: number;
  // Pattern, repeats across the reference frame, maximum linear contrast.
  detail?: [number, number, number];
};

const finishes: Record<string, Finish> = {
  Bomull: { roughness: 0.91, sheen: 0.16, detail: [weave, 178, 0.13] },
  Lin: { roughness: 0.84, sheen: 0.12, detail: [weave, 143, 0.17] },
  Tekstilskjerm: { roughness: 0.78, sheen: 0.24, detail: [weave, 137, 0.23] },
  Fløyel: { roughness: 0.72, sheen: 0.93, sheenRoughness: 0.34, detail: [velvet, 210, 0.09] },
  Silke: { roughness: 0.38, sheen: 0.44, sheenRoughness: 0.45 },
  Pels: { roughness: 0.98, sheen: 0.64, sheenRoughness: 0.7, detail: [nap, 218, 0.085] },
  Ull: { roughness: 0.97, sheen: 0.33, detail: [weave, 114, 0.16] },
  Messing: { roughness: 0.29, metalness: 0.87, coat: 0.12, coatRoughness: 0.3 },
  Keramikk: { roughness: 0.25, coat: 0.83, coatRoughness: 0.16 },
  'Malt tre': { roughness: 0.51, coat: 0.23, detail: [grain, 90, 0.13] },
  'Lakkert tre': { roughness: 0.39, coat: 0.5, detail: [grain, 99, 0.11] },
  Valnøtt: { roughness: 0.43, coat: 0.26, detail: [grain, 89, 0.31] },
  Blader: { roughness: 0.55, coat: 0.12, coatRoughness: 0.41 },
};

function finishFor(name: string): Finish {
  if (Object.hasOwn(finishes, name)) return finishes[name];
  if (materialLibrary.Tre.some((v) => v === name))
    return { roughness: 0.54, coat: 0.09, detail: [grain, 76, 0.28] };
  if (materialLibrary.Metall.some((v) => v === name))
    return { roughness: 0.32, metalness: 0.8, coat: 0.1 };
  if (materialLibrary.Tekstil.some((v) => v === name))
    return { roughness: 0.8, sheen: 0.25, detail: [weave, 170, 0.1] };
  return { roughness: 0.75 };
}

const aliases: Record<string, string> = {
  Lakk: 'Lakkert tre', List: 'Malt tre', Ask: 'Bjørk', Papir: 'Tekstilskjerm',
  Pute: 'Fløyel', Tøffel: 'Pels', Kant: 'Bomull', Blad: 'Blader',
};

// Enrich recognised plain bedroom slots only. Keep authored textures,
// extension materials and unrelated glTF imports exactly as supplied.
function originalFinish(part: Part, base: T.MeshStandardMaterial) {
  if (!part.category || base instanceof T.MeshPhysicalMaterial || base.map ||
      base.roughnessMap || base.metalnessMap || base.normalMap || base.bumpMap)
    return;
  const name = base.name.replace(/\.\d{3}$/, '');
  if (part.name === 'Jord' && name === 'Eik') return;
  if (Object.hasOwn(aliases, name)) return finishFor(aliases[name]);
  if (Object.hasOwn(finishes, name) || name === 'Eik') return finishFor(name);
}

const slots = new WeakMap<T.MeshPhysicalMaterial, {
  kind?: string | null;
  pattern: T.Vector4;
}>();

export function applyMaterials(parts: Part[], s: SceneSettings, frameWidth = 7.3, art?: Illustration) {
  for (const part of parts) {
    const { name, materials, category, originals } = part;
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
      if (!(m instanceof T.MeshPhysicalMaterial && base instanceof T.MeshStandardMaterial))
        return;
      if (color) m.color.set(color);
      else m.color.copy(base.color);
      let slot = slots.get(m);
      if (slot && slot.kind === kind) return;
      if (!slot) {
        slot = { pattern: installDetail(m, part.mesh, name, art) };
        slots.set(m, slot);
      }
      slot.kind = kind;
      const physical = base instanceof T.MeshPhysicalMaterial ? base : null;
      const finish = kind ? finishFor(kind) : originalFinish(part, base);
      // The V10 flower centre borrows the brass slot for its ochre colour.
      // Use matte pollen at rest. Explicit choices still include real brass.
      const pollen = !kind && name === 'Blomst.003' && base.name === 'Messing' && !!finish;
      m.roughness = pollen ? 0.96 : kind && finish ? finish.roughness : base.roughness;
      m.metalness = pollen ? 0 : kind ? (finish?.metalness ?? 0) : base.metalness;
      m.sheen = finish ? (finish.sheen ?? 0) : (physical?.sheen ?? 0);
      m.sheenColor.set(finish ? 0xffecd8 : (physical?.sheenColor ?? 0xffffff));
      m.sheenRoughness = finish ? (finish.sheenRoughness ?? 0.85) : (physical?.sheenRoughness ?? 1);
      m.clearcoat = pollen ? 0 : finish ? (finish.coat ?? 0) : (physical?.clearcoat ?? 0);
      m.clearcoatRoughness = finish ? (finish.coatRoughness ?? 0.24) : (physical?.clearcoatRoughness ?? 0);
      const [mode, count, strength] = finish?.detail ?? [0, 0, 0];
      const contrast = !kind && mode === grain ? strength * 0.64 : strength;
      slot.pattern.set(mode, count, contrast, 1 / Math.max(frameWidth, 1e-6));
      m.needsUpdate = true;
    });
  }
}
