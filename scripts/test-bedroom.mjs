import test from 'node:test';
import assert from 'node:assert/strict';
import { newest, publishedModel } from './published-model.mjs';
import { bedroomVersion, checkGlb, fetchBedroom, maxBytes } from '../src/scene/bedroom.ts';

test('use the highest approved version, ignoring drafts, paths and Blender sources', () => {
  const list = ['Sovekrok_v9.glb', 'Sovekrok_v10.glb', 'Sovekrok_v11-draft.glb',
    'Sovekrok_v12.blend', '../Sovekrok_v13.glb', 'Sovekrok_v014.glb'];
  assert.equal(newest(list), 'Sovekrok_v10.glb');
  assert.equal(newest([...list, 'Sovekrok_v11.glb']), 'Sovekrok_v11.glb');
  assert.equal(newest([]), undefined);
});

test('fresh manifest under the Pages base and a single, same-origin GLB request', async t => {
  const {file,bytes}=publishedModel('published-models');
  const paths=[];
  const signal=new AbortController().signal;
  t.mock.method(globalThis, 'fetch', async (url,options) => {
    assert.equal(options.mode, 'same-origin');
    assert.equal(options.redirect, 'error');
    assert.equal(options.signal, signal);
    paths.push(url);
    if (url.endsWith('latest.json')) {
      assert.equal(options.cache,'no-store');
      return Response.json({file});
    }
    return new Response(bytes);
  });
  const result=await fetchBedroom('/tusjskolen/',signal);
  assert.equal(result.version,bedroomVersion(file));
  assert.deepEqual(paths,['/tusjskolen/models/latest.json','/tusjskolen/models/'+file]);
  assert.deepEqual(Buffer.from(await result.blob.arrayBuffer()),bytes);
});

test('reject foreign URLs, query strings and missing fingerprints before loading', async t => {
  const {file}=publishedModel('published-models');
  for (const path of ['https://example.org/'+file, '../'+file, file+'?v=4', 'Sovekrok_v1.glb', undefined]) {
    assert.throws(()=>bedroomVersion(path));
  }
  const fetch=t.mock.method(globalThis,'fetch',async()=>Response.json({file:'../'+file}));
  await assert.rejects(fetchBedroom('/',new AbortController().signal));
  assert.equal(fetch.mock.callCount(),1);
});

test('reject missing or oversized releases and truncated local imports', async t => {
  const {file,bytes}=publishedModel('published-models');
  const responses=[new Response(null,{status:404}),Response.json({file}),
    new Response(null,{headers:{'Content-Length':String(maxBytes+1)}})];
  t.mock.method(globalThis,'fetch',async()=>responses.shift());
  for (let i=0;i<2;i++) await assert.rejects(fetchBedroom('/',new AbortController().signal));
  await assert.rejects(checkGlb(new Blob([bytes.subarray(0,32)])));
  await assert.rejects(checkGlb(new Blob(['<html>not a GLB</html>'])));
});
