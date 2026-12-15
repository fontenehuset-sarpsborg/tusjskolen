export interface LightSource { id: string; type: 'sun' | 'point' | 'area'; intensity: number; color: string; enabled: boolean; }
// Future: physically based lighting in the Blender-aligned 3D projection.
// Current UI mood preview is illustrative, not an accurate lighting calculation.
export const initialLights: LightSource[] = [{ id: 'lamp-1', type: 'point', intensity: 1, color: '#ffcc88', enabled: true }];
