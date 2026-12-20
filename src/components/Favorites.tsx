import { useEffect, useMemo, useRef, useState } from 'react';
import { Heart, BookHeart, Trash2, X } from 'lucide-react';
import type { SceneSettings } from '../scene/types';
import { favoritePrefix, favoriteSettings, favoriteSignature, readFavorites, removeFavorite, restoreSettings, saveFavorite, type Favorite } from '../state/favorites';
import { anchors } from '../state/dice';
import './favorites.css';

type Props = {
  scene: SceneSettings;
  title: string;
  colors: string[];
  change: (scene: SceneSettings)=>void;
};

function lockNames(settings:Favorite['settings']) {
  const names=new Set<string>();
  for (const object of settings.objects) {
    if (object?.locked && Object.values(object.locked).some(Boolean)) names.add(object.name);
  }
  for (const [name,item] of Object.entries(settings.meshOverrides??{})) {
    if (item?.locked) names.add(anchors.find(a=>a.match.test(name))?.label??name);
  }
  return [...names].join(', ');
}

function SavedLocks({settings}:{settings:Favorite['settings']}) {
  const labels=lockNames(settings);
  return labels ? <small className="savedLocks">Med lås · {labels}</small> : null;
}

function load() {
  try {
    const {items,damaged}=readFavorites(localStorage);
    return {items,error:damaged?'En favoritt kunne ikke leses. De andre er bevart.':''};
  } catch {
    return {items:[],error:'Får ikke tilgang til favoritter. Sjekk lokal lagring i nettleseren.'};
  }
}

export function Favorites({scene,title,colors,change}: Props) {
  const [list,setList]=useState(load);
  const [confirm,setConfirm]=useState('');
  const [error,setError]=useState('');
  const dialog=useRef<HTMLDialogElement>(null);
  const signatures=useMemo(()=>new Map(list.items.map(f=>[favoriteSignature(f.settings),f])),[list]);
  const saved=signatures.get(favoriteSignature(favoriteSettings(scene)));
  useEffect(()=>{
    function sync(event:StorageEvent) {
      if (event.key===null || event.key.startsWith(favoritePrefix)) setList(load());
    }
    window.addEventListener('storage',sync);
    return ()=>window.removeEventListener('storage',sync);
  },[]);

  function keep() {
    if (saved) return;
    try {
      saveFavorite(localStorage,favoriteSettings(scene),title,colors);
      setError('');
      setList(load());
    } catch {
      setError('Favoritten ble ikke lagret. Sjekk ledig plass og tillatelser i nettleseren.');
    }
  }
  function open() {
    setError('');
    setConfirm('');
    setList(load());
    dialog.current?.showModal();
  }
  function restore(f:Favorite) {
    try {
      if (saved!==f) change(restoreSettings(scene,f));
      dialog.current?.close();
    } catch {
      setError('Favoritten kunne ikke åpnes. Rommet ditt er uendret.');
    }
  }
  function remove(f:Favorite) {
    try {
      removeFavorite(localStorage,f);
      setList(load());
      setConfirm('');
      setError('');
    } catch {
      setError('Kunne ikke fjerne favoritten. Sjekk lokal lagring i nettleseren.');
    }
  }
  const warning=(error || list.error) && <div className="favoriteWarning" role="alert">{error || list.error}</div>;
  return <>
    <div className="favoriteButtons">
      <button aria-disabled={!!saved} onClick={keep} title={saved?'Lagret som favoritt':'Behold denne'}
        aria-label={saved?'Lagret som favoritt':'Behold denne'}>
        <Heart size={15} fill={saved?'currentColor':'none'}/><span>{saved?'Lagret':'Behold denne'}</span>
      </button>
      <button aria-haspopup="dialog" onClick={open} aria-label="Favoritter" title="Favoritter"
        aria-description={list.items.length+' lagret i denne nettleseren'}>
        <BookHeart size={15}/><span>Favoritter</span>{!!list.items.length && <b aria-hidden="true">{list.items.length}</b>}
      </button>
    </div>
    {warning}
    <dialog ref={dialog} className="favoriteDialog" aria-labelledby="favoriteTitle"
      onClose={()=>setError('')} onClick={e=>{if (e.target===e.currentTarget) dialog.current?.close();}}>
      <div>
        <header>
          <strong id="favoriteTitle">Favoritter</strong>
          <button aria-label="Lukk favoritter" onClick={()=>dialog.current?.close()}><X size={19}/></button>
        </header>
        {warning}
        <p>{list.items.length?'Velg en favoritt for å hente farger, stil, lys og låser til rommet. Du kan angre.':
          'Trykk på hjertet ved terningen for å beholde et rom i denne nettleseren.'}</p>
        {list.items.map(f=><div className="favoriteItem" key={f.key}>
          {confirm===f.key ? <div className="favoriteRemove">
            <strong>Fjerne «{f.title}» fra favoritter?</strong>
            <button onClick={()=>remove(f)}>Fjern</button>
            <button autoFocus onClick={()=>setConfirm('')}>Avbryt</button>
          </div> : <>
            <button className="favoriteOpen" onClick={()=>restore(f)} aria-current={saved===f}>
              <strong>{f.title}{saved===f && <small> · I bruk</small>}</strong>
              <small>{f.settings.stil} · {f.settings.shot && f.settings.shot+' · '}{f.settings.mood}{f.settings.door > 0 && ' · Dør '+f.settings.door+'%'}</small>
              <SavedLocks settings={f.settings}/>
              <small>{new Date(f.time).toLocaleString('nb-NO',{dateStyle:'short',timeStyle:'short'})}</small>
              <span>{f.colors.map((color,i)=><i key={i} style={{backgroundColor:color}}/>)}</span>
            </button>
            <button aria-label={'Fjern '+f.title} onClick={()=>setConfirm(f.key)}><Trash2 size={16}/></button>
          </>}
        </div>)}
      </div>
    </dialog>
  </>;
}
