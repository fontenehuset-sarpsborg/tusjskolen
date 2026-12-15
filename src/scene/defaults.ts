import type { ObjectSettings, SceneSettings } from './types';
export const objectDefaults: ObjectSettings[] = [
  { id: 'wall', name: 'Vegger', color: '#9e98b3', material: 'Matt maling', difficulty: 'Klassisk', locked: { color:false, material:false, difficulty:false, all:false } },
  { id: 'window', name: 'Vindu', color: '#a0bad4', material: 'Malt tre', difficulty: 'Klassisk', locked: { color:false, material:false, difficulty:false, all:false } },
  { id: 'bed', name: 'Seng', color: '#947f77', material: 'Eik', difficulty: 'Klassisk', locked: { color:false, material:false, difficulty:false, all:false } },
  { id: 'blanket', name: 'Dyne', color: '#ad7ca6', material: 'Bomull', difficulty: 'Klassisk', locked: { color:false, material:false, difficulty:false, all:false } },
  { id: 'rabbit', name: 'Kanin', color: '#d9bcae', material: 'Pels', difficulty: 'Avansert', locked: { color:false, material:false, difficulty:false, all:false } },
  { id: 'pillow', name: 'Pute', color: '#dfb2b5', material: 'Fløyel', difficulty: 'Klassisk', locked: { color:false, material:false, difficulty:false, all:false } },
  { id: 'table', name: 'Nattbord', color: '#8d6951', material: 'Valnøtt', difficulty: 'Klassisk', locked: { color:false, material:false, difficulty:false, all:false } },
  { id: 'lamp', name: 'Lampe', color: '#f1d3a1', material: 'Tekstilskjerm', difficulty: 'Klassisk', locked: { color:false, material:false, difficulty:false, all:false } },
  { id: 'plant', name: 'Plante', color: '#628774', material: 'Blader', difficulty: 'Klassisk', locked: { color:false, material:false, difficulty:false, all:false } },
];
export const defaultScene: SceneSettings = {
  objects: objectDefaults,
  meshOverrides: {}, colorOverrides: {},
  selected: 'blanket', mood: 'Skumring', light: 65, artistic: 50, markerLimit: 18, detail: 50,
};
