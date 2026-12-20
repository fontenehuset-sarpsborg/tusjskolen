import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultScene } from '../src/scene/defaults.ts';
import { analyse, planFor } from '../src/engine/markers/markerEngine.ts';
import { normalizeInk, renderInk, throughStep } from '../src/engine/markers/ink.ts';
import { honolulu } from '../src/engine/markers/honolulu.ts';
import { exercisePage } from '../src/engine/markers/sheet.ts';

const wet = { passes: 2, wet: true, softness: 80 };

// Two materials on one mesh and a transparent margin. The first slot has a
// continuous light-to-dark ramp. The second can be replaced independently.
function chart({ edge = c => [c, c / 2, c / 2], difficulty = 'Klassisk', limit = 18 } = {}) {
  const width = 192, height = 17;
  const ids = new Uint32Array(width * height);
  const rgba = new Uint8Array(ids.length * 4);
  for (let i = 0; i < width * 16; i++) {
    const c = 212 - i % width;
    ids[i] = i < width * 8 ? 1 : 2;
    rgba.set([...(ids[i] === 1 ? [c, c, c] : edge(c)), 255], i * 4);
  }
  const surfaces = ['Bomull', 'Kant'].map((material, i) =>
    ({ id: i + 1, name: 'Dyne', material, category: 'blanket' }));
  const scene = { ...defaultScene, illustration: false, meshOverrides: { Dyne: { difficulty } } };
  return planFor(analyse({ width, height, rgba, ids, surfaces }, scene), limit);
}

function lightness(r, g, b) {
  return .2126 * r + .7152 * g + .0722 * b;
}

function largestJump(row) {
  return Math.max(...row.slice(1).map((v, i) => Math.abs(v - row[i])));
}

test('wet layers soften the ramp without erasing contrast or just moving the hard edge', () => {
  const plan = chart();
  const colors = plan.recipes.find(r => r.id === 1).steps.map(s => {
    const rgb = parseInt(s.pen.hex.slice(1), 16);
    return lightness(rgb >> 16, (rgb >> 8) & 255, rgb & 255);
  });
  const flat = Array.from(plan.zones.slice(0, plan.width), z => colors[z]);
  function row(settings) {
    const { rgba } = renderInk(plan, settings);
    return flat.map((_, i) => lightness(rgba[i*4], rgba[i*4+1], rgba[i*4+2]));
  }
  const smooth = row(wet);
  assert.ok(smooth[0] - smooth.at(-1) > (flat[0] - flat.at(-1)) * .6);
  assert.ok(largestJump(smooth) < largestJump(flat) / 2);
  assert.ok(largestJump(smooth) < largestJump(row({ ...wet, softness: 0 })));
  assert.ok(largestJump(smooth) < largestJump(row({ ...wet, wet: false })));
});

test('paper and background stay clean and a contrasting trim cannot tint the adjoining fabric', () => {
  const white = chart({ edge: () => [255, 255, 255], limit: 72 });
  const black = chart({ edge: () => [10, 10, 10], limit: 72 });
  const settings = { ...wet, passes: 3, softness: 100 };
  const result = renderInk(white, settings);
  const other = renderInk(black, settings);
  assert.deepEqual(result.lessons.get(2)[0].codes, []);
  assert.equal(result.rgba.length, white.ids.length * 4);
  const end = 8 * white.width * 4;
  assert.deepEqual(result.rgba.slice(0, end), other.rgba.slice(0, end));
  assert.notDeepEqual(result.rgba.slice(end), other.rgba.slice(end));
  for (let i = 0; i < white.ids.length; i++) {
    assert.equal(result.rgba[4*i+3], white.ids[i] ? 255 : 0);
    if (white.ids[i] === 2) assert.ok(result.rgba.subarray(4*i, 4*i+3).every(v => v >= 245));
  }
});

