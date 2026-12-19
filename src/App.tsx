import { Calibration, ProfileButton } from './components/calibration/Calibration';
import { usePapers } from './state/usePapers';
import { useMarkerGuide } from './engine/markers/useMarkerGuide';
import { GuideButton, GuidePanel, GuideToolbar } from './components/MarkerGuide';
import {useInspector} from './components/useInspector';
import {Controls} from './components/Controls';
import {preset} from './engine/lighting/presets';
import {editGroup,editMesh,rollMesh,roll,rollScene as randomScene,colorOptions,moods} from './state/edit';
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent, type PointerEvent } from 'react';
import { ArrowLeft, ArrowRight, Dice5, Download, Layers3, Lightbulb, Lock, Upload, Palette, RotateCcw, SlidersHorizontal, Sparkles, Unlock, WandSparkles, X } from 'lucide-react';
import type { ObjectSettings, SceneObjectId, SceneSettings } from './scene/types';
import { allMaterials } from './engine/materials/library';
import { loadScene, saveScene, STORAGE_KEY } from './state/storage';
import type { BlenderMeshSelection } from './components/ThreeScene';
// The Blender engine is loaded only when a GLB is opened, keeping the atelier usable even if WebGL is unsupported.
const ThreeScene = lazy(() => import('./components/ThreeScene'));
import { readLocalModel, saveLocalModel, forgetLocalModel } from './scene/modelStore';

