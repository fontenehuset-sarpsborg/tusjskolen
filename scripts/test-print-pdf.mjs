import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { outlinePdf } from '../src/engine/lineart/printPdf.ts';

// Deliberately asymmetric page and offsets, with both black and soft edge pixels.
const page = { width: 210, height: 297, left: 15, top: 35, imageWidth: 180, imageHeight: 120 };
const gray = Uint8Array.of(0, 3, 99, 128, 218, 255);

for (const compressed of [true, false]) {
  test(`one page, exact placement and lossless grey samples (deflate ${compressed})`, async () => {
    const original = globalThis.CompressionStream;
    if (!compressed) globalThis.CompressionStream = undefined;
    try {
      const pdf = await outlinePdf(gray, 3, 2, page);
      assert.equal(pdf.type, 'application/pdf');
      const bytes = Buffer.from(await pdf.arrayBuffer());
      const text = bytes.toString('latin1'); // one character per byte, including binary streams
      assert.match(text, /\/Count 1\b/);
      assert.match(text, /\/PrintScaling \/None/);
      assert.match(text, /\/ColorSpace \/DeviceGray/);
      assert.match(text, /\/BitsPerComponent 8/);
      const toMM = value => Math.round(Number(value) * 25.4 / 72 * 1000) / 1000;
      const box = text.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
      assert.deepEqual(box.slice(1).map(toMM), [210, 297]);
      const matrix = text.match(/([\d.]+) 0 0 ([\d.]+) ([\d.]+) ([\d.]+) cm/);
      assert.deepEqual(matrix.slice(1).map(toMM), [180, 120, 15, 142]);
      const image = text.match(/\/Subtype \/Image[^>]*\/Length (\d+) >>\nstream\n/);
      const start = image.index + image[0].length;
      const data = bytes.subarray(start, start + Number(image[1]));
      assert.equal(image[0].includes('/FlateDecode'), compressed);
      assert.deepEqual(compressed ? inflateSync(data) : data, Buffer.from(gray));
      const xref = Number(text.match(/startxref\n(\d+)\n%%EOF/)[1]);
      const rows = text.slice(xref).split('\n');
      assert.equal(rows[0], 'xref');
      for (let id = 1; id < Number(rows[1].split(' ')[1]); id++) {
        const offset = Number(rows[id + 2].slice(0, 10));
        assert.equal(text.indexOf(`${id} 0 obj\n`), offset);
      }
    } finally {
      globalThis.CompressionStream = original;
    }
  });
}

test('reject incomplete source data or invalid physical dimensions', async () => {
  await assert.rejects(outlinePdf(gray, 3, 3, page), RangeError);
  await assert.rejects(outlinePdf(gray, 3, 2, { ...page, imageHeight: NaN }), RangeError);
});

import { frame } from '../src/engine/lineart/original.ts';
import { papers, printLayout, printWidths } from '../src/engine/lineart/printLayout.ts';

test('all motif widths fit upright pages, centred, with the original aspect ratio', () => {
  for (const paper of Object.keys(papers)) {
    const widths = printWidths(paper);
    assert.ok(widths.length && widths.includes(100));
    for (const w of widths) {
      const page = printLayout(paper, w);
      assert.equal(page.imageWidth, w);
      assert.ok(page.left >= 10 && page.top >= 10);
      assert.equal(page.left * 2 + w, page.width);
      assert.equal(page.top * 2 + page.imageHeight, page.height);
      assert.ok(Math.abs(page.imageHeight / w - frame.height / frame.width) < 1e-10);
    }
  }
  assert.equal(printLayout('A4', 170).left, 20);
  assert.throws(() => printLayout('A5', 170), RangeError);
  assert.throws(() => printLayout('A4', NaN), RangeError);
});
