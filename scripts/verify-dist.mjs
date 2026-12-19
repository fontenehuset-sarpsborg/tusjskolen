import { existsSync, readFileSync } from 'node:fs';

import { publishedModel } from './published-model.mjs';

const html = readFileSync('dist/index.html', 'utf8');
const sitePrefix = '/tusjskolen';
const assets = [...html.matchAll(/(?:src|href)="(\/tusjskolen\/assets\/[^"]+)"/g)]
  .map((m) => m[1]);

if (!assets.some((asset) => asset.endsWith('.js'))) {
  throw new Error('index.html does not reference a built JavaScript module under /tusjskolen/assets/.');
}
if (html.includes('src="/src/main.tsx"')) {
  throw new Error('Vite did not transform the TypeScript entrypoint.');
}
for (const url of assets) {
  const path = `dist${url.slice(sitePrefix.length)}`;
  if (!existsSync(path)) {
    throw new Error(`index.html references missing asset: ${url} (expected ${path})`);
  }
  console.log(`OK: ${url} -> ${path}`);
}
console.log('Verified all HTML-linked JS/CSS assets.');

for (const path of ['tusjskolen.svg','assets/ThreeScene.js','assets/style.css','lineart/original.webp']) {
  if (!readFileSync('dist/'+path).length) throw Error('Empty asset: '+path);
}

const release=publishedModel('published-models');
const {file}=JSON.parse(readFileSync('dist/models/latest.json','utf8'));
if (!release || file!==release.file || !readFileSync('dist/models/'+file).equals(release.bytes))
  throw Error('Missing or incorrect default model');
console.log('Verified automatic bedroom:',file);
