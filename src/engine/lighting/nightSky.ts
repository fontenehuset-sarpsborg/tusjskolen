import * as T from 'three';

// Small reserved-paper marks on the sky behind the actual opening.
// The clear colour is still used in daylight, debug views and other GLBs.
export function nightSky(scene:T.Scene, camera:T.OrthographicCamera) {
  const background = scene.background;
  let sky:T.CanvasTexture | undefined;
  let key = '';
  function draw(color:T.Color) {
    if (!sky) {
      const paper = document.createElement('canvas');
      paper.height = paper.width = 1024;
      sky = new T.CanvasTexture(paper);
      sky.colorSpace = T.SRGBColorSpace;
      sky.matrixAutoUpdate = false;
    }
    if (key === color.getHexString()) return;
    key = color.getHexString();
    const ctx = (sky.image as HTMLCanvasElement).getContext('2d')!;
    const wash = ctx.createLinearGradient(0, 183, 60, 536);
    wash.addColorStop(0, '#181f4b');
    wash.addColorStop(.63, color.clone().multiplyScalar(.69).getStyle());
    wash.addColorStop(1, color.clone().lerp(new T.Color(0x8bb8dc), .26).getStyle());
    ctx.fillStyle = wash;
    ctx.fillRect(0,0,1024,1024);
    ctx.fillStyle = '#fff3ce';
    for (const [x,y,r] of [[93,344,2.6],[117,375,1.6],[171,402,2.5],[220,325,1.6],[201,435,1.8]]) {
      ctx.beginPath();
      ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(190,346);
    ctx.quadraticCurveTo(191,357,199,357);
    ctx.quadraticCurveTo(191,357,190,367);
    ctx.quadraticCurveTo(189,357,181,357);
    ctx.quadraticCurveTo(189,357,190,346);
    ctx.fill();
    sky.needsUpdate = true;
  }
  return {
    apply(enabled:boolean) {
      scene.background = background;
      if (!enabled || !(background instanceof T.Color)) return;
      draw(background);
      const zoom = camera.zoom;
      const view = camera.view;
      const dx = view?.enabled ? view.offsetX / view.fullWidth : 0;
      const dy = view?.enabled ? view.offsetY / view.fullHeight : 0;
      sky!.matrix.setUvTransform(dx/zoom, -dy/zoom, 1/zoom, 1/zoom, 0, .5, .5);
      scene.background = sky!;
    },
    dispose() {
      scene.background = background;
      sky?.dispose();
    },
  };
}
