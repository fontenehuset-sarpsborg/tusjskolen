import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultScene} from '../src/scene/defaults.ts';
import {editMesh} from '../src/state/edit.ts';
import {favoriteSignature, saveFavorite, readFavorites, removeFavorite, favoriteSettings, restoreSettings} from '../src/state/favorites.ts';

class Store extends Map {
  get length() { return this.size; }
  key(n) { return Array.from(this.keys())[n] ?? null; }
  getItem(key) { return this.get(key) ?? null; }
  setItem(key,value) { this.set(key,value); }
  removeItem(key) { this.delete(key); }
}
const colors = ['#466a8c','#a7ca7a','#012f2d','#635239','#890078'];

test('a favorite restores the room, preserving the current view and calibration', () => {
  const store = new Store();
  const edited = editMesh({...defaultScene,markerLimit:4,light:12},'Dyne • Fluffy',
    {material:'Silke',color:'#466a8c',locked:true});
  saveFavorite(store, favoriteSettings(edited), 'Høst', colors);
  const [fav] = readFavorites(store).items;
  const current = {...defaultScene,selected:'lamp',illustration:false,line:{...defaultScene.line,x:5},
    alignments:{local:{x:1}}};
  const restored = restoreSettings(current,fav);
  assert.deepEqual(restored,{...edited,selected:'lamp',illustration:false,line:current.line,alignments:current.alignments});
  for (const key of ['alignments','selected','illustration','line'])
    assert.ok(!(key in favoriteSettings(current)));
  assert.deepEqual(favoriteSettings(restored),favoriteSettings(edited));
});

test('two tabs adding favorites do not overwrite each other or unrelated storage', () => {
  const store = new Store([['other','unchanged']]);
  const scene = favoriteSettings(defaultScene);
  saveFavorite(store,scene,'A',colors);
  const [a] = readFavorites(store).items;
  saveFavorite(store,{...scene,light:23},'B',colors);
  assert.equal(readFavorites(store).items.length,2);
  removeFavorite(store,a);
  assert.deepEqual(readFavorites(store).items.map(f=>f.title),['B']);
  assert.equal(store.get('other'),'unchanged');
});

test('a failed write or invalid record does not erase earlier favorites', () => {
  const store = new Store();
  const scene = favoriteSettings(defaultScene);
  saveFavorite(store,scene,'A',colors);
  const [a] = readFavorites(store).items;
  store.set(a.key+'broken','{');
  saveFavorite(store,{...scene,stil:{bad:true}},'Invalid style',colors);
  saveFavorite(store,{...scene,door:'0'},'Invalid door',colors);
  store.setItem = () => { throw Error('quota'); };
  assert.throws(()=>saveFavorite(store,{...scene,light:0},'B',colors),/quota/);
  const result = readFavorites(store);
  assert.deepEqual(result.items,[a]);
  assert.equal(result.damaged,true);
  assert.equal(store.get(a.key+'broken'),'{');
});

test('a restored room stays marked as a favorite regardless of optional key order', () => {
  const settings=favoriteSettings({...defaultScene,paletteHistory:[],paletteTitle:'Blå + gul'});
  const restored=restoreSettings(defaultScene,{settings});
  assert.equal(favoriteSignature(favoriteSettings(restored)),favoriteSignature(settings));
});

test('previously saved favorites keep the 3D style and are still recognised on reopening', () => {
  const store=new Store();
  const old={...favoriteSettings(defaultScene),stil:undefined,door:undefined};
  saveFavorite(store,old,'Dagslys',colors);
  const [fav]=readFavorites(store).items;
  const restored=restoreSettings({...defaultScene,door:50,stil:'Blåtime'},fav);
  assert.equal(restored.stil,'3D');
  assert.equal(restored.door,0);
  assert.equal(favoriteSignature(fav.settings),favoriteSignature(favoriteSettings(restored)));
});
