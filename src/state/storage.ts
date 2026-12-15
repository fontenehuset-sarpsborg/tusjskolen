import type { SceneSettings } from '../scene/types';
import { defaultScene } from '../scene/defaults';
const STORAGE_KEY = 'tusjskolen-v01';
export function loadScene(): SceneSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultScene;
    const parsed = JSON.parse(raw) as Partial<SceneSettings>;
    if (!Array.isArray(parsed.objects)) return defaultScene;
    return { ...defaultScene, ...parsed };
  } catch { return defaultScene; }
}
export function saveScene(scene: SceneSettings): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(scene)); } catch { /* Local storage may be disabled. */ }
}
