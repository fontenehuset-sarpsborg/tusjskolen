import test from 'node:test';
import assert from 'node:assert/strict';
import { honolulu } from '../src/engine/markers/honolulu.ts';
import { match } from '../src/engine/markers/match.ts';

function sample(pen) {
  const c = parseInt(pen.hex.slice(1), 16);
  return { r: c >> 16, g: (c >> 8) & 255, b: c & 255, count: 10 };
}

test('each Honolulu 72 chip maps to itself without the colourless blender', () => {
  const rows = honolulu.map(pen => [sample(pen)]);
  assert.deepEqual(match(rows, 72).flat(), honolulu);
  assert.deepEqual(match([[], []], 3), [[], []]);
});

test('the budget applies to all surfaces together, without changing shape or step order', () => {
  const rows = honolulu.map((pen, i) => [sample(pen), sample(honolulu[(i + 10) % 72])]);
  for (const limit of [3, 18, 72]) {
    const output = match(rows, limit);
    assert.deepEqual(output, match(rows, limit));
    assert.ok(new Set(output.flat().map(pen => pen.code)).size <= limit);
    assert.deepEqual(output.map(row => row.length), rows.map(row => row.length));
  }
  const [light, mid, dark] = ['WG10', 'BGY24', '120'].map(code => honolulu.find(p => p.code === code));
  const ramps = [[light, mid, dark], [dark, light]].map(row => row.map(sample));
  const [ordered, reversed] = match(ramps, 3);
  assert.deepEqual(ordered, [light, mid, dark]);
  assert.equal(reversed[0], reversed[1]);
});

function sceneWithAccent(code, count = 400) {
  const chip = code => sample(honolulu.find(p => p.code === code));
  const neutrals = Array.from({length:40}, () => ['YGY11','WG27','E415'].map(chip));
  return [...neutrals, [{ ...chip(code), count }]];
}

test('a large colour survives many small neutral details on a three-pen budget', () => {
  for (const code of ['B111','R210','G310','Y29','V010']) {
    const result = match(sceneWithAccent(code), 3);
    assert.equal(result.at(-1)[0].code, code);
    assert.equal(result[0][0].code, 'YGY11');
    assert.equal(result[0][2].code, 'E415');
    assert.equal(new Set(result.flat()).size, 3);
  }
  // A tiny accent must not displace one of the three exact neutral inks.
  const tiny = match(sceneWithAccent('B111', 10), 3);
  assert.deepEqual(tiny[0].map(p => p.code), ['YGY11','WG27','E415']);
});

test('a small palette follows the measured swatch, even when it changes pen code', () => {
  const accent = honolulu.find(p => p.code === 'B111');
  const other = honolulu.find(p => p.code === 'R210');
  const chart = honolulu.map(p => p === accent ? {...p, hex:other.hex} :
    p === other ? {...p, hex:accent.hex} : p);
  const result = match(sceneWithAccent(accent.code), 3, chart);
  assert.equal(result.at(-1)[0].code, other.code);
});

test('a small pool of lamplight survives a mostly blue room, but a speck cannot displace a pen', () => {
  const patch = code => sample(honolulu.find(p => p.code === code));
  const room = Array.from({length:18}, () => ['BV29','B115','V416'].map(patch));
  const lamp = patch('Y07');
  const lit = match([...room, [lamp]], 3);
  assert.equal(lit.at(-1)[0].code, 'Y07');
  assert.notEqual(lit[0][0], lit[0][2]);
  assert.equal(new Set(lit.flat()).size, 3);
  const tiny = match([...room, [{ ...lamp, count:1 }]], 3);
  assert.deepEqual(tiny[0].map(p => p.code), ['BV29','B115','V416']);
});
