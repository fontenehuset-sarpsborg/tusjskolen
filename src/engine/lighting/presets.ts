export const styles = ['Tusj', 'Blåtime', '3D'] as const;
export const doorMood = 'Dør på gløtt';
export const moods = ['Morgen', 'Dagslys', 'Skumring', 'Natt', 'Julelys', doorMood];

// Explicit backups from before the style selector depict the original 3D view.
export const legacyLook = { stil: '3D', door: 0 } as const;

export const labels = {
  ambient: 'Omgivelseslys',
  window: 'Vindu',
  table: 'Nattbordslampe',
  wall: 'Vegglampe',
  extra: 'Ekstralys',
};
export type Source = keyof typeof labels;
export type Lights = Record<
  Source,
  { enabled: boolean; power: number; kelvin: number; elevation?: number; tint?: string }
>;
// Older locally saved presets have no elevation field.
export function windowAngle(mood: string, degrees?: number) {
  const defaults: Record<string, number> = {
    Morgen: 14, Dagslys: 31, Skumring: 12, Natt: 35, Julelys: 22, [doorMood]: 35,
  };
  return Number.isFinite(degrees)
    ? Math.min(65, Math.max(5, degrees!))
    : defaults[mood] ?? 31;
}
function source(power: number, kelvin: number) {
  return { enabled: power > 0, power: power || 85, kelvin };
}
export function preset(mood: string): Lights {
  const [fill, day, k, table, wall] = {
    Morgen: [74, 115, 4200, 0, 0],
    Dagslys: [100, 135, 6500, 0, 0],
    Skumring: [42, 48, 9600, 85, 55],
    Natt: [15, 16, 11000, 72, 0],
    Julelys: [35, 25, 8500, 110, 110],
    [doorMood]: [20, 18, 11000, 0, 0],
  }[mood] ?? [100, 100, 6500, 0, 0];
  return {
    ambient: source(fill, mood === doorMood ? 10000 : fill < 50 ? 9300 : 6000),
    window: { ...source(day, k), elevation: windowAngle(mood) },
    table: source(table, 2700),
    wall: source(wall, 2400),
    extra: source(0, 4000),
  };
}

export function moodSettings(mood: string) {
  return { mood, lights: preset(mood), door: mood === doorMood ? 48 : 0 };
}
