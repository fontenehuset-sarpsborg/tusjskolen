import { useEffect, useRef, useState } from 'react';
import type { SceneSettings } from '../scene/types';
import type { Surface } from './palettes';
import { diceKey, loadPlan, type RollPlan } from './dice';
import { rollScene } from './edit';
import RollWorker from './roll.worker?worker&inline';
import type { Reply, Request } from './roll.worker';

type Snapshot={scene:SceneSettings; meshes:readonly Surface[]; plan:RollPlan};

export function useDice(scene:SceneSettings,meshes:readonly Surface[],disabled:boolean) {
  const [plan,setPlan]=useState(loadPlan);
  const worker=useRef<Worker|null>(null);
  const serial=useRef(0);
  const ready=useRef<(Snapshot & {winner:SceneSettings|null})|null>(null);
  const enabled=!!plan.mode && !disabled && (plan.lighting || plan.color);

  useEffect(()=>{
    if(!enabled || typeof Worker==='undefined')return;
    try {
      const w=new RollWorker();
      worker.current=w;
      w.onerror=()=>{worker.current=null;w.terminate()};
      return ()=>{worker.current=null;w.terminate()};
    } catch { /* An embedded browser may disallow local workers. */ }
  },[enabled]);

  // Keep a single result warm. Never queue a draw in response to every move
  // of a slider. Only small data objects go to the local worker, no geometry.
  useEffect(()=>{
    const id=++serial.current;
    const w=worker.current;
    if(!enabled || !w)return;
    w.onmessage=({data}:MessageEvent<Reply>)=>{
      if(data.id===id)ready.current={scene,meshes,plan,winner:data.winner};
    };
    const timer=window.setTimeout(()=>{
      const names=meshes.map(m=>typeof m==='string' ? m : {name:m.name,originalColor:m.originalColor});
      w.postMessage({id,scene,meshes:names,plan} satisfies Request);
    },90);
    return ()=>{window.clearTimeout(timer);w.onmessage=null;ready.current=null};
  },[scene,meshes,plan,enabled]);

  function configure(value:RollPlan) {
    setPlan(value);
    try { localStorage.setItem(diceKey,JSON.stringify(value)); } catch { /* Session only. */ }
  }

  function cast(s:SceneSettings) {
    // A fast tap, undo, import or lock change can beat the background work.
    // Recalculate on demand instead of applying a stale scene.
    const saved=ready.current;
    ready.current=null;
    if(saved && saved.scene===s && saved.meshes===meshes && saved.plan===plan)
      return saved.winner??s;
    return rollScene(s,meshes,plan);
  }
  return {plan,configure,cast};
}
