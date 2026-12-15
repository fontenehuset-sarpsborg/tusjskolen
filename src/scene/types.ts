export type Difficulty = 'Enkel' | 'Klassisk' | 'Avansert';
export type SceneObjectId = 'wall' | 'window' | 'bed' | 'blanket' | 'rabbit' | 'pillow' | 'table' | 'lamp' | 'plant';
export interface ObjectSettings {
  id: SceneObjectId;
  name: string;
  color: string;
  material: string;
  difficulty: Difficulty;
  locked: { color: boolean; material: boolean; difficulty: boolean; all: boolean };
}
export interface MeshOverride { color?: string; locked?: boolean; }
export interface SceneSettings {
  /** Overrides for exact Blender mesh names, independent of shared glTF material. */
  meshOverrides?: Record<string, MeshOverride>;
  /** Explicit category edits; unedited regions keep the original Blender PBR color. */
  colorOverrides?: Partial<Record<SceneObjectId, string>>;
  objects: ObjectSettings[];
  selected: SceneObjectId;
  mood: string;
  light: number;
  artistic: number;
  markerLimit: number;
  detail: number;
}