type Tab = 'Farge' | 'Materiale' | 'Teknikk';
const v6Names = ['Åpen dør','Dag','Direkte','Indirekte','Fluffy','Klassisk','Veske','Fra siden','Kanin','Nattbord','Rom','Vegglampe','Gardin'];
function App() {
  const [scene, setScene] = useState<SceneSettings>(loadScene);
  const [calibrate,setCalibrate]=useState(false);
  const [group,setGroup]=useState(false);
  const [tab, setTab] = useState<Tab>('Farge');
  const [v6Images,setV6Images] = useState<string[]>([]);
  const [v6Index,setV6Index] = useState(0);
  const [v6Lineart,setV6Lineart] = useState(0);
  const v6Input = useRef<HTMLInputElement>(null);
  const glbInput = useRef<HTMLInputElement>(null);
  const [modelBlob,setModelBlob] = useState<Blob | null>(null);
  const [modelUrl,setModelUrl] = useState<string | null>(null);
  const [meshSelection,setMeshSelection] = useState<BlenderMeshSelection | null>(null);
  const [zoomHost,setZoomHost]=useState<HTMLDivElement|null>(null);
  const [meshList,setMeshList]=useState<BlenderMeshSelection[]>([]);
  const importId=useRef(0);
  const startupSuperseded=useRef(false);
  const pending=useRef<{file:File;previous:Blob|null}|null>(null);
  const [modelMessage,setModelMessage] = useState('');
  useEffect(() => {
    let mounted=true;
    readLocalModel().then(blob=>{
      if(!mounted || !blob || startupSuperseded.current)return;
      if(pending.current)pending.current.previous ??= blob;
      else setModelBlob(blob);
    }).catch(()=>{});
    return ()=>{mounted=false;};
  },[]);
  useEffect(() => {
    if (!modelBlob){setModelUrl(null);return;}
    const url=URL.createObjectURL(modelBlob);
    setModelUrl(url);
    return ()=>URL.revokeObjectURL(url);
  },[modelBlob]);
  const [inspector, setInspector] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [history, setHistory] = useState<SceneSettings[]>([]);
  const [position, setPosition] = useState({x: 0, y: 0});
  useEffect(()=>{const reset=()=>setPosition({x:0,y:0});window.addEventListener("resize",reset);return ()=>window.removeEventListener("resize",reset)},[]);
  const inspectorRef=useInspector(inspector,setPosition);
  const drag = useRef<{x:number;y:number;ox:number;oy:number}|null>(null);
  const lastScene = useRef(scene);
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === STORAGE_KEY && event.newValue && event.storageArea === localStorage) {
        // Trigger a fresh read without discarding pending local edits.
        setScene(current => ({ ...current }));
      }
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => {
    const saved = saveScene(scene, lastScene.current);
    lastScene.current = saved;
    if (saved !== scene) {
      // Earlier undo snapshots predate another tab's changes.
      setHistory([]);
      setScene(saved);
    }
  }, [scene]);
  const selected = useMemo(() => scene.objects.find((item) => item.id === scene.selected)!, [scene]);
  const modelActive=Boolean(modelUrl && !v6Images.length);
  const papers = usePapers();
  const [measuring,setMeasuring] = useState(false);
  const guide=useMarkerGuide(scene,modelUrl,papers.profile);
  const guideCodes = guide.recipe && guide.ink?.lessons.get(guide.recipe.id)?.[guide.step]?.codes;
  const paperButton = <ProfileButton book={papers} open={()=>setMeasuring(true)}/>;
  const sidebar = useRef<HTMLElement>(null);
  const wasGuiding = useRef(false);
  useLayoutEffect(() => {
    const el = sidebar.current;
    if (el && wasGuiding.current !== guide.active) {
      el.scrollTop = 0;
      if (!guide.active) el.querySelector<HTMLButtonElement>('.guideOpen')?.focus({preventScroll:true});
    }
    wasGuiding.current = guide.active;
  }, [guide.active]);
  function openGuide() {
    setInspector(false);
    setAdvanced(false);
    setCalibrate(false);
    setModelMessage('');
    guide.open(meshSelection ? {name:meshSelection.name, material:meshSelection.originalMaterial, category:meshSelection.category}
      : {category:scene.selected});
  }
  const target=modelActive?meshSelection:null;
  const meshActive=group?null:target;
  const meshOverride=meshActive ? scene.meshOverrides?.[meshActive.name] : undefined;
  const pickedColor=meshActive ? (meshOverride?.color===null?meshActive.originalColor:meshOverride?.color||(meshActive.category&&scene.colorOverrides?.[meshActive.category])||meshActive.originalColor) : selected.color;
  const finish=meshActive?(meshOverride?.material===null?'':meshOverride?.material||(meshActive.category&&scene.materialOverrides?.[meshActive.category])||''):modelActive?scene.materialOverrides?.[selected.id]||'':selected.material;
  const categoryLocked=Boolean(meshActive?.category&&selected.locked.all);
  const pickedLocked=meshActive?Boolean(meshOverride?.locked):selected.locked.color;
  const rangeDrag=useRef<'idle'|'started'|'recorded'>('idle');
  useEffect(()=>{
    const end=()=>{rangeDrag.current='idle'};
    window.addEventListener('pointerup',end);
    window.addEventListener('pointercancel',end);
    window.addEventListener('blur',end);
    return ()=>{
      window.removeEventListener('pointerup',end);
      window.removeEventListener('pointercancel',end);
      window.removeEventListener('blur',end);
    };
  },[]);
  function update(change:(s:SceneSettings)=>SceneSettings){
    const next=change(scene);
    if(next===scene)return;
    if(rangeDrag.current!=='recorded')setHistory(h=>[...h.slice(-39),scene]);
    if(rangeDrag.current==='started')rangeDrag.current='recorded';
    setScene(next);
  }
  function updateObject(id:SceneObjectId,patch:Partial<ObjectSettings>){
    update(s=>editGroup(s,id,patch));
  }
  function changePickedColor(color:string) {
    if(meshActive)update(s=>editMesh(s,meshActive.name,{color}));
    else updateObject(selected.id,{color});
  }
  function lockPickedColor() {
    if(meshActive)update(s=>editMesh(s,meshActive.name,{locked:!pickedLocked}));
    else lock('color');
  }
  function selectBlenderMesh(selection:BlenderMeshSelection) {
    guide.forget();
    setMeshSelection(selection);setGroup(false);
    if(selection.category)setScene(s=>({...s,selected:selection.category!}));
    setInspector(true);
    setTab('Farge');
  }
  async function openGlbFile(file:File) {
    if(!file.name.toLowerCase().endsWith('.glb') || file.size>100_000_000) {
      setModelMessage('Velg en .glb-fil under 100 MB.');return;
    }
    const id=++importId.current;
    const header=new DataView(await file.slice(0,20).arrayBuffer());
    if(id!==importId.current)return;
    if(header.byteLength<4 || header.getUint32(0,true)!==0x46546c67) {
      setModelMessage('Filen ser ikke ut til å være en gyldig GLB. Eksporter som glTF Binary i Blender.');return;
    }
    // Reject truncated GLBs before unmounting the current camera and inspector.
    if(header.byteLength<20 || header.getUint32(4,true)!==2 ||
       header.getUint32(8,true)!==file.size || header.getUint32(16,true)!==0x4e4f534a ||
       header.getUint32(12,true)>file.size-20){
      setModelMessage('Ufullstendig GLB. Ingen lagret modell ble erstattet.');return;
    }
    guide.close();
    pending.current={file,previous:pending.current?pending.current.previous:modelBlob};
    setMeshList([]);setInspector(false);setCalibrate(false);setModelBlob(file);setMeshSelection(null);setV6Images([]);
    setModelMessage('Kontrollerer modellen …');
  }
  async function modelResult(ok:boolean){
    const request=pending.current;
    if(!request||request.file!==modelBlob)return;
    pending.current=null;
    if(!ok){
      setModelBlob(request.previous);
      setModelMessage('Kunne ikke åpne GLB. Ingen lagret modell ble erstattet.');
      return;
    }
    startupSuperseded.current=true;
    const id=importId.current;
    try{
      await saveLocalModel(request.file);
      if(id===importId.current)setModelMessage('Modellen er lagret lokalt i denne nettleseren.');
    }catch{
      if(id===importId.current)setModelMessage('Modellen vises nå, men kunne ikke lagres lokalt.');
    }
  }
  async function chooseGlb(e:ChangeEvent<HTMLInputElement>) {
    const file=e.target.files?.[0];
    if(file)await openGlbFile(file);
    e.target.value='';
  }
  function dropGlb(e:DragEvent<HTMLElement>){
    e.preventDefault();
    const file=e.dataTransfer.files[0];
    if(file)void openGlbFile(file);
  }
  async function removeGlb(){
    const id=++importId.current;startupSuperseded.current=true;pending.current=null;setMeshList([]);setInspector(false);setModelBlob(null);setMeshSelection(null);setModelMessage('Lokal modell fjernet.');
    try{await forgetLocalModel();}catch{if(id===importId.current)setModelMessage('Modellen er lukket, men kunne ikke fjernes fra lokal lagring.');}
  }
  function lock(key: keyof ObjectSettings['locked']) { updateObject(selected.id, {locked:{...selected.locked,[key]:!selected.locked[key]}}); }
  function rollObject(){
    if(meshActive){
      update(s=>rollMesh(s,meshActive.name));
    }else if(!selected.locked.all)update(s=>editGroup(s,selected.id,roll(selected.locked),true));
  }
  function rollScene(){update(randomScene)}
  function undo(){
    const previous=history.at(-1);
    if(previous){setHistory(h=>h.slice(0,-1));setScene({...previous,selected:scene.selected})}
  }
  useEffect(()=>{
    function shortcuts(e:KeyboardEvent){
      if(measuring || e.defaultPrevented || e.isComposing)return;
      if(e.key==='Escape' && guide.active){guide.close();return;}
      if(e.key==='Escape' && inspector){setInspector(false);return;}
      if(!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||e.key.toLowerCase()!=='z')return;
      if(e.target instanceof HTMLElement && e.target.closest('textarea,[contenteditable=true],input:not([type=range])'))return;
      if(history.length){e.preventDefault();undo();}
    }
    document.addEventListener('keydown',shortcuts);
    return ()=>document.removeEventListener('keydown',shortcuts);
  },[history,inspector,scene.selected,guide.active,measuring]);
  function startDrag(e: PointerEvent) { if((e.target as HTMLElement).closest('button'))return; drag.current={x:e.clientX,y:e.clientY,ox:position.x,oy:position.y};(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }
  function moveDrag(e: PointerEvent) {if(!drag.current)return;
 const box=e.currentTarget.parentElement!.getBoundingClientRect();
 const x=drag.current.ox+e.clientX-drag.current.x,y=drag.current.oy+e.clientY-drag.current.y;
 setPosition({x:Math.max(position.x-box.left,Math.min(x,position.x+innerWidth-box.right)),y:Math.max(position.y-box.top,Math.min(y,position.y+innerHeight-box.bottom))});}
  async function importV6(e:ChangeEvent<HTMLInputElement>){
    const file=e.target.files?.[0];if(!file)return;
    if(file.size>30_000_000){window.alert('Filen er for stor (maks 30 MB).');return;}
    const text=await file.text();
    const matches=[...text.matchAll(/data:image\/(?:png|webp);base64,[A-Za-z0-9+/=]+/g)].map(m=>m[0]);
    if(matches.length!==14){window.alert('Fant ikke de 14 bildefilene fra Sovekrok V6. Velg originalfilen Sovekrok_v6.html.');return;}
    guide.close();
    setV6Images(matches);setV6Index(0);setV6Lineart(0);setMeshSelection(null);
    e.target.value='';
  }
  function exportState(){const content=JSON.stringify(scene,null,2);const blob=new Blob([content],{type:'application/json'});const url=URL.createObjectURL(blob);const anchor=document.createElement('a');anchor.href=url;anchor.download='tusjskolen-scene.json';anchor.click();URL.revokeObjectURL(url);}
  return <div className="app" onPointerDownCapture={e=>{
    rangeDrag.current=e.target instanceof HTMLInputElement && e.target.type==='range'?'started':'idle';
  }}>
    <header className="topbar"><div className="brand"><span className="brandMark">✳</span><div><b>Tusjskolen</b><small>Kaninens soverom · Atelier</small></div></div><span className="prototype">V0.7 · TUSJMOTOR 3.0</span><div className="headerActions"><input ref={v6Input} type="file" accept=".html,text/html" hidden onChange={importV6}/><input ref={glbInput} type="file" accept=".glb,model/gltf-binary" hidden onChange={chooseGlb}/><button aria-label="Åpne GLB" className="modelImportButton" onClick={()=>glbInput.current?.click()} title="Åpne eller oppdater arbeidsmodellen fra Blender"><Upload size={16}/><span>Åpne GLB</span></button><button onClick={()=>v6Input.current?.click()} title="Åpne eldre V6-bilder fra HTML">V6-bilder</button><button onClick={undo} disabled={!history.length} title="Angre" aria-keyshortcuts="Control+z Meta+z"><RotateCcw size={17}/></button><button onClick={exportState} title="Last ned sceneinnstillinger"><Download size={17}/><span>Eksporter JSON</span></button></div></header>
    {measuring && <Calibration book={papers} initial={guideCodes || []} wet={scene.ink.wet} close={()=>setMeasuring(false)}/>}
    <main className="workspace">
      <aside ref={sidebar} className="sidebar">{guide.active ?
        <GuidePanel paperButton={paperButton} guide={guide} limit={scene.markerLimit} mood={scene.mood} line={scene.line} changeInk={ink=>update(s=>({...s,ink}))} change={markerLimit=>update(s=>({...s,markerLimit}))}/> :
        <><div className="sectionHead">ARBEIDSROM</div><h2>Finn din stemning</h2>{modelActive ? <GuideButton open={openGuide}/> : <p>Åpne en GLB-fil for å lage en tusjguide med Ohuhu Honolulu 72.</p>}{paperButton}<div className="sidebarGroup"><label>Stemning</label><div className="moods">{moods.map(m=><button key={m} aria-pressed={scene.mood===m} className={scene.mood===m?'active':''} onClick={()=>update(s=>({...s,mood:m,lights:preset(m)}))}>{m}</button>)}</div></div><div className="sidebarGroup"><label htmlFor="exposure">Lysstyrke <strong>{scene.light}%</strong></label><input type="range" min="0" max="100" id="exposure" value={scene.light} onChange={e=>update(s=>({...s,light:Number(e.target.value)}))}/></div><div className="sidebarGroup"><label htmlFor="fill">Løft mørke partier <strong>{scene.artistic}%</strong></label><input type="range" min="0" max="100" id="fill" value={scene.artistic} onChange={e=>update(s=>({...s,artistic:Number(e.target.value)}))}/></div>{modelActive&&<Controls scene={scene} change={patch=>update(s=>({...s,...patch}))} calibrate={calibrate} setCalibrate={setCalibrate}/>}<div className="sidebarGroup"><label htmlFor="markerLimit">Tusjgrense <strong>{scene.markerLimit}</strong></label><input type="range" min="3" max="72" id="markerLimit" value={scene.markerLimit} onChange={e=>update(s=>({...s,markerLimit:Number(e.target.value)}))}/></div><button className="fullButton" onClick={rollScene}><Dice5 size={18}/> Kast terningen for hele scenen</button><div className="sideNote"><Sparkles size={16}/> <span>Lyset er en kunstnerisk tilnærming. Fargene på skjermen kan avvike fra tusj på papir.</span></div></>}</aside>
      <section className="stage" onDragOver={e=>e.preventDefault()} onDrop={dropGlb}><div className="stageTop"><div><span className="dot"/> {v6Images.length?'V6 · eldre Blender-referanse (statisk)':guide.active?'Tusjguide · Trykk på en flate':modelActive?'Kaninens soverom · 3D':'Illustrativ skisse – åpne GLB fra Blender'}</div>{modelActive&&<div className="zoomHost" ref={setZoomHost}/>}{guide.active ? <button className="guideClose" onClick={guide.close}><ArrowLeft size={15}/>Til atelieret</button> :
        <button aria-expanded={advanced&&!inspector} onClick={()=>{if(inspector){setInspector(false);setAdvanced(true);}else setAdvanced(v=>!v)}}><SlidersHorizontal size={16}/> {advanced&&!inspector?'Skjul valg':'Vis objektliste'}</button>}</div>{advanced&&<div hidden={inspector} className="objectChips">{modelActive&&meshList.length>0&&<select aria-label="Blender-objekt" value="" onChange={e=>{
        const item=meshList.find(m=>m.name===e.target.value);
        if(item)selectBlenderMesh(item);
      }}><option disabled value="">Velg enkeltobjekt …</option>
      {scene.objects.map(o=>{
        const matches=meshList.filter(m=>m.category===o.id);
        return matches.length?<optgroup label={o.name} key={o.id}>{matches.map(m=><option key={m.name}>{m.name}</option>)}</optgroup>:null;
      })}</select>}{scene.objects.map(o=><button key={o.id} className={o.id===scene.selected?'selected':''} onClick={()=>{guide.forget();setMeshSelection(null);setScene(s=>({...s,selected:o.id}));setInspector(true)}}>{o.name}</button>)}</div>}
      <div className="artWrap"><div className={modelActive?'paper modelPaper':'paper'}>{v6Images.length?<div className="v6Preview"><img src={v6Images[v6Index]} alt={'Sovekrok V6: '+v6Names[v6Index]}/>{v6Index<6&&<img className="v6Overlay" src={v6Images[13]} alt="" aria-hidden="true" style={{opacity:v6Lineart/100}}/>}</div>:modelUrl?<Suspense fallback={<div className="threeStatus" role="status">Laster 3D-motoren …</div>}><ThreeScene guide={guide} zoomHost={zoomHost} onObjects={setMeshList} onResult={modelResult} key={modelUrl} calibrate={calibrate} modelUrl={modelUrl} settings={guide.active&&!scene.illustration?{...scene,illustration:true}:scene} onSelect={selectBlenderMesh}/></Suspense>:<SceneIllustration scene={scene} onSelect={id=>{setMeshSelection(null);setScene(s=>({...s,selected:id}));setInspector(true);}} />}</div></div>
      {modelUrl&&!v6Images.length&&<div className="v6Controls">{guide.active ? <GuideToolbar guide={guide}/> : <><span>Klikk et objekt for å redigere</span><button onClick={()=>glbInput.current?.click()}>Oppdater GLB</button><button onClick={()=>void removeGlb()}>Fjern lokal modell</button></>}</div>}
      {modelMessage&&<div className="modelMessage" role="status">{modelMessage}</div>}
      {v6Images.length>0&&<div className="v6Controls"><label>V6-visning <select value={v6Index} onChange={e=>setV6Index(Number(e.target.value))}>{v6Names.map((name,index)=><option value={index} key={name}>{name}</option>)}</select></label>{v6Index<6&&<label>Strektegning {v6Lineart}% <input type="range" min="0" max="100" value={v6Lineart} onChange={e=>setV6Lineart(Number(e.target.value))}/></label>}<button onClick={()=>setV6Images([])}>Tilbake til {modelUrl?'3D':'skisse'}</button></div>}
      <div className="bottomTools"><button onClick={()=>setAdvanced(v=>!v)}><Layers3 size={18}/><span>Objekter</span></button><button onClick={()=>{setTab("Farge");setInspector(true)}}><Palette size={18}/><span>Farger</span></button><button onClick={()=>{setTab("Materiale");setInspector(true)}}><WandSparkles size={18}/><span>Materialer</span></button><button onClick={()=>update(s=>({...s,light:Math.min(100,s.light+10)}))}><Lightbulb size={18}/><span>Lys +</span></button><button onClick={rollScene}><Dice5 size={18}/><span>Terning</span></button></div></section>
      {inspector&&<div className="inspector" ref={inspectorRef} tabIndex={-1} role="dialog" aria-labelledby="objectName" style={{transform:`translate(${position.x}px,${position.y}px)`}}><div className="inspectorHead" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}><div><span className="eyebrow">VALGT OBJEKT · FLYTT MEG</span><h3 id="objectName">{target ? target.name : selected.name}</h3>{meshActive&&<small className="meshCategory">Blender-objekt{meshActive.category?' · '+selected.name:''}</small>}</div><div className="headBtns"><button title={meshActive?'Lås/fjern lås for dette Blender-objektet':selected.locked.all?'Lås opp objekt':'Lås objekt'} onClick={()=>meshActive?lockPickedColor():lock('all')}>{(meshActive?pickedLocked:selected.locked.all)?<Lock size={16}/>:<Unlock size={16}/>}</button><button onClick={()=>setInspector(false)} title="Lukk"><X size={18}/></button></div></div>{target?.category&&<div className="scope"><button aria-pressed={!group} onClick={()=>setGroup(false)}>Kun dette objektet</button><button aria-pressed={group} onClick={()=>setGroup(true)}>Alle · {selected.name}</button></div>}<div className="inspectorTabs">{(['Farge','Materiale','Teknikk'] as Tab[]).map(t=><button key={t} className={tab===t?'active':''} onClick={()=>setTab(t)}>{t}</button>)}</div><div className="inspectorBody">{tab==='Farge'&&<div className="property"><div className="propLabel"><b>Grunnfarge</b><button onClick={lockPickedColor} title="Lås denne egenskapen">{pickedLocked?<Lock size={15}/>:<Unlock size={15}/>}</button></div><div className="colorRow"><input aria-label="Velg farge" type="color" value={pickedColor} onChange={e=>changePickedColor(e.target.value)}/><code>{pickedColor.toUpperCase()}</code></div><div className="swatches">{colorOptions.map(c=><button key={c} style={{background:c}} title={c} className={pickedColor===c?'chosen':''} onClick={()=>changePickedColor(c)}/>)}</div></div>}{tab==='Materiale'&&<div className="property"><div className="propLabel"><b>Materialtype</b>{!meshActive&&<button title="Lås materiale" onClick={()=>lock('material')}>{selected.locked.material?<Lock size={15}/>:<Unlock size={15}/>}</button>}</div>
<select aria-label="Materialtype" value={finish} onChange={e=>{
 const material=e.target.value;
 if(meshActive)update(s=>editMesh(s,meshActive.name,{material:material||null}));
 else updateObject(selected.id,{material});
}}>{modelActive&&<option value="" disabled={!meshActive}>GLB · {meshActive?.originalMaterial||'Original'}</option>}{allMaterials.map(m=><option key={m}>{m}</option>)}</select><p className="helper">Overflaten endrer glans og lysrespons i 3D. Fargen kan justeres separat.</p></div>}{tab==='Teknikk'&&<div className="property"><div className="propLabel"><b>Vanskelighetsgrad</b>{!meshActive&&<button title="Lås vanskelighetsgrad" onClick={()=>lock('difficulty')}>{selected.locked.difficulty?<Lock size={15}/>:<Unlock size={15}/>}</button>}</div><div className="difficulty">{(['Enkel','Klassisk','Avansert'] as const).map(d=><button key={d} className={(meshOverride?.difficulty??selected.difficulty)===d?'active':''} onClick={()=>meshActive?update(s=>editMesh(s,meshActive.name,{difficulty:d})):updateObject(selected.id,{difficulty:d})}>{d}</button>)}</div><p className="helper">{modelActive ? 'Enkel gir inntil to tusjer per flate, Klassisk tre og Avansert fire. Velg én flate i guiden.' : 'Åpne en GLB-fil for å se tusjforslag.'}</p>{modelActive&&<GuideButton open={openGuide}/>}</div>}</div><div className="inspectorFoot"><button disabled={meshActive?categoryLocked||pickedLocked:selected.locked.all} onClick={rollObject}><Dice5 size={16}/> Randomiser ulåste valg</button><span>{meshActive?(categoryLocked?'Kategori låst':pickedLocked?'Objekt låst':'Valgt objekt'):(selected.locked.all?'Objekt låst':'Lås per kategori')}</span></div></div>}
    </main><footer><span>Beslutning C: originaltegningen beholdes · {v6Images.length?'Originale V6-bilder er statiske referanser.':modelActive?'Ekte Blender-geometri · rask Three.js-forhåndsvisning, ennå ikke marker- eller lyskalibrert.':'Dette er en illustrativ startskisse. Åpne en GLB for ekte 3D.'}</span><span><ArrowLeft size={14}/> Arbeidsversjon <ArrowRight size={14}/></span></footer>
  </div>;
}
function SceneIllustration({scene,onSelect}:{scene:SceneSettings;onSelect:(id:SceneObjectId)=>void}) {
  const c=(id:SceneObjectId)=>scene.objects.find(o=>o.id===id)!.color;
  const night=scene.mood==='Natt', dusk=scene.mood==='Skumring', christmas=scene.mood==='Julelys';
  const sky=night?'#222c50':dusk?'#987e9c':scene.mood==='Morgen'?'#f1bda1':'#bdd9ec';
  const select=(id:SceneObjectId)=>({onClick:()=>onSelect(id),style:{cursor:'pointer'} as React.CSSProperties});
  const p={stroke:'#574a56',strokeWidth:2.3,strokeLinejoin:'round' as const,strokeLinecap:'round' as const};
  return <svg viewBox="0 0 700 650" role="img" aria-label="Midlertidig illustrasjon av et soverom med klikkbare objekter. Ikke Blender V6.">
    <defs><radialGradient id="glow"><stop stopColor="#ffe2a9" stopOpacity={scene.light/120}/><stop offset="1" stopColor="#ffe2a9" stopOpacity="0"/></radialGradient><pattern id="paperTex" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="5" cy="6" r=".6" fill="#a68878" opacity=".13"/></pattern></defs>
    <rect width="700" height="650" fill="#f5efe5"/><path d="M0 0 H700 V508 L352 562 0 500Z" fill={c('wall')} {...select('wall')}/><path d="M0 500 L352 561 700 508 V650 H0Z" fill="#b8a18d"/><path d="M333 0 V559" stroke="#6a5969" strokeWidth="2" opacity=".25"/>
    <g {...select('window')}><path d="M40 79 L280 65 V325 L40 347Z" fill="#f4f0e9" {...p}/><path d="M56 94 L263 83 V311 L56 331Z" fill={sky} {...p}/><circle cx="215" cy="125" r="25" fill="#fff0c2" opacity={night?1:.55}/><path d="M55 218 L264 205" {...p}/><path d="M160 88 V320" {...p}/>{christmas&&[74,102,140,180,211,243].map((x,i)=><circle key={x} cx={x} cy={90+(i%3)*3} r="6" fill={i%2?'#ffd488':'#a2c8a0'}/>)}</g>
    <g {...select('bed')}><path d="M132 290 Q129 260 158 257 L431 244 Q461 248 461 275 V430 L133 455Z" fill={c('bed')} {...p}/><path d="M108 427 L480 380 583 464 212 537Z" fill="#f0e8dc" {...p}/><path d="M120 487 L210 540 V611 L120 561Z" fill={c('bed')} {...p}/><path d="M210 540 L583 465 V528 L210 610Z" fill={c('bed')} {...p}/></g>
    <g {...select('pillow')}><path d="M148 318 Q180 298 247 308 L306 352 Q314 378 286 390 L174 403 Q148 389 136 362Z" fill={c('pillow')} {...p}/><path d="M154 340 Q208 352 277 360" fill="none" stroke="#fff" opacity=".4" strokeWidth="6"/></g>
    <g {...select('rabbit')}><path d="M305 332 Q292 276 284 237 Q284 211 300 211 Q320 209 324 244 L337 304 Q353 237 366 222 Q389 212 395 233 Q405 254 385 317Z" fill={c('rabbit')} {...p}/><ellipse cx="344" cy="347" rx="74" ry="73" fill={c('rabbit')} {...p}/><ellipse cx="294" cy="284" rx="8" ry="33" fill="#e5a8ad" transform="rotate(-15 294 284)" opacity=".6"/><ellipse cx="379" cy="277" rx="8" ry="28" fill="#e5a8ad" transform="rotate(18 379 277)" opacity=".6"/><circle cx="319" cy="339" r="4" fill="#38333b"/><circle cx="368" cy="337" r="4" fill="#38333b"/><path d="M341 353 L349 353 L345 359Z" fill="#9d777d"/><path d="M345 359 Q332 369 324 360 M345 359 Q357 367 365 358" fill="none" {...p}/></g>
    <g {...select('blanket')}><path d="M103 415 Q157 384 252 395 Q358 408 461 377 L562 458 Q552 488 481 510 L211 573 Q142 554 112 511Z" fill={c('blanket')} {...p}/><path d="M135 435 Q211 457 270 437 Q366 451 446 407 M181 507 Q242 530 317 508 M366 459 Q387 481 386 522" fill="none" stroke="#ead9e5" strokeWidth="9" opacity=".33"/><path d="M129 489 Q166 516 213 526" fill="none" stroke="#5d455b" strokeWidth="2" opacity=".5"/></g>
    <g {...select('table')}><path d="M522 351 L646 331 694 363 565 387Z" fill={c('table')} {...p}/><path d="M565 387 L694 363 V498 L565 519Z" fill={c('table')} {...p}/><path d="M522 351 L565 387 V519 L522 480Z" fill="#634e48" {...p}/><path d="M580 411 L680 391 V458 L580 477Z" fill="#a27f6d" {...p}/><path d="M618 430 L644 426" stroke="#f4d5a6" strokeWidth="5" strokeLinecap="round"/></g>
    <circle cx="602" cy="281" r="147" fill="url(#glow)" pointerEvents="none"/>
    <g {...select('lamp')}><path d="M602 242 V365" stroke="#8e7967" strokeWidth="8"/><ellipse cx="602" cy="369" rx="31" ry="9" fill="#b99b72" {...p}/><path d="M583 215 L622 215 642 271 Q604 288 565 271Z" fill={c('lamp')} {...p}/><path d="M584 239 Q604 253 622 236" fill="none" stroke="#fff9d7" strokeWidth="3" opacity=".7"/></g>
    <g {...select('plant')}><path d="M634 173 Q591 146 613 91 Q648 101 634 173 M640 180 Q668 136 692 161 Q672 198 640 180 M630 186 Q581 181 576 141 Q622 138 630 186" fill={c('plant')} {...p}/><path d="M638 166 L635 226" stroke="#486e56" strokeWidth="3"/><path d="M610 226 L656 226 649 270 618 270Z" fill="#bf9b85" {...p}/></g>
    <rect width="700" height="650" fill="url(#paperTex)" pointerEvents="none"/><rect width="700" height="650" fill="#14182c" opacity={(100-scene.light)/300+(night?.09:0)} pointerEvents="none"/>
  </svg>;
}
export default App;
