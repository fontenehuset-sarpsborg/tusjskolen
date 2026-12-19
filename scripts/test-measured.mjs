import assert from 'node:assert/strict';
import test from 'node:test';
import { honolulu } from '../src/engine/markers/honolulu.ts';
import { renderInk, throughStep } from '../src/engine/markers/ink.ts';

// Deliberately synthetic colour controls. The two adjacent bands have
// equal width so their boundary is exactly in the middle of the strip.
const wet = { passes:2, wet:true, softness:100 };
const dry = { ...wet, wet:false };
const ramp = start => Array.from({ length:41 }, (_,i) => start-i);
function patch(rows = [[null,[249]], ['BGY15',ramp(186)], ['BGY24',ramp(144)], ['B115',ramp(102)]]) {
  const steps = rows.map(([code,values,target]) =>
    ({ pen:code ? honolulu.find(p => p.code === code) : null, count:values.length, target }));
  const tones = rows.flatMap(([,values]) => values);
  const zones = rows.flatMap(([,values],j) => values.map(() => j));
  const trim = { id:2, finish:'Tre', steps:[{pen:honolulu.find(p => p.code==='120'),count:1}] };
  return {
    recipes:[{id:1,finish:'Bomull',steps},trim],
    ids:[...tones.map(()=>1),2,0], tones:[...tones,60,0], zones:[...zones,0,0],
  };
}
const profile = (plan,samples) => ({ ...plan, profile:{name:'Test',samples} });
const lesson = (ink,j) => ink.lessons.get(1)[j];
const rgb = (pixels,i) => Array.from(pixels.slice(4*i,4*i+3));

test('only the chosen overlap uses a measured pair and the walkthrough waits for the second pen', () => {
  const plan = patch(), baseline = renderInk(plan, wet);
  const measured = profile(plan, { 'BGY15+BGY24:wet':'#506282' });
  const before = structuredClone(measured);
  const ink = renderInk(measured,wet);
  const recipe = plan.recipes[0];
  assert.deepEqual(measured,before);
  assert.deepEqual(ink.joins,baseline.joins);
  assert.equal(lesson(ink,2).measured, '#506282');
  assert.equal(lesson(ink,2).strip[16], '#506282');
  assert.equal(lesson(ink,3).measured, undefined);
  assert.notDeepEqual(ink.rgba, baseline.rgba);
  assert.deepEqual(throughStep(measured,ink,recipe,1),throughStep(plan,baseline,recipe,1));
  const applied = throughStep(measured,ink,recipe,2);
  for (let i=0; i<plan.ids.length; i++) {
    if (ink.joins[i]===2) assert.deepEqual(rgb(applied,i),rgb(ink.rgba,i));
    else assert.deepEqual(rgb(ink.rgba,i),rgb(baseline.rgba,i));
  }
  assert.deepEqual(renderInk(plan,wet),baseline);
});

test('blends require exact order, drying, actual pass count and an overlap', () => {
  const plan = patch();
  const measured = profile(plan, { 'BGY15+BGY24:dry':'#293245', 'BGY24+BGY15:wet':'#2288bc' });
  assert.deepEqual(renderInk(measured,wet),renderInk(plan,wet));
  assert.equal(lesson(renderInk(measured,dry),2).strip[16],'#293245');
  for (const settings of [{ ...dry, passes:1 }, { ...dry, softness:0 }, { ...dry, passes:3 }])
    assert.deepEqual(renderInk(measured,settings),renderInk(plan,settings));
  const three = { ...wet, passes:3 };
  const back = profile(plan, { 'BGY15+BGY24+BGY15:wet':'#605173' });
  assert.equal(lesson(renderInk(back,three),2).measured,'#605173');
  assert.equal(lesson(renderInk(back,three),2).strip[16],'#605173');
  assert.deepEqual(renderInk(back,wet),renderInk(plan,wet));
  plan.recipes[0].finish = 'Messing';
  assert.deepEqual(renderInk(back,three),renderInk(plan,three));
});

test('repeated passes anchor the dark core but leave reserves, light areas and nearby material untouched', () => {
  const plan = patch([[null,[238]],['BGY15',[190,175,115,75]]]);
  const measured = profile(plan, { 'BGY15+BGY15:wet':'#657283', 'BGY15+BGY15+BGY15:wet':'#405463' });
  for (const [passes,hex,channels] of [[2,'#657283',[101,114,131]],[3,'#405463',[64,84,99]]]) {
    const settings = { ...wet, passes }, ink=renderInk(measured,settings);
    const baseline = renderInk(plan,settings);
    assert.equal(lesson(ink,1).measured,hex);
    assert.deepEqual(rgb(ink.rgba,4),channels);
    for (const i of [0,1,2,5,6]) assert.deepEqual(rgb(ink.rgba,i),rgb(baseline.rgba,i));
    assert.ok(!ink.joins.some(Boolean));
  }
  assert.deepEqual(renderInk(measured,dry), renderInk(plan,dry));
});

test('a measured undercoat uses a light tint and preserves the base in the earlier step', () => {
  const plan = patch([['BGY24',[128,128]],['B115',[85,85],[50,84,94]]]);
  const measured = profile(plan, { 'BGY24+B115:wet':'#243455' });
  const before = renderInk(plan,wet), after = renderInk(measured,wet);
  assert.equal(lesson(after,1).measured,'#243455');
  assert.notDeepEqual(rgb(after.rgba,2),rgb(before.rgba,2));
  const first = throughStep(measured,after,plan.recipes[0],0);
  assert.deepEqual(first,throughStep(plan,before,plan.recipes[0],0));
  assert.ok(after.rgba[8] > 0x24 && after.rgba[8] < first[8]);
});

test('adjacent measured joins taper smoothly to their unblended edges', () => {
  const plan = profile(patch(), {
    'BGY15+BGY15:wet':'#7e8992', 'BGY15+BGY24:wet':'#7e8286', 'BGY24+B115:wet':'#476487',
  });
  const ink = renderInk(plan,wet);
  let boundaries = 0;
  for (let i=2; i<plan.ids.length-2; i++) {
    const a = rgb(ink.rgba,i-1), b = rgb(ink.rgba,i);
    const change = Math.max(...a.map((v,c) => Math.abs(v-b[c])));
    if (ink.joins[i] !== ink.joins[i-1]) {
      boundaries++;
      assert.ok(change <= 2);
    }
    assert.ok(change <= 7);
  }
  assert.equal(boundaries,4);
});
