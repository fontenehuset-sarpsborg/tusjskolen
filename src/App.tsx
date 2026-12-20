import { MarkerBudget } from './components/MarkerBudget';
import { Practice, QuickStudy } from './components/Practice';
import { SceneDice } from './components/SceneDice';
import { Calibration, ProfileButton } from './components/calibration/Calibration';
import { usePapers } from './state/usePapers';
import { useMarkerGuide } from './engine/markers/useMarkerGuide';
import { PanelJump } from './components/PanelJump';
import { GuidePanel, GuideToolbar } from './components/MarkerGuide';
import { ObjectInspector, type Tab } from './components/ObjectInspector';
import { AtelierHeader } from './components/AtelierHeader';
import { useDice } from './state/useDice';
import {Controls} from './components/Controls';
import { SceneLook } from './components/SceneLook';
import {rollMesh,rollGroup} from './state/edit';
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ArrowLeft, ArrowRight, Dice5, Layers3, Lightbulb, Palette, SlidersHorizontal, Sparkles, WandSparkles } from 'lucide-react';
import type { SceneObjectId, SceneSettings } from './scene/types';

import { useStoredScene } from './state/useStoredScene';
import { activeLine, adjustLine, restoreScene, sceneFile } from './state/sceneFile';
import type { BlenderMeshSelection } from './components/ThreeScene';
// The Blender engine is loaded only when a GLB is opened, keeping the atelier usable even if WebGL is unsupported.
const ThreeScene = lazy(() => import('./components/ThreeScene').catch(() => ({
  default: () => <div className="threeRoot"><div role="alert" className="sceneError">
    <span>Kunne ikke laste 3D-visningen. Sjekk forbindelsen.</span>
    <button onClick={()=>window.location.reload()}>Last siden på nytt</button>
  </div></div>
})));
import { useBedroom } from './scene/useBedroom';

