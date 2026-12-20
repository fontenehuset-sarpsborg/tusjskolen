// The V6 artwork, independent of the loaded room, guide and camera.
export const originalPath = 'lineart/original.webp';

// Outer non-transparent pixels of the drawing, including the complete border.
// A fragment of the source page number sits below it after 41 empty rows.
export const frame = { x:123, y:86, width:1786, height:1787 };

export function blackOutline(source:HTMLImageElement, cropToDrawing=false) {
  if (!source.complete || !source.naturalWidth) return null;
  // Don't reuse coordinates silently if the original is replaced.
  if (cropToDrawing && (source.naturalWidth!==2048 || source.naturalHeight!==1941)) return null;
  const paper = document.createElement('canvas');
  paper.width = cropToDrawing ? frame.width : source.naturalWidth;
  paper.height = cropToDrawing ? frame.height : source.naturalHeight;
  const ctx = paper.getContext('2d');
  if (!ctx) return null;
  // No resampling, tracing, threshold or stroke expansion. Preserve original alpha.
  ctx.drawImage(source, cropToDrawing ? -frame.x : 0, cropToDrawing ? -frame.y : 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, paper.width, paper.height);
  return paper;
}
