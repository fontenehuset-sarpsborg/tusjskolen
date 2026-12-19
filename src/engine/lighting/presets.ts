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
  { enabled: boolean; power: number; kelvin: number; elevation?: number }
>;
// Older locally saved presets have no elevation field.
export function windowAngle(mood: string, degrees?: number) {
  const defaults: Record<string, number> = {
    Morgen: 14, Dagslys: 31, Skumring: 12, Natt: 35, Julelys: 22,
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
  }[mood] ?? [100, 100, 6500, 0, 0];
  return {
    ambient: source(fill, fill < 50 ? 9300 : 6000),
    window: { ...source(day, k), elevation: windowAngle(mood) },
    table: source(table, 2700),
    wall: source(wall, 2400),
    extra: source(0, 4000),
  };
}
