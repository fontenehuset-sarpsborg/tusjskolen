// The centre of the hand-drawn border in the 2048 × 1941 original.
// Only clip the layers under the ink. Leave the ink itself free to be calibrated.
export function illustrationClip(zoom = 1, panX = 0, panY = 0) {
  // Negative insets keep the rounded corners outside the viewport when zoomed.
  const inset = (edge: number, size: number, shift: number) =>
    (0.5 + (edge / size - 0.5) * zoom + shift) * 100 + '%';
  const top = inset(99, 1941, panY);
  const right = inset(2048 - 1897, 2048, -panX);
  const bottom = inset(1941 - 1860, 1941, -panY);
  const left = inset(134, 2048, panX);
  // CSS resolves these percentages against the full canvas, even when
  // zooming out makes the ink occupy only a small portion of that canvas.
  const radii = (size: number) =>
    [33, 27, 44, 25].map(r => r * zoom / size * 100 + '%').join(' ');
  return `inset(${top} ${right} ${bottom} ${left} round ${radii(2048)} / ${radii(1941)})`;
}
