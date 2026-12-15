import type { SceneObjectId } from './types';

/**
 * Semantic grouping from the *real* Sovekrok_v6 (3).glb node names.
 * Original mesh names remain available for independent local overrides.
 */
export function classifyBlenderObject(name: string): SceneObjectId | null {
  if (/^Dyne/i.test(name)) return 'blanket';
  if (/^Hodepute|^Madrass/i.test(name)) return 'pillow';
  if (/^Hode$|^Kaninøre|^Pote$|^Nese$|^Lukkede øyne|^Hårsløyfe/i.test(name)) return 'rabbit';
  if (/^Hodegavl|^Fotgavl/i.test(name)) return 'bed';
  if (/^Bakvegg|^Dørvegg|^Frontvegg|^Vindusvegg|^Himling|^Gulv$|^Gardin|^Båndfold/i.test(name)) return 'wall';
  if (/^Vinduskarm|^Vindussprosse/i.test(name)) return 'window';
  if (/^Nattbord|^Skuff/i.test(name)) return 'table';
  if (/^Lampe|^Vegglampe|^Veggfeste|^Skjerm|^Vegglysperle|^Bryter|^Pæreholder/i.test(name)) return 'lamp';
  if (/^Planteblad|^Blad|^Blomst|^Blomsterstilk|^Stilk|^Jord|^Urne|^Vase/i.test(name)) return 'plant';
  return null;
}
