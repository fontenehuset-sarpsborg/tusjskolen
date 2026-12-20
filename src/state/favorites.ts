import { readSceneFile } from './sceneFile.ts';
import { legacyLook, styles } from '../engine/lighting/presets.ts';
import type { SceneSettings } from '../scene/types';

export const favoritePrefix = 'tusjskolen-favorite-v1-';

export function favoriteSettings(scene: SceneSettings) {
  const {line,alignments,illustration,selected,...settings} = scene;
  return settings;
}
type Settings = ReturnType<typeof favoriteSettings>;
// Optional keys can be added in a different order by a roll, import or reload.
export function favoriteSignature(settings: Settings) {
  const entries=Object.entries(settings).sort(([a],[b])=>a<b ? -1 : a>b ? 1 : 0);
  return JSON.stringify(Object.fromEntries(entries));
}

export type Favorite = {
  key: string;
  time: number;
  title: string;
  colors: string[];
  settings: Settings;
};

export function restoreSettings(current: SceneSettings, favorite: Favorite): SceneSettings {
  const {line,illustration,selected} = current;
  const restored=readSceneFile(JSON.stringify({...favorite.settings,line,illustration,selected}));
  return {...restored, alignments:current.alignments};
}

// One key per room. A stale tab never writes back or removes the entire list.
export function saveFavorite(storage: Storage, settings: Settings, title: string, colors: string[]) {
  const value = JSON.stringify({time:Date.now(),title,colors,settings});
  storage.setItem(favoritePrefix+crypto.randomUUID(),value);
}

export function removeFavorite(storage: Storage, favorite: Favorite) {
  storage.removeItem(favorite.key);
}

export function readFavorites(storage: Storage) {
  const items: Favorite[] = [];
  let damaged = false;
  for (let i=0;i<storage.length;i++) {
    const key=storage.key(i);
    if (!key?.startsWith(favoritePrefix)) continue;
    const raw=storage.getItem(key);
    if (!raw) continue;
    try {
      const f=JSON.parse(raw);
      if (!Number.isSafeInteger(f?.time) || typeof f.title!=='string' || !Array.isArray(f.colors)
        || f.colors.length!==5 || !f.colors.every((color:unknown)=>typeof color==='string' && /^#[0-9a-f]{6}$/i.test(color))
        || typeof f.settings?.mood!=='string' || !Array.isArray(f.settings?.objects)
        || (f.settings.stil!==undefined && !styles.includes(f.settings.stil))
        || (f.settings.door!==undefined && (!Number.isFinite(f.settings.door) || f.settings.door<0 || f.settings.door>100))) {
        damaged=true;
        continue;
      }
      items.push({...f,key,settings:{...legacyLook,...f.settings}});
    } catch { damaged=true; }
  }
  return {items:items.sort((a,b)=>b.time-a.time),damaged};
}
