// Planned: forward simulation of calibrated alcohol-marker layering,
// followed by an inverse recipe search constrained by owned markers.
export interface MarkerRecipeStep { markerId: string; area: string; passes: number; technique: string; }
export interface MarkerRecipe { steps: MarkerRecipeStep[]; validated: boolean; }
export function markerEngineStatus(): string { return 'Ikke implementert – krever kalibreringsdata'; }
