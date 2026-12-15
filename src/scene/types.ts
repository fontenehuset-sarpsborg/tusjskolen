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
export interface SceneSettings {
  objects: ObjectSettings[];
  selected: SceneObjectId;
  mood: string;
  light: number;
  artistic: number;
  markerLimit: number;
  detail: number;
}
