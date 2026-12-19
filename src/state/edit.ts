import { classifyBlenderObject } from '../scene/blenderMapping.ts';
import type {
  MeshOverride,
  ObjectSettings,
  SceneSettings,
  SceneObjectId,
} from '../scene/types';
import { preset } from '../engine/lighting/presets.ts';

export const colorOptions = [
  '#ad7ca6',
  '#d7a99f',
  '#6d91a4',
  '#8d9b79',
  '#c79d68',
  '#ccc3b3',
  '#698e7a',
  '#9e7e9c',
  '#f0d6a5',
  '#7a748e',
];
export const moods = ['Morgen', 'Dagslys', 'Skumring', 'Natt', 'Julelys'];
function random<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}
export function roll(locked: ObjectSettings['locked']) {
  return {
    ...(!locked.color && { color: random(colorOptions) }),
    ...(!locked.material && {
      material: random([
        'Bomull',
        'Fløyel',
        'Eik',
        'Messing',
        'Keramikk',
        'Pels',
        'Tekstilskjerm',
      ]),
    }),
    ...(!locked.difficulty && {
      difficulty: random(['Enkel', 'Klassisk', 'Avansert'] as const),
    }),
  };
}
export function editMesh(s: SceneSettings, name: string, patch: MeshOverride) {
  return {
    ...s,
    meshOverrides: {
      ...s.meshOverrides,
      [name]: { ...s.meshOverrides?.[name], ...patch },
    },
  };
}
export function editGroup(
  s: SceneSettings,
  id: SceneObjectId,
  patch: Partial<ObjectSettings>,
  rolling = false,
) {
  const meshOverrides = { ...s.meshOverrides };
  for (const [name, override] of Object.entries(meshOverrides)) {
    if (classifyBlenderObject(name) !== id) continue;
    const next = { ...override };
    if (rolling && override.locked) {
      // null preserves an unedited glTF slot, even when the group later has an override.
      if (next.color === undefined) next.color = s.colorOverrides?.[id] ?? null;
      if (next.material === undefined)
        next.material = s.materialOverrides?.[id] ?? null;
      next.difficulty ??= s.objects.find((o) => o.id === id)?.difficulty;
    } else {
      if (patch.color) delete next.color;
      if (patch.material) delete next.material;
      if (patch.difficulty) delete next.difficulty;
    }
    meshOverrides[name] = next;
  }
  return {
    ...s,
    meshOverrides,
    objects: s.objects.map((o) => (o.id === id ? { ...o, ...patch } : o)),
    colorOverrides: patch.color
      ? { ...s.colorOverrides, [id]: patch.color }
      : s.colorOverrides,
    materialOverrides: patch.material
      ? { ...s.materialOverrides, [id]: patch.material }
      : s.materialOverrides,
  };
}
export function rollScene(s: SceneSettings) {
  const mood = random(moods);
  const next = s.objects.reduce(
    (prev, o) =>
      o.locked.all ? prev : editGroup(prev, o.id, roll(o.locked), true),
    s,
  );
  return { ...next, mood, lights: preset(mood) };
}

export function rollMesh(s: SceneSettings, name: string) {
  const category = classifyBlenderObject(name);
  const locks = s.objects.find(o => o.id === category)?.locked;
  if (s.meshOverrides?.[name]?.locked || locks?.all) return s;
  const patch = roll(locks ?? {all:false, color:false, material:false, difficulty:false});
  return Object.keys(patch).length ? editMesh(s, name, patch) : s;
}
