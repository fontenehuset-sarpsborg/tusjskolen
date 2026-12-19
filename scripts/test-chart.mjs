import assert from 'node:assert/strict';
import test from 'node:test';
import { cells, chartHTML, detectPage } from '../src/engine/calibration/chart.ts';
import { honolulu } from '../src/engine/markers/honolulu.ts';

test('four printable charts cover the 72 markers and the five V10 pairs with both timings', () => {
  const pages = [1, 2, 3, 4].map(cells);
  assert.deepEqual(pages.map(p => p.length), [24, 24, 24, 13]);
  assert.deepEqual(pages.slice(0, 3).flatMap(p => p.flatMap(c => c.codes)), honolulu.map(p => p.code));
  const pairs = pages[3].slice(3);
  for (const order of ['BGY15+BGY15', 'BGY24+BGY24', 'B115+B115', 'BGY15+BGY24', 'BGY24+B115']) {
    assert.deepEqual(pairs.filter(c => c.codes.join('+') === order).map(c => c.wet), [true, false]);
  }
  const html = chartHTML();
  assert.equal((html.match(/<svg /g) || []).length, 4);
  assert.doesNotMatch(html, /<script|<image|<link/);
  for (const c of pages.flat()) {
    assert.ok(c.white.x > 0 && c.ink.x < 1 && c.ink.x > c.white.x);
    assert.ok(c.white.y > 0 && c.white.y < 1 && c.white.y === c.ink.y);
  }
});

// Independent perspective projection of the actual printed blocks, with
// normalised corners supplied to the reader in their original label order.
function photo(page, rotate = false, omitGuard = false, extra = false, dark = 42) {
  const width = 640, height = 620;
  const data = new Uint8ClampedArray(width * height * 4).fill(242);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  function map(x, y) {
    const u = (x-8)/176, v = (y-42)/202, scale = 1 + .18*u + .08*v;
    const a = (.1 + .90*u + .03*v)/scale, b = (.05 + .1*u + .84*v)/scale;
    return rotate ? {x:1-b, y:a} : {x:a, y:b};
  }
  const pageSVG = chartHTML().split('<svg ')[page];
  const blocks = [...pageSVG.matchAll(/<rect x="(\d+)" y="(\d+)" width="8" height="8"/g)];
  assert.equal(blocks.length, 3);
  if (omitGuard) blocks.pop();
  if (extra) blocks.push(['', '133', '39']);
  for (const [,x,y] of blocks) {
    for (let i = 0; i <= 80; i++) for (let j = 0; j <= 80; j++) {
      const p = map(+x + i/10, +y + j/10);
      const pixel = Math.floor(p.x*width) + Math.floor(p.y*height)*width;
      data.fill(dark, pixel*4, pixel*4 + 3);
    }
  }
  const corners = [map(8,42), map(184,42), map(184,244), map(8,244)];
  return [{width, height, data}, corners];
}

test('optical page number survives rotation, perspective and small tap offsets', () => {
  for (const page of [1, 2, 3, 4]) for (const rotate of [false, true]) {
    const [image, corners] = photo(page, rotate);
    assert.equal(detectPage(image, corners), page);
    assert.equal(detectPage(image, corners.map(p => ({x:p.x+.005, y:p.y-.005}))), page);
  }
});

test('missing guards, duplicate marks, low contrast or incomplete registration yield no page guess', () => {
  assert.equal(detectPage(...photo(1, false, true)), null);
  assert.equal(detectPage(...photo(1, false, false, true)), null);
  const [image, corners] = photo(3, true, false, false, 198);
  assert.equal(detectPage(image, corners), null);
  assert.equal(detectPage(image, corners.slice(0, 3)), null);
});