test('suggestions stay within the scene palette and the selected surface difficulty', () => {
  for (const [difficulty, cap] of [['Enkel', 2], ['Klassisk', 3], ['Avansert', 4]]) {
    for (const limit of [3, 18]) {
      const plan = chart({ difficulty, limit });
      const palette = new Set(plan.pens.map(p => p.code));
      assert.ok(palette.size <= limit);
      const { lessons } = renderInk(plan, { ...wet, passes: 3 });
      for (const r of plan.recipes) {
        const steps = lessons.get(r.id);
        assert.equal(steps.length, r.steps.length);
        const allowed = new Set(r.steps.map(s => s.pen.code));
        assert.ok(allowed.size <= cap);
        for (const [j, lesson] of steps.entries()) {
          assert.ok(lesson.text.trim());
          assert.ok(lesson.codes.includes(r.steps[j].pen.code));
          assert.ok(lesson.codes.every(c => allowed.has(c) && palette.has(c) && c !== '0'));
          assert.ok(lesson.strip.length && lesson.strip.every(c => /^#[a-f0-9]{6}$/i.test(c)));
        }
      }
    }
  }
});

test('switching pass limits changes the ink and restoring a limit reproduces its result without mutating the plan', () => {
  const plan = chart();
  const before = structuredClone(plan);
  const one = renderInk(plan, { ...wet, passes: 1 });
  const two = renderInk(plan, wet);
  const three = renderInk(plan, { ...wet, passes: 3 });
  assert.notDeepEqual(one.rgba, two.rgba);
  assert.notDeepEqual(two.rgba, three.rgba);
  assert.deepEqual(plan, before);
  const restored = renderInk(plan, wet);
  assert.deepEqual(restored.rgba, two.rgba);
  assert.deepEqual(restored.lessons, two.lessons);
});

test('layer walkthrough reserves the highlights and changes only the chosen slot', () => {
  const plan = chart({ edge: c => [c+40, c+40, c+40] });
  const slot = plan.recipes.find(r => r.id === 2);
  assert.equal(slot.steps[0].pen, null);
  assert.ok(slot.steps.length >= 3);
  const ink = renderInk(plan, { ...wet, passes: 3, softness: 100 });
  const before = ink.rgba.slice();
  const paper = throughStep(plan, ink, slot, 0);
  const base = throughStep(plan, ink, slot, 1);
  const last = throughStep(plan, ink, slot, slot.steps.length - 1);
  assert.notDeepEqual(paper, base);
  assert.notDeepEqual(base, last);
  assert.deepEqual(last, before);
  assert.deepEqual(ink.rgba, before);
  for (let i = 0; i < plan.ids.length; i++) {
    const p = i*4;
    if (plan.ids[i] === slot.id) {
      assert.ok(paper.subarray(p, p+3).every(c => c >= 245));
      if (plan.zones[i] !== 0) continue;
    }
    assert.deepEqual(paper.subarray(p, p+4), before.subarray(p, p+4));
    assert.deepEqual(base.subarray(p, p+4), before.subarray(p, p+4));
  }
});

test('a third stroke can soften compatible cloth colours, but skips black and glossy joins', () => {
  const plan = chart();
  const cloth = plan.recipes.find(r => r.id === 1);
  const [light, mid, shadow] = cloth.steps.map(s => s.pen.code);
  const settings = { ...wet, passes: 3 };
  const lessons = renderInk(plan, settings).lessons.get(cloth.id);
  assert.equal(shadow, '120');
  assert.deepEqual(lessons[1].codes, [light, mid, light]);
  assert.deepEqual(lessons[2].codes, [mid, shadow]);
  const glossy = { ...plan, recipes: plan.recipes.map(r => ({ ...r, finish: 'Messing' })) };
  assert.deepEqual(renderInk(glossy, settings).lessons.get(cloth.id)[1].codes, [light, mid]);
});

test('legacy and malformed ink settings are normalized before entering the model', () => {
  assert.deepEqual(normalizeInk(undefined), wet);
  assert.deepEqual(normalizeInk({ passes: 999, softness: -1 }), { ...wet, softness: 0 });
  assert.deepEqual(normalizeInk({ softness: 110, wet: false }), { ...wet, softness: 100, wet: false });
  assert.deepEqual(normalizeInk({ softness: NaN }), wet);
});

test('a thin base is suggested and masked only if it improves a compatible shadow', () => {
  const steps = ['BGY24', 'B115'].map(code => ({
    count: 2, pen: honolulu.find(p => p.code === code), target: [50, 84, 94],
  }));
  const r = { id:1, finish:'Bomull', steps };
  const plan = { recipes:[r], ids:[1,1,1,1], zones:[0,0,1,1], tones:[128,128,85,85] };
  const ink = renderInk(plan, wet);
  assert.deepEqual([...ink.joins], [0,0,1,1]);
  assert.equal(ink.lessons.get(1)[1].overlap, 2);
  assert.deepEqual(ink.lessons.get(1)[1].codes, ['BGY24', 'B115']);
  // The preview already shows the thin undercoat before the shadow tint.
  // A second instruction to lay it down would make this a three-pass lesson.
  for (const mode of [true, false]) {
    const [start, finish] = renderInk(plan, { ...wet, wet:mode }).lessons.get(1);
    assert.equal(start.undercoat, true);
    assert.equal(finish.undercoat, false);
    assert.match(start.text, /ett tynt lag med BGY24/);
    assert.doesNotMatch(finish.text, /Legg BGY24/);
    assert.match(finish.text, /B115.*BGY24 fra forrige trinn/);
  }
  const baseLesson = renderInk({ ...plan, tones:[144,105,85,85] }, wet).lessons.get(1)[0];
  assert.equal(baseLesson.undercoat, true);
  assert.deepEqual(baseLesson.codes, ['BGY24']);
  assert.doesNotMatch(baseLesson.text, /opptil|Forsterk/);
  const base = throughStep(plan, ink, r, 0);
  assert.equal(base[4*2], 0x73);
  assert.ok(ink.rgba[4*2] < base[4*2]);
  for (const setting of [{...wet, passes:1}, {...wet, softness:0}]) {
    assert.deepEqual([...renderInk(plan, setting).joins], [0,0,0,0]);
  }
  steps[1].target = [13,94,149];
  const direct = renderInk(plan, wet);
  assert.deepEqual([...direct.joins], [0,0,0,0]);
  assert.deepEqual(direct.lessons.get(1)[1].codes, ['B115']);
  assert.equal(direct.lessons.get(1)[0].undercoat, false);
});

test('single exercise includes only the chosen slot, with an outline, marked steps and safe names', () => {
  const plan = chart({ edge: () => [255, 255, 255] });
  const ink = renderInk(plan, wet);
  const cloth = plan.recipes.find(r => r.id === 1);
  const trim = plan.recipes.find(r => r.id === 2);
  const html = exercisePage({ ...cloth, name:'<script>Dyne & pute</script>' },
    'Dagslys', ink, 'outline.png', cloth.steps.map((_, i) => 'step'+i+'.png'));
  assert.match(html, /&lt;script&gt;Dyne &amp; pute/);
  assert.doesNotMatch(html, /<script|<table|Kant/);
  assert.match(html, /src="outline.png"/);
  assert.equal(html.split('<li>').length - 1, cloth.steps.length);
  cloth.steps.forEach(({ pen }, i) => {
    assert.ok(html.includes('src="step'+i+'.png"'));
    assert.ok(html.includes('>'+pen.code+'</b>') && html.includes('eldre '+pen.old));
  });
  const white = exercisePage(trim, 'Natt', ink, 'outline.png', ['paper.png']);
  assert.match(white, /La det lilla feltet stå hvitt/);
  assert.doesNotMatch(white, /eldre /);
});

test('hidden wetness and softness settings cannot change a single pass near white', () => {
  const plan = chart({ edge: c => [c+40, c+40, c+40] });
  const a = renderInk(plan, { ...wet, passes:1 });
  const b = renderInk(plan, { passes:1, wet:false, softness:0 });
  assert.deepEqual(a.rgba,b.rgba);
  assert.deepEqual(a.lessons,b.lessons);
  assert.ok(!a.joins.some(Boolean));
});
