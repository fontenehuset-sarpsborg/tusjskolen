import assert from 'node:assert/strict';
import test from 'node:test';
import { measure, project } from '../src/engine/calibration/sample.ts';
import { honolulu } from '../src/engine/markers/honolulu.ts';

// Synthetic pixel controls exercise the arithmetic, not a physical marker profile.
const white = { x: .25, y: .5 }, ink = { x: .75, y: .5 };
const blue = [20, 110, 180], warm = [255, 253, 250];
function photo(paper = warm, color = blue) {
  const width = 160, height = 100;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++)
    data.set([...(i % width < width / 2 ? paper : color), 255], i * 4);
  return { width, height, data };
}

test('measure preserves swatches against the reference and ignores isolated flecks', () => {
  const frame = photo();
  frame.data.set([0,0,0,255], 4*(50*160+40));
  frame.data.set([255,255,255,255], 4*(50*160+120));
  const result = measure(frame, white, ink, 8);
  assert.equal(result.hex, '#146eb4');
  assert.equal(result.raw, '#146eb4');
  assert.equal(result.paper, '#fffdfa');
  assert.deepEqual(result.errors, []);
  assert.match(result.warnings.join(' '), /lyst|lys|utbrent/i);
});

function checkGain(input,gains,tolerance) {
  const expose = rgb => rgb.map((v,i) => {
    const d = v <= 10 ? v / (12.92*255) : ((v+14.025)/269.025)**2.4;
    const s = gains[i]*d;
    return Math.round(s <= .0031308 ? 3294.6*s : 269.025*s**(1/2.4) - 14.025);
  });
  const m = measure(photo(expose(warm), expose(input)), white, ink);
  assert.deepEqual(m.errors, []);
  input.forEach((c,i) => assert.ok(Math.abs(parseInt(m.hex.slice(i*2+1,i*2+3),16)-c) <= tolerance));
}

test('reference correction uses linear light per channel, including dark sRGB values', () => {
  for (const gains of [[.6,.65,.71], [.8,.68,.62], [.58,.58,.58]]) checkGain([5,100,200],gains,2);
});

test('all 72 digital chips survive a simulated colour cast and eight-bit rounding', () => {
  for (const pen of honolulu) {
    const rgb = [0,1,2].map(i => parseInt(pen.hex.slice(i*2+1,i*2+3),16));
    checkGain(rgb,[.69,.63,.57],1);
  }
});

test('blank paper, strong colour casts, underexposure and mixed edges cannot be saved', () => {
  for (const ref of [[60,60,60], [255,200,135], [255,50,50]]) {
    assert.ok(measure(photo(ref),white,ink).errors.length);
  }
  assert.ok(measure(photo(warm,warm),white,ink).errors.length);
  assert.ok(measure(photo(),white,{ x:.5, y:.5 },10).errors.length);
  assert.ok(measure(photo(),{ x:.5, y:.5 },ink,10).errors.length);
  const transparent = photo();
  for (let i=3; i<transparent.data.length; i+=4) transparent.data[i] = 0;
  assert.ok(measure(transparent,white,ink).errors.length);
});

test('bad photos, overlapping patches and invalid coordinates return validation errors', () => {
  const p = photo();
  for (const args of [
    [{ ...p, width:161 },white,ink],
    [p,white,white], [p,white,{...white,x:.26},8],
    [p,{x:NaN,y:.5},ink], [p,white,{x:1.01,y:.8}],
    [p,white,{x:.998,y:.8},6], [p,white,ink,0], [p,white,ink,Infinity],
  ]) assert.ok(measure(...args).errors.length);
});

const corners = [{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}];
function close(a,b) {
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y) < 1e-9);
}

test('project maps a full chart through perspective and quarter turns', () => {
  const skew = ({x,y}) => ({
    x:(.11+.72*x+.06*y)/(1+.3*x-.08*y),
    y:(.06+.11*x+.65*y)/(1+.3*x-.08*y),
  });
  const turn = ({x,y}) => ({x:1-y,y:x});
  let chart = corners.map(skew);
  for (let i = 0; i < 4; i++) {
    corners.forEach((p,j) => close(project(chart,p),chart[j]));
    for (let j = 0; j < 72; j++) {
      const uv = {x:(j%8+.5)/8,y:(Math.floor(j/8)+.5)/9};
      let expected = skew(uv);
      for (let k = 0; k < i; k++) expected = turn(expected);
      close(project(chart,uv), expected);
    }
    chart = chart.map(turn);
  }
  close(project(corners,ink),ink);
});

test('project rejects crossed, reversed and degenerate charts', () => {
  const [tl,tr,br,bl] = corners;
  for (const chart of [
    [], [tl,tr,br], [tl,tr,bl,br], [tl,bl,br,tr], [tl,tr,tr,bl],
    [tl,tr,{x:.2,y:.2},bl], [tl,tr,{x:NaN,y:.2},bl],
    [tl,tr,{x:1,y:1e-12},bl], [tl,tr,{x:1.1,y:1},bl],
  ]) assert.throws(() => project(chart,white));
  assert.throws(() => project(corners,{x:Infinity,y:.2}));
});
