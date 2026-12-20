import { validChallenge, validRecent } from '../engine/markers/challenge.ts';
import { shotKinds } from '../engine/lighting/shots.ts';
import { normalizeInk } from '../engine/markers/ink.ts';
import { preset, styles } from '../engine/lighting/presets.ts';
import type { SceneSettings } from '../scene/types';
import { defaultScene } from '../scene/defaults.ts';
import { validMarkerLimit } from './sceneFile.ts';
export const STORAGE_KEY = 'tusjskolen-v01';
function parseScene(raw: string | null): SceneSettings {
  try {
    if (!raw) return defaultScene;
    const parsed = JSON.parse(raw) as Partial<SceneSettings>;
    if (!Array.isArray(parsed.objects)) return defaultScene;
    if (parsed.shot && !shotKinds.includes(parsed.shot)) delete parsed.shot;
    if (!validChallenge(parsed.challenge)) delete parsed.challenge;
    if (!validRecent(parsed.recentStudies)) delete parsed.recentStudies;
    if (parsed.markerMethod!=='layers' && parsed.markerMethod!=='nearest') delete parsed.markerMethod;
    if (!validMarkerLimit(parsed.markerLimit)) delete parsed.markerLimit;
    if (parsed.whiteWidth!==.4 && parsed.whiteWidth!==.7) delete parsed.whiteWidth;
    if (parsed.white && !['Auto','På','Av'].includes(parsed.white)) delete parsed.white;
    // The dice can read the room immediately after reload. Recover missing
    // fields in an older or incomplete save without discarding valid locks.
    const lights=preset(parsed.mood ?? defaultScene.mood);
    for (const key of Object.keys(lights) as (keyof typeof lights)[]) {
      const src={...lights[key],...parsed.lights?.[key]};
      lights[key]=src;
      if (src?.tint!==undefined && !/^#[\da-f]{6}$/i.test(src.tint)) delete src.tint;
    }
    return {
      ...defaultScene,
      ...parsed,
      lights,
      line: {...defaultScene.line,...parsed.line},
      stil: parsed.stil && styles.includes(parsed.stil) ? parsed.stil : defaultScene.stil,
      door: typeof parsed.door === 'number' && parsed.door >= 0 && parsed.door <= 100
        ? parsed.door : defaultScene.door,
      ink: normalizeInk(parsed.ink),
      objects: defaultScene.objects.map(o=>{
        const item=parsed.objects?.find(old=>old?.id===o.id);
        return item ? {...o,...item,locked:{...o.locked,...item.locked}} : o;
      }),
    };
  } catch {
    return defaultScene;
  }
}

export function loadScene(): SceneSettings {
  try {
    return parseScene(localStorage.getItem(STORAGE_KEY));
  } catch {
    return defaultScene;
  }
}
// Apply only this tab's edits to the latest persisted snapshot. The objects
// array always has the same order after loadScene normalises by category id.
function rebase(base: unknown, local: unknown, latest: unknown): unknown {
  if (base === local) return latest;
  if (!local || typeof local !== 'object') return local;
  if (Array.isArray(local)) {
    const old = Array.isArray(base) ? base : [];
    const current = Array.isArray(latest) ? latest : [];
    return local.map((item, i) => rebase(old[i], item, current[i]));
  }
  const old = (base ?? {}) as Record<string, unknown>;
  const values = local as Record<string, unknown>;
  // Mesh names are supplied by the model, including possible prototype keys.
  const result = Object.assign(Object.create(null), latest) as Record<string, unknown>;
  for (const key of Object.keys(old)) {
    if (!Object.hasOwn(values, key)) delete result[key];
  }
  for (const key of Object.keys(values)) {
    if (old[key] !== values[key]) {
      result[key] = rebase(old[key], values[key], result[key]);
    }
  }
  return result;
}

export function saveScene(scene: SceneSettings, base: SceneSettings): SceneSettings {
  // The caller keeps the last *successful* base on quota or permission errors.
  // A storage event may still be queued when this tab starts writing.
  const previous = localStorage.getItem(STORAGE_KEY);
  const next = previous === JSON.stringify(base)
    ? scene : rebase(base, scene, parseScene(previous)) as SceneSettings;
  const raw = JSON.stringify(next);
  if (raw !== previous) localStorage.setItem(STORAGE_KEY, raw);
  if (next === scene) return scene;
  // The selected object stays local, even when the other tab changes focus.
  const synced = { ...next, selected: scene.selected };
  if (JSON.stringify(synced) !== JSON.stringify(scene)) return synced;
  return scene;
}
