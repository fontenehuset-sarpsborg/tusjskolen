import * as T from 'three';

// An indoor reflection field for polished surfaces. No remote HDR asset,
// photographed room or second copy of the user's model is needed.
export function roomReflections() {
  const w = 128, h = w / 2;
  const pixels = new Uint16Array(w * h * 4);
  const half = T.DataUtils.toHalfFloat;
  for (let row = 0; row < h; row++) {
    const lat = Math.PI * ((row + .5) / h - .5);
    const y = Math.sin(lat);
    for (let col = 0; col < w; col++) {
      const a = 2 * Math.PI * ((col + .5) / w - .5);
      const x = Math.cos(lat) * Math.cos(a);
      const z = Math.cos(lat) * Math.sin(a);
      const sky = Math.max(0, y) ** 2 * .44;
      const floor = Math.max(0, -y) * .22;
      const window = x < 0 && Math.abs(z - .24) < .42 && Math.abs(y - .3) < .5
        ? (Math.abs(z - .24) < .04 || Math.abs(y - .3) < .04 ? .8 : 6)
        : 0;
      const rim = 3.4 * Math.pow(Math.max(0, .83*x + .3*y + .46*z), 20);
      const i = (row * w + col) * 4;
      pixels[i] = half(.105 + sky + floor + window * .84 + rim);
      pixels[i+1] = half(.085 + sky + floor * .60 + window * .92 + rim * .68);
      pixels[i+2] = half(.065 + sky + floor * .44 + window + rim * .42);
      pixels[i+3] = half(1);
    }
  }
  const map = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.HalfFloatType);
  map.mapping = T.EquirectangularReflectionMapping;
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
