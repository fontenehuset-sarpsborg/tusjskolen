import { honolulu } from '../markers/honolulu.ts';

export type Profile = {name:string; samples:Record<string,string>};
export type Collection = {profiles:Profile[]; active:number; enabled:boolean};
export const format = 'tusjskolen-honolulu72-v1';
export const paperKey = 'tusjskolen-paper-v1';

export function sampleKey(codes:string[], wet = true) {
  return codes.length === 1 ? codes[0] : codes.join('+') + (wet ? ':wet' : ':dry');
}

export function keyLabel(key:string) {
  const [codes,method] = key.split(':');
  return codes.split('+').join(' → ') + (method === 'wet' ? ' · vått' : method === 'dry' ? ' · tørt' : '');
}

export function calibratedPens(profile?:Profile) {
  if (!profile) return honolulu;
  return honolulu.map(pen => profile.samples[pen.code] ?
    {...pen, hex:profile.samples[pen.code]} : pen);
}

export function emptyCollection(): Collection {
  return {profiles:[{name:'Mitt papir', samples:{}}],active:0,enabled:true};
}

const known = new Set(honolulu.map(p=>p.code));
export function validName(name:unknown): name is string {
  return typeof name === 'string' && name.trim().length > 0 && name.length <= 48 &&
    !/[\u0000-\u001f\u007f<>]/.test(name);
}

function record(value:unknown):value is Record<string,unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readProfile(value:unknown):Profile {
  if (!record(value) || !record(value.samples) || !validName(value.name))
    throw Error('Kontroller navnet på papiret og innholdet i profilen.');
  const entries = Object.entries(value.samples);
  if (entries.length > 1500) throw Error('En papirprofil kan inneholde opptil 1 500 prøver.');
  const samples:Record<string,string> = {};
  for (const [key,hex] of entries) {
    const [order,method] = key.split(':');
    const codes = order.split('+');
    if (codes.length > 3 || !codes.every(c=>known.has(c)) ||
        key !== sampleKey(codes,method==='wet') || typeof hex !== 'string' || !/^#[0-9a-f]{6}$/i.test(hex))
      throw Error('En prøve har ukjent tusj, rekkefølge eller farge.');
    samples[key] = hex.toLowerCase();
  }
  return {name:value.name.trim(), samples};
}

export function readCollection(raw:string|null):Collection {
  if (raw === null) return emptyCollection();
  const value:unknown = JSON.parse(raw);
  if (!record(value) || !Array.isArray(value.profiles) || !value.profiles.length ||
      typeof value.active !== 'number' || !Number.isInteger(value.active) ||
      !value.profiles[value.active] || typeof value.enabled !== 'boolean')
    throw Error('Kunne ikke lese lagrede papirprofiler.');
  return {profiles:value.profiles.map(readProfile),active:value.active,enabled:value.enabled};
}

export function importProfile(raw:string) {
  let input:unknown;
  try { input = JSON.parse(raw); } catch { throw Error('Filen er ikke gyldig JSON.'); }
  if (!record(input) || input.format !== format) throw Error('Velg en papirprofil fra Tusjskolen for Honolulu 72.');
  return readProfile(input);
}

export function append(collection:Collection, profile:Profile) {
  let name = profile.name, n = 1;
  while (collection.profiles.some(p=>p.name === name)) name = profile.name.slice(0,40) + ' (' + ++n + ')';
  return {profiles:[...collection.profiles, {...profile,name}], enabled:true, active:collection.profiles.length};
}