const v6Names = ['Åpen dør','Dag','Direkte','Indirekte','Fluffy','Klassisk','Veske','Fra siden','Kanin','Nattbord','Rom','Vegglampe','Gardin'];
function App() {
  const storage=useStoredScene();
  const {scene,setScene,history,setHistory,future,setFuture}=storage;
  const [calibrate,setCalibrate]=useState(false);
  const [group,setGroup]=useState(false);
  const [tab, setTab] = useState<Tab>('Farge');
  const [v6Images,setV6Images] = useState<string[]>([]);
  const [v6Index,setV6Index] = useState(0);
  const [v6Lineart,setV6Lineart] = useState(0);
  const v6Input = useRef<HTMLInputElement>(null);
  const glbInput = useRef<HTMLInputElement>(null);
  const bedroom = useBedroom();
  const { modelUrl, message:modelMessage, notify:setModelMessage } = bedroom;
  const [meshSelection,setMeshSelection] = useState<BlenderMeshSelection | null>(null);
  const [zoomHost,setZoomHost]=useState<HTMLDivElement|null>(null);
  const [meshList,setMeshList]=useState<BlenderMeshSelection[]>([]);
  const [inspector, setInspector] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  const [notice,setNotice]=useState('');
  useEffect(()=>{setNotice('');},[tab,group,meshSelection,inspector]);
  const key=bedroom.calibrationKey;
  const line=activeLine(scene,key);
  const displayed=line===scene.line ? scene : {...scene,line};
  function applyControls(patch:Partial<SceneSettings>) {
    update(s=>patch.line ? adjustLine(s,key,patch.line) : {...s,...patch});
  }
  function importScene(incoming:SceneSettings) {
    guide.close();guide.forget();setInspector(false);setCalibrate(false);
    setMeshSelection(null);setV6Images([]);
    update(s=>restoreScene(s,incoming,key));
    storage.setNotice('Rommet er åpnet. Bruk Angre for å gå tilbake.');
  }
  const selected = useMemo(() => scene.objects.find((item) => item.id === scene.selected)!, [scene]);
  const modelActive=Boolean(modelUrl && !v6Images.length);
  const papers = usePapers();
  const [grey,setGrey] = useState(false);
  const [measuring,setMeasuring] = useState(false);
  const [whiteCount,setWhiteCount]=useState<number | null>(null);
  const preview = modelActive && scene.illustration && !calibrate &&
    (scene.stil !== '3D' || !!scene.challenge?.length);
  const guide=useMarkerGuide(scene,modelUrl,papers.profile,line,preview,
    markerMethod=>update(s=>({...s,markerMethod})));
  // Comparing with the lit target is temporary. Never store it in a roll or
  // leave the user viewing an unbounded image after changing the limit.
  const [comparing,setComparing] = useState(false);
  useEffect(()=>setComparing(false),[scene,modelUrl,guide.active,papers.profile,calibrate]);
  const viewed = guide.example ? {...guide.example, line} :
    guide.active&&!displayed.illustration ? {...displayed, illustration:true} : displayed;
  function vaseExample() {
    setInspector(false);
    setAdvanced(false);
    setCalibrate(false);
    guide.showVase(true);
  }
  const guideCodes = guide.active && guide.recipe && guide.ink?.lessons.get(guide.recipe.id)?.[guide.step]?.codes;
  const paperButton = <ProfileButton book={papers} open={()=>setMeasuring(true)}/>;
  const loadError = !v6Images.length && !guide.active && bedroom.failed && <div className="modelMessage" role="alert">
        Standardmodellen kunne ikke åpnes. <button onClick={()=>{prepareModel();bedroom.retry();}}>Prøv igjen</button>
      </div>;
  const restoreSourceFocus = useRef(false);
  const sidebar = useRef<HTMLElement>(null);
  const wasGuiding = useRef(false);
  useLayoutEffect(() => {
    const el = sidebar.current;
    if (el && wasGuiding.current !== guide.active) {
      el.scrollTop = 0;
      if (!guide.active) el.closest('.workspace')?.querySelector<HTMLButtonElement>('.openStudy')?.focus({preventScroll:true});
    }
    wasGuiding.current = guide.active;
  }, [guide.active]);
  function showDice() {
    setInspector(false);
    setAdvanced(false);
    setCalibrate(false);
    const panel=sidebar.current;
    if(!panel)return;
    // The list hides this panel on portrait phones. Browsers ignore
    // scrollTop until closing it has restored the panel's layout.
    requestAnimationFrame(()=>{
      panel.scrollTop=0;
      panel.querySelector<HTMLSelectElement>('.creativeRoll select')?.focus({preventScroll:true});
    });
  }
  function showLook() {
    setInspector(false);
    setAdvanced(false);
    const block = sidebar.current?.querySelector('.moodBlock');
    const active = block?.querySelector<HTMLButtonElement>('.lookStyles [aria-pressed=true],.showIllustration');
    // A second toolbar line or a taller system font can reduce the scroll
    // area. Keep the slider in view after the layout above has settled.
    requestAnimationFrame(() => {
      // The object list may have been using the sidebar until this frame.
      block?.scrollIntoView({block:'start'});
      active?.focus({ preventScroll:true });
      if (active && document.activeElement === active)
        block?.querySelector('#doorOpening')?.scrollIntoView({block:'nearest'});
    });
  }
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
    setNotice('');
    if(next===scene)return false;
    setFuture([]);
    if(rangeDrag.current!=='recorded')setHistory(h=>[...h.slice(-39),scene]);
    if(rangeDrag.current==='started')rangeDrag.current='recorded';
    setScene(next);
    return true;
  }
  function selectBlenderMesh(selection:BlenderMeshSelection) {
    guide.forget();
    setMeshSelection(selection);setGroup(false);
    if(selection.category)setScene(s=>({...s,selected:selection.category!}));
    setInspector(true);
    setTab('Farge');
  }
  function prepareModel() {
    guide.close();
    setMeshList([]);setInspector(false);setCalibrate(false);setMeshSelection(null);setV6Images([]);
  }
  function openGlbFile(file:File) {
    return bedroom.open(file,prepareModel);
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
  function rollObject(){
    const field=tab==='Farge'?'color':tab==='Materiale'?'material':'difficulty';
    const changed=update(s=>meshActive?rollMesh(s,meshActive.name,meshList,field):rollGroup(s,selected.id,meshList,field));
    if (!changed) setNotice('Ingen andre forslag');
  }
  const diceDisabled=bedroom.loading || (modelActive && !meshList.length);
  const dice=useDice(scene,meshList,diceDisabled || guide.active || !!v6Images.length);
  function rollScene(){return update(dice.cast)}
  function undo(){
    const previous=history.at(-1);
    if (!previous) return;
    setNotice('');
    setHistory(h=>h.slice(0,-1));
    setFuture(f=>[...f,scene]);
    setScene({...previous,selected:scene.selected});
  }
  function redo(){
    const next=future.at(-1);
    if (!next) return;
    setNotice('');
    setFuture(f=>f.slice(0,-1));
    setHistory(h=>[...h,scene]);
    setScene({...next,selected:scene.selected});
  }
  useEffect(()=>{
    function shortcuts(e:KeyboardEvent){
      if(measuring || e.defaultPrevented || e.isComposing || document.querySelector('dialog[open]'))return;
      if(e.key==='Escape' && guide.active){guide.close();return;}
      if(e.key==='Escape' && inspector){setInspector(false);return;}
      if(e.key==='Escape' && advanced){
        setAdvanced(false);
        document.querySelector<HTMLButtonElement>('.stageTop [aria-controls="object-list"]')?.focus();
        return;
      }
      if(guide.example)return;
      if(!(e.ctrlKey||e.metaKey)||e.altKey)return;
      const key=e.key.toLowerCase();
      if (key!=='z' && key!=='y') return;
      if(e.target instanceof HTMLElement && e.target.closest('textarea,[contenteditable=true],input:not([type=range])'))return;
      const forward=key==='y'||e.shiftKey;
      if(forward ? future.length : history.length){e.preventDefault();if(forward)redo();else undo();}
    }
    document.addEventListener('keydown',shortcuts);
    return ()=>document.removeEventListener('keydown',shortcuts);
  },[history,future,inspector,advanced,scene,guide.active,guide.example,measuring]);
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
  function exportState(){const content=sceneFile(guide.example ? viewed : scene,key);const blob=new Blob([content],{type:'application/json'});const url=URL.createObjectURL(blob);const anchor=document.createElement('a');anchor.href=url;anchor.download='tusjskolen-scene.json';anchor.click();URL.revokeObjectURL(url);}
  return <div className="app" onPointerDownCapture={e=>{
    rangeDrag.current=e.target instanceof HTMLInputElement && e.target.type==='range'?'started':'idle';
  }}>
    <input ref={v6Input} type="file" accept=".html,text/html" hidden onChange={importV6}/>
    <input ref={glbInput} type="file" accept=".glb,model/gltf-binary" hidden onChange={chooseGlb}/>
    <AtelierHeader undo={!guide.example && history.length?undo:undefined} redo={!guide.example && future.length?redo:undefined}
      importScene={importScene} notify={storage.setNotice}
      importModel={()=>glbInput.current?.click()} openReference={()=>v6Input.current?.click()} exportScene={exportState}/>
    {storage.unsaved && <div className="saveWarning" role="alert">
      <span>Kun i denne fanen. Lagring feilet.</span>
      <button onClick={exportState}>Last ned kopi</button>
      <button onClick={storage.retry}>Prøv å lagre</button>
    </div>}
    {storage.notice && <div className="sceneNotice" role="status">
      {storage.notice}<button aria-label="Lukk melding" onClick={()=>storage.setNotice('')}>×</button>
    </div>}
    {measuring && <Calibration book={papers} initial={guideCodes || []} wet={guide.active && guide.ink ? guide.ink.settings.wet : scene.ink.wet} close={()=>setMeasuring(false)}/>}
    <main className="workspace">
      <aside ref={sidebar} className="sidebar">{!modelActive && loadError}{guide.active ?
        <GuidePanel paperButton={paperButton} guide={guide} limit={viewed.markerLimit} mood={viewed.mood} line={line} changeInk={ink=>guide.example ? guide.setExample({...guide.example,ink}) : update(s=>({...s,ink}))}
          change={markerLimit=>guide.example ? guide.setExample({...guide.example,markerLimit}) : update(s=>({...s,markerLimit}))}/> :
        <>{!v6Images.length && <SceneDice scene={scene} meshes={meshList} roll={rollScene}
          profile={papers.profile}
          budget={preview ? <MarkerBudget guide={guide} limit={scene.markerLimit}
            comparing={comparing} compare={()=>setComparing(v=>!v)}
            change={markerLimit=>update(s=>({...s,markerLimit}))}/> : undefined}
          plan={dice.plan} setPlan={dice.configure} disabled={diceDisabled} change={next=>update(()=>next)}/>}
        {!modelActive && (v6Images.length?<p>V6 viser et statisk bilde. Gå tilbake til 3D for å prøve nye farger.</p>:<p>{bedroom.loading?'Laster modellen …':'Åpne en GLB-fil for å lage en tusjguide med Ohuhu Honolulu 72.'}</p>)}
        <SceneLook scene={scene} live={modelActive} change={applyControls}/>
        {modelActive && scene.illustration && <Practice whiteCount={whiteCount} scene={scene} change={applyControls}
          example={bedroom.isDefault && meshList.some(m=>m.name==='Vase') ? vaseExample : undefined}/>}
        <div className="sidebarGroup"><label htmlFor="exposure">Lysstyrke <strong>{scene.light}%</strong></label><input type="range" min="0" max="100" id="exposure" value={scene.light} onChange={e=>update(s=>({...s,light:Number(e.target.value)}))}/></div><div className="sidebarGroup"><label htmlFor="fill">Løft mørke partier <strong>{scene.artistic}%</strong></label><input type="range" min="0" max="100" id="fill" value={scene.artistic} onChange={e=>update(s=>({...s,artistic:Number(e.target.value)}))}/></div>{modelActive&&<Controls scene={displayed} change={applyControls} calibrate={calibrate} setCalibrate={setCalibrate}/>}{paperButton}<div className="sideNote"><Sparkles size={16}/> <span>Lyset er en kunstnerisk tilnærming. Fargene på skjermen kan avvike fra tusj på papir.</span></div></>}</aside>
      <section className={grey && !guide.active && !calibrate ? 'stage greyStudy' : 'stage'} onDragOver={e=>e.preventDefault()} onDrop={dropGlb}><div className="stageTop"><div><span className="dot"/> {v6Images.length?'V6 · eldre Blender-referanse (statisk)':guide.active?'Tusjguide · Trykk på en flate':modelActive?'Kaninens soverom · '+(scene.illustration ? scene.stil : 'Hele modellen'):bedroom.loading?'Åpner soverommet …':'Illustrativ skisse – åpne GLB fra Blender'}</div>{modelActive&&<div className="zoomHost" ref={setZoomHost}/>}
        {modelActive && !guide.active && <PanelJump sidebar={sidebar} showLook={showLook} showDice={showDice}/>}
        {guide.active ? <button className="guideClose" onClick={guide.close}><ArrowLeft size={15}/>Til atelieret</button> :
        <button aria-controls={advanced?"object-list":undefined} aria-expanded={advanced&&!inspector} onClick={()=>{if(inspector){setInspector(false);setAdvanced(true);}else setAdvanced(v=>!v)}}><SlidersHorizontal size={16}/> {advanced&&!inspector?'Skjul objektliste':'Vis objektliste'}</button>}</div>{advanced&&<div id="object-list" hidden={inspector} className="objectChips">{modelActive&&meshList.length>0&&<select aria-label="Blender-objekt" value="" onChange={e=>{
        const item=meshList.find(m=>m.name===e.target.value);
        if(item)selectBlenderMesh(item);
      }}><option disabled value="">Velg enkeltobjekt …</option>
      {scene.objects.map(o=>{
        const matches=meshList.filter(m=>m.category===o.id);
        return matches.length?<optgroup label={o.name} key={o.id}>{matches.map(m=><option key={m.name}>{m.name}</option>)}</optgroup>:null;
      })}</select>}{scene.objects.map(o=><button key={o.id} className={o.id===scene.selected?'selected':''} onClick={()=>{guide.forget();setMeshSelection(null);setScene(s=>({...s,selected:o.id}));setInspector(true)}}>{o.name}</button>)}</div>}
      <div className="artWrap"><div className={modelActive || bedroom.loading?'paper modelPaper':'paper'}>{v6Images.length?<div className="v6Preview"><img src={v6Images[v6Index]} alt={'Sovekrok V6: '+v6Names[v6Index]}/>{v6Index<6&&<img className="v6Overlay" src={v6Images[13]} alt="" aria-hidden="true" style={{opacity:v6Lineart/100}}/>}</div>:modelUrl?<Suspense fallback={<Opening/>}><ThreeScene showInk={preview && !comparing} onWhiteCount={setWhiteCount} guide={guide} zoomHost={zoomHost} onObjects={setMeshList} onResult={bedroom.result} key={modelUrl} calibrate={calibrate} modelUrl={modelUrl} settings={viewed} onSelect={selectBlenderMesh}/></Suspense>:bedroom.loading?<Opening/>:<SceneIllustration scene={scene} onSelect={id=>{setMeshSelection(null);setScene(s=>({...s,selected:id}));setInspector(true);}} />}</div></div>
      {modelActive && <div className="v6Controls">{guide.active ? <GuideToolbar guide={guide}/> :
        !bedroom.checking && <>
          <b className="sourceLabel">{bedroom.isDefault ? 'Standard · '+bedroom.version : 'Lokal modell'}</b>
          {bedroom.version && bedroom.hasLocal && <button
            ref={el=>{
              if (el && restoreSourceFocus.current) {
                restoreSourceFocus.current=false;
                el.focus({preventScroll:true});
              }
            }}
            onClick={()=>{
              restoreSourceFocus.current=true;
              prepareModel();
              bedroom.switchSource(bedroom.isDefault);
            }}>{bedroom.isDefault ? 'Åpne lokal modell' : 'Til standardmodell'}</button>}
          {!bedroom.isDefault && <button onClick={()=>{prepareModel();void bedroom.remove();}}>Fjern lokal modell</button>}
          {!calibrate && <QuickStudy scene={scene} grey={grey} toggle={()=>setGrey(!grey)} open={openGuide} change={applyControls}/>}
        </>}
      </div>}
      {modelActive && loadError}
      {modelMessage && <div className="modelMessage" role="status">{modelMessage}</div>}
      {v6Images.length>0&&<div className="v6Controls"><label>V6-visning <select value={v6Index} onChange={e=>setV6Index(Number(e.target.value))}>{v6Names.map((name,index)=><option value={index} key={name}>{name}</option>)}</select></label>{v6Index<6&&<label>Strektegning {v6Lineart}% <input type="range" min="0" max="100" value={v6Lineart} onChange={e=>setV6Lineart(Number(e.target.value))}/></label>}<button onClick={()=>setV6Images([])}>Tilbake til {modelUrl?'3D':'skisse'}</button></div>}
      <div className="bottomTools"><button onClick={()=>setAdvanced(v=>!v)}><Layers3 size={18}/><span>Objekter</span></button><button onClick={()=>{setTab("Farge");setInspector(true)}}><Palette size={18}/><span>Farger</span></button><button onClick={()=>{setTab("Materiale");setInspector(true)}}><WandSparkles size={18}/><span>Materialer</span></button><button onClick={()=>update(s=>({...s,light:Math.min(100,s.light+10)}))}><Lightbulb size={18}/><span>Lys +</span></button><button onClick={()=>rollScene()}><Dice5 size={18}/><span>Terning</span></button></div></section>
      <ObjectInspector open={inspector} scene={scene} target={target} group={group} setGroup={setGroup}
        tab={tab} setTab={setTab} close={()=>setInspector(false)} onChange={update} onRoll={rollObject}
        notice={notice} openGuide={openGuide} modelActive={modelActive}/>
    </main><footer><span>Beslutning C: originaltegningen beholdes · {v6Images.length?'Originale V6-bilder er statiske referanser.':modelActive?'Ekte Blender-geometri · rask Three.js-forhåndsvisning, ennå ikke marker- eller lyskalibrert.':'Dette er en illustrativ startskisse. Åpne en GLB for ekte 3D.'}</span><span><ArrowLeft size={14}/> Arbeidsversjon <ArrowRight size={14}/></span></footer>
  </div>;
}
function Opening() {
  return <div className="threeRoot"><div className="threeStatus" role="status">Åpner soverommet …</div></div>;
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
