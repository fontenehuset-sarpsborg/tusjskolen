import test from 'node:test';
import assert from 'node:assert/strict';
import {importProfile, readCollection, sampleKey, calibratedPens, format, append} from '../src/engine/calibration/profile.ts';
import {match} from '../src/engine/markers/match.ts';
import {honolulu} from '../src/engine/markers/honolulu.ts';
import {analyse, planFor} from '../src/engine/markers/markerEngine.ts';
import {defaultScene} from '../src/scene/defaults.ts';

const profile = {name:'Bomull',samples:{BGY24:'#bc2902','BGY24+B115:dry':'#202123'}};

test('a saved swatch changes the solver, with unchanged codes and digital fallback on other colours',()=>{
  const rows = [[{r:188,g:41,b:2,count:50}]];
  const palette = calibratedPens(profile);
  const selected = match(rows,72,palette)[0][0];
  assert.equal(selected.code,'BGY24');
  assert.equal(selected.old,'CGII07');
  assert.equal(selected.hex,'#bc2902');
  assert.equal(palette.filter((p,i)=>p!==honolulu[i]).length,1);
  assert.notEqual(match(rows,72)[0][0].code,selected.code);
  assert.deepEqual(calibratedPens(),honolulu);
  const data=analyse({
    width:20,height:20,ids:new Uint32Array(400).fill(1),
    rgba:Uint8Array.from({length:1600},(_,i)=>[188,41,2,255][i%4]),
    surfaces:[{id:1,name:'Test',material:'Lin',category:null}],
  }, {...defaultScene,illustration:false});
  const original=planFor(data,18);
  const measured=planFor(data,18,profile);
  assert.deepEqual(measured.pens,[selected]);
  assert.deepEqual(measured.ids,original.ids);
  assert.deepEqual(measured.tones,original.tones);
  assert.deepEqual(planFor(data,18),original);
});

test('profile import cannot replace another paper or keep private photo fields',()=>{
  const old = readCollection(null);
  const p = importProfile(JSON.stringify({format,...profile,image:'discard',camera:'discard'}));
  const a=append(old,p), b=append(a,p);
  assert.deepEqual(p,profile);
  assert.equal(old.profiles.length,1);
  assert.deepEqual(b.profiles[1],profile);
  assert.equal(b.profiles[2].name,'Bomull (2)');
  assert.deepEqual(readCollection(JSON.stringify(b)),b);
  assert.equal(sampleKey(['B115'],true),'B115');
  assert.equal(sampleKey(['BGY24','B115'],false),'BGY24+B115:dry');
  assert.equal(sampleKey(['BGY24','B115','BGY24'],true),'BGY24+B115+BGY24:wet');
});

test('reject malformed local storage, non-pigment pens, unknown sequences and unsafe names',()=>{
  for (const v of ['{','{}','null','{"profiles":[],"active":0,"enabled":true}']) assert.throws(()=>readCollection(v));
  const raw=changes=>JSON.stringify({format,...profile,...changes});
  for(const key of ['0','123XYZ','B115:dry','B115+BGY24','BGY24+B115:bad','BGY24+B115:wet:dry',
      'B115+B115+B115+B115:wet','__proto__','constructor','B115+0:wet']) {
    assert.throws(()=>importProfile(raw({samples:{[key]:'#aabbcc'}})));
  }
  for(const changes of [{name:'<svg>'},{name:''},{name:'a'.repeat(49)},{samples:{B115:'red'}},
      {samples:{B115:'#fff000;'}},{samples:null},{format:'test'}]) assert.throws(()=>importProfile(raw(changes)));
});
