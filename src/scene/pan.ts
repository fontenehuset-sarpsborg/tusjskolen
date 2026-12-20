// Offsets are fractions of the current viewport, so resizing preserves the crop.
export type Pan = { x: number; y: number };

export function boundedPan(x: number, y: number, zoom: number): Pan {
  const limit = Math.max(0, (zoom - 1) / 2);
  if (!limit) return { x: 0, y: 0 };
  const clamp = (value: number) => Math.max(-limit, Math.min(limit, value));
  return { x: clamp(x), y: clamp(y) };
}

export function bindPan(
  canvas: HTMLCanvasElement,
  zoom: { current: number },
  pan: { current: Pan },
  render: () => void,
  select: (event: MouseEvent) => void,
) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let drag: { id: number; x: number; y: number; start: Pan } | null = null;
  let moved = false;

  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    moved = false;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: pan.current };
    if (zoom.current > 1) canvas.setPointerCapture(event.pointerId);
  }, options);

  canvas.addEventListener('pointermove', (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
    if (zoom.current <= 1) return;
    const rect = canvas.getBoundingClientRect();
    pan.current = boundedPan(drag.start.x + dx / rect.width, drag.start.y + dy / rect.height, zoom.current);
    render();
  }, options);

  canvas.addEventListener('lostpointercapture', (event) => {
    if (event.pointerId === drag?.id) drag = null;
  }, options);
  // Some touch browsers suppress the synthetic click immediately after a drag.
  canvas.addEventListener('pointerup', (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const distance = Math.hypot(event.clientX - drag.x, event.clientY - drag.y);
    drag = null;
    if (!moved && distance < 5) select(event);
  }, options);
  canvas.addEventListener('keydown', (event) => {
    if (zoom.current <= 1 || event.altKey || event.ctrlKey || event.metaKey) return;
    const dx = event.key === 'ArrowLeft' ? 0.1 : event.key === 'ArrowRight' ? -0.1 : 0;
    const dy = event.key === 'ArrowUp' ? 0.1 : event.key === 'ArrowDown' ? -0.1 : 0;
    if (!dx && !dy) return;
    event.preventDefault();
    pan.current = boundedPan(pan.current.x + dx, pan.current.y + dy, zoom.current);
    render();
  }, options);
  return () => controller.abort();
}

// Normalized image coordinates, the same projection used by guide.pick.
// A step can consist of disconnected islands. Centre on a real pixel nearest
// their centroid if the entire step is out of reach, never on an empty gap.
export function revealStep(
  plan: {width:number; height:number; ids:Uint32Array}, zones:Uint8Array,
  id:number, step:number, pan:Pan, zoom:number,
):Pan {
  if (zoom<=1) return pan;
  const {ids,width,height}=plan;
  const scale=zoom*1.08;
  let total=0,sumX=0,sumY=0;
  for (let i=0;i<ids.length;i++) {
    if (ids[i]!==id || zones[i]!==step) continue;
    const x=((i%width+.5)/width-.5)*scale;
    const y=((Math.floor(i/width)+.5)/height-.5)*scale;
    if (Math.abs(x+pan.x)<.46 && Math.abs(y+pan.y)<.46) return pan;
    sumX+=x;sumY+=y;total++;
  }
  if (!total) return pan;
  let best=Infinity,px=0,py=0;
  for (let i=0;i<ids.length;i++) {
    if (ids[i]!==id || zones[i]!==step) continue;
    const x=((i%width+.5)/width-.5)*scale;
    const y=((Math.floor(i/width)+.5)/height-.5)*scale;
    const distance=(x-sumX/total)**2+(y-sumY/total)**2;
    if (distance<best) {best=distance;px=x;py=y;}
  }
  return boundedPan(-px,-py,zoom);
}
