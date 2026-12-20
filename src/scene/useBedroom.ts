import { useEffect, useRef, useState } from 'react';
import { checkGlb, fetchBedroom } from './bedroom';
import { readLocalModel, saveLocalModel, forgetLocalModel, localCopy, type LocalModel } from './modelStore';

type Published = Awaited<ReturnType<typeof fetchBedroom>>;

export function useBedroom() {
  // undefined = awaiting startup, null = no model from this source.
  const [published,setPublished] = useState<Published>();
  const [saved,setSaved] = useState<LocalModel|null>();
  // The copy on screen stays put if another tab changes the stored copy.
  const [session,setSession] = useState<LocalModel|null>(null);
  const local = session ?? saved;
  const [showLocal,setShowLocal] = useState(false);
  const [candidate,setCandidate] = useState<LocalModel|null>(null);
  const [mapped,setMapped] = useState<{url:string;blob:Blob}|null>(null);
  const [message,notify] = useState<string|null>('');
  const [failed,setFailed] = useState(false);
  const [attempt,setAttempt] = useState(0);
  const generation = useRef(0);
  const channel = useRef<BroadcastChannel|null>(null);
  const reading = useRef(0);

  function refresh() {
    const id=++reading.current;
    readLocalModel().then(copy=>{
      if(id===reading.current) setSaved(old=>old && old.revision===copy?.revision ? old : copy);
    }).catch(()=>{ if(id===reading.current) setSaved(old=>old ?? null); });
  }
  useEffect(()=>{
    // Events are hints only. A stale tab can never delete based on a message.
    try {
      channel.current=new BroadcastChannel('tusjskolen-model');
      channel.current.onmessage=refresh;
    } catch { /* Tab focus still checks IndexedDB when channels are unavailable. */ }
    const restore=(e:PageTransitionEvent)=>{if(e.persisted)refresh();};
    window.addEventListener('focus',refresh);
    window.addEventListener('pageshow',restore);
    refresh();
    return ()=>{
      ++reading.current;
      channel.current?.close();
      channel.current=null;
      window.removeEventListener('focus',refresh);
      window.removeEventListener('pageshow',restore);
    };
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
  const selected = showLocal ? local : published===undefined ? undefined : published ?? local;
  const source = candidate ?? selected;
  const blob = source && source.blob;
  const isDefault = !!published && published.blob===blob;
  const modelUrl = mapped && mapped.blob===blob ? mapped.url : null;
  const calibrationKey = !modelUrl || !source ? undefined :
    'revision' in source ? 'local-'+source.revision : source.version;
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
    setCandidate(localCopy(file));
    notify('Kontrollerer modellen …');
  }

  async function result(ok:boolean) {
    if (candidate) {
      setCandidate(null);
      if (!ok) {
        notify('Kunne ikke åpne GLB. Ingen lagret modell ble erstattet.');
        return;
      }
      setSession(candidate);
      setShowLocal(true);
      const id=generation.current;
      try {
        await saveLocalModel(candidate);
        ++reading.current;
        setSaved(candidate);
        channel.current?.postMessage('changed');
        if(id===generation.current)notify(null);
      } catch {
        if(id===generation.current)notify('Modellen vises nå, men kunne ikke lagres lokalt.');
      }
    } else if (!ok && isDefault) {
      setFailed(true);setPublished(null);
    } else if (!ok) {
      setSession(null);setSaved(null);setShowLocal(false);
      notify('Kunne ikke åpne lokal modell. Kontroller WebGL eller velg en annen GLB.');
    } else if(!isDefault && local) {
      setSession(local);
    }
  }

  function switchSource(toLocal:boolean) {
    ++generation.current;
    if(toLocal && local) setSession(local);
    if(!toLocal && session && session.revision===saved?.revision) setSession(null);
    setCandidate(null);setShowLocal(toLocal);notify('');
  }
  async function remove() {
    if(!local)return;
    switchSource(false);
    const id=generation.current;
    setSession(null);
    setSaved(null);
    ++reading.current;
    try {
      const removed=await forgetLocalModel(local.revision);
      if(removed)channel.current?.postMessage('changed');
      if(id===generation.current)notify(removed ? 'Lokal modell fjernet.' :
        'Modellen er lukket. Ingen annen kopi ble slettet.');
    } catch {
      if(id===generation.current)notify('Modellen er lukket, men kunne ikke fjernes fra lokal lagring.');
    } finally {
      refresh();
    }
  }
  function retry() {
    switchSource(false);setFailed(false);setPublished(undefined);setAttempt(n=>n+1);
  }
  const outdated = session && session.revision!==saved?.revision;
  const status = message || (outdated
    ? 'Den lokale modellen finnes bare i denne fanen. Last siden på nytt for å se hva som er lagret.'
    : message===null ? 'Modellen er lagret lokalt i denne nettleseren.' : '');
  return {
    modelUrl, calibrationKey, isDefault, version:published?.version, hasLocal:!!local, checking:!!candidate,
    loading:blob===undefined || (!!blob && !modelUrl), message:status, notify, failed,
    open, result, remove, switchSource, retry,
  };
}
