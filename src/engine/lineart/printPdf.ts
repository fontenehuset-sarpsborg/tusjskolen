type Layout = {
  width: number; height: number;
  left: number; top: number;
  imageWidth: number; imageHeight: number;
};

// A single page, with a single opaque, 8-bit greyscale raster. Preserve every
// source pixel, including the soft edges. Only the placement changes with size.
export async function outlinePdf(
  gray: Uint8Array, imageWidth: number, imageHeight: number, layout: Layout,
): Promise<Blob> {
  const { width, height, left, top, imageWidth: w, imageHeight: h } = layout;
  if (![imageWidth, imageHeight].every(n => Number.isSafeInteger(n) && n > 0) ||
      gray.byteLength !== imageWidth * imageHeight ||
      ![width, height, w, h].every(n => Number.isFinite(n) && n > 0) ||
      !Number.isFinite(left) || !Number.isFinite(top)) {
    throw new RangeError('Ugyldig bildestørrelse eller papirformat.');
  }

  // Avoid copying the four-megapixel raster before Blob takes its snapshot.
  const bytes = gray.buffer instanceof ArrayBuffer
    ? new Uint8Array(gray.buffer, gray.byteOffset, gray.byteLength) : new Uint8Array(gray);
  let pixels = new Blob([bytes]);
  let filter = '';
  if (typeof CompressionStream === 'function') {
    try {
      const packed = pixels.stream().pipeThrough(new CompressionStream('deflate'));
      pixels = await new Response(packed).blob();
      filter = ' /Filter /FlateDecode';
    } catch { /* A raw image stream is also valid PDF. */ }
  }

  // PDF uses points measured from the lower left corner.
  const pt = (mm: number) => (mm * 72 / 25.4).toFixed(4);
  const draw = `q\n${pt(w)} 0 0 ${pt(h)} ${pt(left)} ${pt(height - top - h)} cm\n/Ink Do\nQ`;
  const image = `/Subtype /Image /Width ${imageWidth} /Height ${imageHeight} /ColorSpace /DeviceGray /BitsPerComponent 8`;
  const objects = [
    new Blob(['<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>']),
    new Blob(['<< /Type /Pages /Kids [3 0 R] /Count 1 >>']),
    new Blob([`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pt(width)} ${pt(height)}] `,
      '/Resources << /XObject << /Ink 4 0 R >> >> /Contents 5 0 R >>']),
    new Blob([`<< /Type /XObject ${image}${filter} /Length ${pixels.size} >>\nstream\n`, pixels, '\nendstream']),
    new Blob([`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`]),
  ];

  // Use byte sizes even for the binary header and compressed stream.
  const parts = [new Blob(['%PDF-1.6\n%', Uint8Array.of(226, 227, 207, 211), '\n'])];
  let offset = parts[0].size;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  objects.forEach((body, index) => {
    xref += `${String(offset).padStart(10, '0')} 00000 n \n`;
    const part = new Blob([`${index + 1} 0 obj\n`, body, '\nendobj\n']);
    parts.push(part);
    offset += part.size;
  });
  const trailer = `trailer\n<< /Size ${parts.length} /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF\n`;
  return new Blob([...parts, xref, trailer], { type: 'application/pdf' });
}
