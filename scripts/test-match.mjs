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
