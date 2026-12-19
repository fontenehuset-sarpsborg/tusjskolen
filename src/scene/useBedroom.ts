import { useEffect, useRef, useState } from 'react';
import { checkGlb, fetchBedroom } from './bedroom';
import { readLocalModel, saveLocalModel, forgetLocalModel } from './modelStore';

type Published = Awaited<ReturnType<typeof fetchBedroom>>;

export function useBedroom() {
  // undefined = awaiting startup, null = no model from this source.
  const [published,setPublished] = useState<Published>();
  const [local,setLocal] = useState<Blob|null>();
  const [showLocal,setShowLocal] = useState(false);
  const [candidate,setCandidate] = useState<File|null>(null);
  const [mapped,setMapped] = useState<{url:string;blob:Blob}|null>(null);
  const [message,notify] = useState('');
  const [failed,setFailed] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const generation = useRef(0);
  const localChanged = useRef(false);

  useEffect(()=>{
    let alive=true;
    readLocalModel().then(blob=>{
      if (alive && !localChanged.current) setLocal(blob);
    }).catch(()=>{ if (alive && !localChanged.current) setLocal(null); });
    return ()=>{alive=false;};
  },[]);

  useEffect(()=>{
    let alive=true;
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),30000);
    fetchBedroom(import.meta.env.BASE_URL,controller.signal).then(result=>{
      if (alive) setPublished(result);
    }).catch(()=>{
      if (alive) {setPublished(null);setFailed(true);}
    }).finally(()=>clearTimeout(timeout));
    return ()=>{alive=false;clearTimeout(timeout);controller.abort();};
  },[attempt]);

  // A local file is a deliberate override for this session only. Keep its bytes
  // separate from the release, including when a network request completes late.
  const selected = showLocal ? local : published===undefined ? undefined : published?.blob ?? local;
  const blob = candidate ?? selected;
  const isDefault = !!published && published.blob===blob;
  const modelUrl = mapped && mapped.blob===blob ? mapped.url : null;
  useEffect(()=>{
    if (!blob) {setMapped(null);return;}
    const url=URL.createObjectURL(blob);
    setMapped({url,blob});
    return ()=>URL.revokeObjectURL(url);
  },[blob]);

  async function open(file:File, beforeSwitch:()=>void) {
    const id=++generation.current;
    if (!file.name.toLowerCase().endsWith('.glb')) {
      notify('Velg en .glb-fil under 100 MB.');return;
    }
    try {await checkGlb(file);}
    catch(e) {if (generation.current===id) notify((e as Error).message);return;}
    if (generation.current!==id) return;
    beforeSwitch();
    setCandidate(file);
    notify('Kontrollerer modellen …');
  }

  async function result(ok:boolean) {
    if (candidate) {
      setCandidate(null);
      if (!ok) {
        notify('Kunne ikke åpne GLB. Ingen lagret modell ble erstattet.');
        return;
      }
      localChanged.current=true;
      setLocal(candidate);
      setShowLocal(true);
      const id=generation.current;
      try {
        await saveLocalModel(candidate);
        if(id===generation.current)notify('Modellen er lagret lokalt i denne nettleseren.');
      } catch {
        if(id===generation.current)notify('Modellen vises nå, men kunne ikke lagres lokalt.');
      }
    } else if (!ok && isDefault) {
      setFailed(true);setPublished(null);
    } else if (!ok) {
      setLocal(null);setShowLocal(false);
      notify('Kunne ikke åpne lokal modell. Kontroller WebGL eller velg en annen GLB.');
    }
  }

  function switchSource(toLocal:boolean) {
    ++generation.current;
    setCandidate(null);setShowLocal(toLocal);notify('');
  }
  async function remove() {
    switchSource(false);
    const id=generation.current;
    localChanged.current=true;
    setLocal(null);
    notify('Lokal modell fjernet.');
    try {await forgetLocalModel();}
    catch {if(id===generation.current)notify('Modellen er lukket, men kunne ikke fjernes fra lokal lagring.');}
  }
  function retry() {
    switchSource(false);setFailed(false);setPublished(undefined);setAttempt(n=>n+1);
  }
  return {
    modelUrl, isDefault, version:published?.version, hasLocal:!!local, checking:!!candidate,
    loading:blob===undefined || (!!blob && !modelUrl), message, notify, failed,
    open, result, remove, switchSource, retry,
  };
}
