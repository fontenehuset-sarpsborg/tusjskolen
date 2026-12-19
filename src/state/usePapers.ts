import {useEffect, useState} from 'react';
import {emptyCollection, paperKey, readCollection, type Collection} from '../engine/calibration/profile';

const damaged = 'Kunne ikke lese papirprofilene her. Lagrede data er urørt. Sjekk at nettleseren tillater lokal lagring.';
function snapshot() {
  let raw = null;
  try {
    raw = localStorage.getItem(paperKey);
    return {raw, value:readCollection(raw), error:''};
  } catch { return {raw, value:emptyCollection(), error:damaged}; }
}

// Keep photo profiles out of the public scene export, undo stack and GPU key.
export function usePapers() {
  const [state, setState] = useState(snapshot);
  const [history,setHistory] = useState<Collection[]>([]);
  const {value, error} = state;
  const paper = value.profiles[value.active];
  const profile = value.enabled && Object.keys(paper.samples).length ? paper : undefined;

  function refresh() {
    setState(snapshot());
    setHistory([]);
  }
  useEffect(()=>{
    function sync(event:StorageEvent) {
      if (event.key === null || event.key === paperKey) refresh();
    }
    window.addEventListener('storage',sync);
    return ()=>window.removeEventListener('storage',sync);
  },[]);

  function save(next:Collection,undo=false,reset=false) {
    if (error && !reset) throw Error(error);
    const raw = JSON.stringify(next);
    const checked = readCollection(raw);
    try {
      if (localStorage.getItem(paperKey) !== state.raw) {
        refresh();
        throw new Error('conflict');
      }
      localStorage.setItem(paperKey,raw);
    } catch (e) {
      if (e instanceof Error && e.message === 'conflict')
        throw Error('En annen fane endret profilene. Kontroller valgt papir og prøv igjen.');
      throw Error('Kunne ikke lagre. Sjekk ledig plass og tillatelser i nettleseren. Forrige profil er beholdt.');
    }
    setState({raw,value:checked,error:''});
    setHistory(h=>reset ? [] : undo ? h.slice(0,-1) : [...h.slice(-19),value]);
  }
  function undo() {
    if (history.length) save(history[history.length-1],true);
  }
  const corrupt = error ? state.raw : null;
  function reset() {
    if (corrupt!==null) save(emptyCollection(),false,true);
  }
  return {value,paper,profile,error,save,undo,canUndo:history.length>0,corrupt,reset};
}

export type Papers = ReturnType<typeof usePapers>;
