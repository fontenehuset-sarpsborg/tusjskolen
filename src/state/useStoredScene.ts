import { useEffect, useRef, useState } from 'react';
import type { SceneSettings } from '../scene/types';
import { loadScene, saveScene, STORAGE_KEY } from './storage';

export function useStoredScene() {
  const [scene,setScene]=useState(loadScene);
  const [history,setHistory]=useState<SceneSettings[]>([]);
  const [future,setFuture]=useState<SceneSettings[]>([]);
  const [unsaved,setUnsaved]=useState(false);
  const [notice,setNotice]=useState('');
  const base=useRef(scene);

  function retry() {setScene(current=>({...current}));}
  useEffect(()=>{
    function sync(event:StorageEvent) {
      if (event.key===STORAGE_KEY && event.newValue && event.storageArea===localStorage) retry();
    }
    window.addEventListener('storage',sync);
    return ()=>window.removeEventListener('storage',sync);
  },[]);
  useEffect(()=>{
    try {
      const saved=saveScene(scene,base.current);
      base.current=saved;
      if (saved!==scene) {
        // Earlier snapshots predate a change from another tab.
        setFuture([]);
        setHistory([]);
        setScene(saved);
        setNotice('En annen fane endret rommet. Angreloggen er nullstilt.');
      } else if (unsaved) {
        setNotice('Rommet er lagret igjen.');
      }
      setUnsaved(false);
    } catch {
      // Preserve all edits, including those made before the most recent retry.
      setUnsaved(true);
    }
  },[scene]);
  useEffect(()=>{
    if (!unsaved) return;
    const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=true;};
    window.addEventListener('beforeunload',warn);
    return ()=>window.removeEventListener('beforeunload',warn);
  },[unsaved]);
  useEffect(()=>{
    if (!notice) return;
    const timer=setTimeout(()=>setNotice(''),6000);
    return ()=>clearTimeout(timer);
  },[notice]);
  return {scene,setScene,history,setHistory,future,setFuture,unsaved,retry,notice,setNotice};
}
