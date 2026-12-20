import { PrintOutline } from './PrintOutline';
import { readSceneFile } from '../state/sceneFile';
import type { SceneSettings } from '../scene/types';
import { ChevronDown, Download, FileJson, FolderOpen, Images, PenLine, Printer, Redo2, Undo2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface Props {
  undo?:()=>void;
  redo?:()=>void;
  importModel:()=>void;
  openReference:()=>void;
  exportScene:()=>void;
  importScene:(scene:SceneSettings)=>void;
  notify:(text:string)=>void;
}

export function AtelierHeader({undo,redo,importModel,openReference,exportScene,importScene,notify}:Props) {
  const sceneInput=useRef<HTMLInputElement>(null);
  async function load(file:File) {
    if (file.size>8_000_000) {notify('Filen er for stor. Velg en JSON-scene under 8 MB.');return;}
    try {importScene(readSceneFile(await file.text()));}
    catch {notify('Kunne ikke lese scenen. Velg en JSON-fil fra Tusjskolen. Rommet er uendret.');}
  }
  const [open,setOpen]=useState(false);
  const [print,setPrint]=useState(false);
  const files=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if (!open) return;
    function dismiss(e:Event) {
      if (e.target instanceof Node && !files.current?.contains(e.target)) setOpen(false);
    }
    function escape(e:KeyboardEvent) {
      if(e.key==='Escape') {
        e.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener('pointerdown',dismiss);
    document.addEventListener('focusin',dismiss);
    document.addEventListener('keydown',escape,true);
    return ()=>{
      document.removeEventListener('pointerdown',dismiss);
      document.removeEventListener('focusin',dismiss);
      document.removeEventListener('keydown',escape,true);
    };
  },[open]);
  function select(action:()=>void) {
    setOpen(false);
    trigger.current?.focus();
    action();
  }
  return <>
  <header className="topbar">
    <div className="brand"><span className="brandMark"><PenLine size={23}/></span>
      <div><b>Tusjskolen</b><small>Kaninens soverom</small></div>
    </div>
    <div className="headerActions">
      <button onClick={undo} disabled={!undo} title="Angre" aria-label="Angre" aria-keyshortcuts="Control+z Meta+z">
        <Undo2 size={18}/><span>Angre</span>
      </button>
      <button onClick={redo} disabled={!redo} title="Gjør om" aria-label="Gjør om" aria-keyshortcuts="Control+Shift+z Meta+Shift+z Control+y">
        <Redo2 size={18}/><span>Gjør om</span>
      </button>
      <div className="files" ref={files}>
        <input hidden ref={sceneInput} type="file" accept=".json,application/json" onChange={e=>{
          const file=e.target.files?.[0];e.target.value='';if(file) void load(file);
        }}/>
        <button ref={trigger} aria-label="Filer" aria-expanded={open} aria-controls="fileChoices" onClick={()=>setOpen(!open)}>
          <FolderOpen size={17}/>Filer<ChevronDown size={13}/>
        </button>
        <div id="fileChoices" hidden={!open}>
          <button aria-haspopup="dialog" onClick={()=>select(()=>setPrint(true))}>
            <Printer size={16} aria-hidden/>Skriv ut strektegning
          </button>
          <button onClick={()=>select(importModel)}><Upload size={16}/>Åpne GLB</button>
          <button onClick={()=>select(openReference)}><Images size={16}/>V6-bilder</button>
          <button onClick={()=>select(()=>sceneInput.current?.click())}><FileJson size={16}/>Åpne JSON</button>
          <button onClick={()=>select(exportScene)}><Download size={16}/>Eksporter JSON</button>
        </div>
      </div>
    </div>
  </header>
  <PrintOutline open={print} close={()=>{setPrint(false);trigger.current?.focus({preventScroll:true});}}/>
  </>;
}
