export type Difficulty = 'Enkel' | 'Klassisk' | 'Avansert';
export type SceneObjectId =
  | 'wall'
  | 'window'
  | 'bed'
  | 'blanket'
  | 'rabbit'
  | 'pillow'
  | 'table'
  | 'lamp'
  | 'plant'
  | 'rug'
  | 'curtain'
  | 'decor'
  | 'bag'
  | 'slippers'
  | 'floor'
  | 'towel';
export interface ObjectSettings {
  id: SceneObjectId;
  name: string;
  color: string;
  material: string;
  difficulty: Difficulty;
  locked: {
    color: boolean;
    material: boolean;
    difficulty: boolean;
    all: boolean;
  };
}
export interface MeshOverride {
  color?: string | null;
  material?: string | null;
  difficulty?: Difficulty;
  locked?: boolean;
}
export interface SceneSettings {
  illustration: boolean;
  stil: typeof import('../engine/lighting/presets').styles[number];
  door: number;
  shot?: import('../engine/lighting/shots').ShotKind;
  /** Canonical pen codes. Empty or absent leaves the ordinary colour study intact. */
  challenge?: string[];
  recentStudies?: string[][];
  whiteWidth?: 0.4 | 0.7;
  white?: 'Auto' | 'På' | 'Av';
  lights: import('../engine/lighting/presets').Lights;
  shadows: 'Av' | 'Normal' | 'Høy';
  contact: number;
  extraX: number;
  extraZ: number;
  line: { opacity: number; x: number; y: number; scale: number; dark: boolean };
  /** Per-model adjustments. The original line field belongs to V10. */
  alignments?: Record<string, SceneSettings["line"]>;
  /** Overrides for exact Blender mesh names, independent of shared glTF material. */
  meshOverrides?: Record<string, MeshOverride>;
  /** Explicit category edits; unedited regions keep the original Blender PBR color. */
  colorOverrides?: Partial<Record<SceneObjectId, string>>;
  materialOverrides?: Partial<Record<SceneObjectId, string>>;
  objects: ObjectSettings[];
  selected: SceneObjectId;
  mood: string;
  paletteTitle?: string;
  paletteHistory?: string[];
  keepLighting?: boolean;
  light: number;
  artistic: number;
  markerLimit: number;
  markerMethod?: 'layers' | 'nearest';
  ink: import('../engine/markers/ink').InkSettings;
  detail: number;
}
