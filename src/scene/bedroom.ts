export const maxBytes = 100_000_000;

// The built file name contains a version and content fingerprint. Never take a
// remote URL from the manifest or pass internet access to the glTF loader.
export function bedroomVersion(file: unknown) {
  const match = typeof file==='string' && /^Sovekrok_v([1-9]\d{0,7})-[a-f0-9]{16}\.glb$/.exec(file);
  if (!match) throw Error('Ugyldig modellnavn.');
  return 'V'+match[1];
}

export async function checkGlb(blob:Blob) {
  if (!blob || blob.size>maxBytes) throw Error('Velg en .glb-fil under 100 MB.');
  const h = new DataView(await blob.slice(0,20).arrayBuffer());
  if (h.byteLength<4 || h.getUint32(0,true)!==0x46546c67)
    throw Error('Filen ser ikke ut til å være en gyldig GLB. Eksporter som glTF Binary i Blender.');
  if (h.byteLength<20 || h.getUint32(4,true)!==2 || h.getUint32(8,true)!==blob.size ||
      h.getUint32(16,true)!==0x4e4f534a || h.getUint32(12,true)>blob.size-20)
    throw Error('Ufullstendig GLB. Ingen lagret modell ble erstattet.');
}

export async function fetchBedroom(base:string, signal:AbortSignal) {
  const options:RequestInit = {signal, mode:'same-origin', redirect:'error'};
  const response = await fetch(base+'models/latest.json',{...options, cache:'no-store'});
  if (!response.ok) throw Error('Kunne ikke finne standardmodellen.');
  const {file} = await response.json();
  if (file===null) return null;
  const version = bedroomVersion(file);
  const model = await fetch(base+'models/'+file, options);
  if (!model.ok || Number(model.headers.get('content-length'))>maxBytes)
    throw Error('Kunne ikke hente standardmodellen.');
  const blob = await model.blob();
  await checkGlb(blob);
  return {blob,version};
}
