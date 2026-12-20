import {useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Camera, Download, Undo2} from 'lucide-react';
import {honolulu} from '../../engine/markers/honolulu';
import {keyLabel, sampleKey} from '../../engine/calibration/profile';
import {measure, type Point} from '../../engine/calibration/sample';
import {checkOrder, decodePhoto, readSheet, type Reading} from '../../engine/calibration/photo';
import {chartHTML} from '../../engine/calibration/chart';
import {PhotoBoard} from './PhotoBoard';
import {download, replace, type Edit} from './ProfileList';
import type {Papers} from '../../state/usePapers';

type Props = {book:Papers; edit:Edit; initial:string[]; wet:boolean; tell:(text:string)=>void};
const pens = [...honolulu].sort((a,b)=>a.code.localeCompare(b.code,'nb',{numeric:true}));
const targets = ['1 øverst til venstre', '2 øverst til høyre', '3 nederst til høyre', '4 nederst til venstre'];

function analyze(photo:ImageData|null, points:Point[], batch:boolean, page:number, key:string) {
  const readings:Reading[] = [];
  if (!photo) return {readings};
  if (batch && points.length===4) {
    try { return readSheet(photo,points,page); }
    catch(e) {return {readings, error:(e as Error).message};}
  }
  if (!batch && points.length===2) {
    const [white,ink] = points;
    readings.push({key,white,ink,radius:.015*Math.min(photo.width,photo.height),...measure(photo,white,ink)});
  }
  return {readings};
}

function ReadingDetail({row,old}:{row:Reading; old?:string}) {
  const original=honolulu.find(p=>p.code===row.key)?.hex;
  return <div className="calReading">
    <div className="compareColors">
      {[[old?'Lagret':'Fargekart',old||original],['Fra foto',row.raw],['Korrigert',row.hex]].map(([label,hex])=>
        hex && <div key={label}><i style={{background:hex}}/>{label}<code>{hex.toUpperCase()}</code></div>)}
    </div>
    {old && row.hex && <small>Den nye prøven erstatter den lagrede. Du kan angre.</small>}
    {row.paper && <small>Papir på bildet · {row.paper.toUpperCase()}</small>}
    {row.warnings.map(w=><small className="calWarn" key={w}>{w}</small>)}
    {row.errors.map(w=><small className="calError" key={w}>{w}</small>)}
    {checkOrder(row) && <small className="calWarn">Stort avvik fra kartet. Kontroller tusjkoden før du lagrer.</small>}
  </div>;
}

export function MeasurementPanel({book,edit,initial,wet,tell}:Props) {
  const [photo,setPhoto] = useState<ImageData|null>(null);
  const [loading,setLoading] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const promptRef = useRef<HTMLDivElement>(null);
  const [batch,setBatch] = useState(false);
  const [page,setPage] = useState(1);
  const [points,setPoints] = useState<Point[]>([]);
  const [codes,setCodes] = useState([initial.at(-1) || 'BGY15']);
  const [damp,setDamp] = useState(wet);
  const [flips,setFlips] = useState<string[]>([]);
  const [confirmed,setConfirmed] = useState(false);
  const [problem,setProblem] = useState('');
  useLayoutEffect(()=>{
    if (photo && window.matchMedia('(max-width:760px)').matches)
      promptRef.current?.scrollIntoView({block:'start'});
  },[photo,batch]);
  const {paper} = book;
  const key = sampleKey(codes,damp);
  const result = useMemo(()=>analyze(photo,points,batch,page,key),[photo,points,batch,page,key]);
  const {readings} = result;
  const found = 'found' in result ? result.found : null;
  const issue = 'error' in result ? result.error : '';
  const selected = (r:Reading)=>!r.errors.length && flips.includes(r.key)===checkOrder(r);
  const chosen = batch ? readings.filter(selected) : readings.filter(r=>r.hex);
  const updateCount = chosen.filter(r=>paper.samples[r.key]).length;
  const prompt = batch ? points.length<4 ? 'Trykk på kryss '+targets[points.length]+'.' :
    'Sjekk at ringene treffer fargene.' : points.length===0 ? '1. Trykk på rent papir ved siden av prøven.' :
    points.length===1 ? '2. Trykk midt i fargeprøven.' : 'Trykk på en ny farge for å flytte punkt 2.';

  function reset(next:Point[]) {
    setPoints(next); setFlips([]); setConfirmed(false); setProblem(''); tell('');
  }
  async function open(f:File) {
    setLoading(true);
    try {
      const image = await decodePhoto(f);
      setPhoto(image); reset([]);
    } catch(e) {
      setProblem((e as Error).message + (photo ? ' Forrige bilde og målepunkter er beholdt.' : ''));
    } finally {setLoading(false);}
  }
  function save() {
    const samples = {...paper.samples};
    for (const row of chosen) samples[row.key]=row.hex;
    const message = batch ? chosen.length+' prøver fra ark '+(found||page) : keyLabel(key);
    if (edit(replace(book,{...paper,samples}),message+' lagret i «'+paper.name+'».'+(book.value.enabled?'':' Profilen er slått av.'))) {
      setPoints(batch?[]:points.slice(0,1)); setFlips([]);setConfirmed(false);
    }
  }
  const actions = <div className="calActions">
    <input hidden ref={file} type="file" accept="image/*" onChange={e=>{
      const f=e.target.files?.[0]; e.target.value=''; if(f) void open(f);
    }}/>
    <button disabled={loading} className={photo?'':'calPrimary'} onClick={()=>file.current?.click()}>
      <Camera/>{loading?'Åpner …':photo?'Bytt bilde':'Velg bilde'}
    </button>
    {photo && <button onClick={()=>{setPhoto(null);reset([]);}}>Fjern bilde</button>}
    <button onClick={()=>download(chartHTML(),'text/html;charset=utf-8','Tusjskolen-proveark.html')}><Download/>Last ned prøveark</button>
  </div>;
  return <div className="calColumns" data-review={!!readings.length || !!issue}>
    <div className="calTabs calMethod" role="group" aria-label="Målemetode">
      {['Enkeltprøve','Prøveark'].map((label,i)=>
        <button key={label} aria-pressed={batch===!!i} onClick={()=>{if (batch!==!!i) {setBatch(!!i); reset([]);}}}>{label}</button>)}
    </div>
    <div className="calPhoto">
      {photo ? <>
        <div className="calPrompt" ref={promptRef}><b aria-live="polite">{prompt}</b>
          <button disabled={!points.length} onClick={()=>reset(points.slice(0,-1))} aria-label="Angre punkt" title="Angre punkt"><Undo2/></button>
          <button disabled={!points.length} onClick={()=>reset([])}>Nullstill</button>
        </div>
        <PhotoBoard photo={photo} batch={batch} points={points} prompt={prompt} readings={readings}
          onPoint={p=>reset([...points.slice(0,batch?3:1),p])}/>
        <small>Hold og dra for å sikte. Slipp for å merke. Du kan også bruke piltaster og Enter.</small>
        {actions}
      </> : <div className="calIntro">
        <span className="calChips" aria-hidden="true">{['BGY15','BGY24','B115'].map(c=>
          <span key={c} style={{background:honolulu.find(p=>p.code===c)?.hex}}>{c}</span>)}</span>
        <h3>Fra tusj på papir til farger i motivet</h3>
        <p>Fargelegg en prøve, la den tørke og ta et bilde i jevnt dagslys uten blits. Ta med litt rent, hvitt papir i bildet.</p>
        {actions}
        <small>Åpne prøvearket i nettleseren og skriv ut på A4. Side 4 er en kort øvelse med tusjene til dyna i V10.</small>
      </div>}
      {problem && <p role="alert" className="calError">{problem}</p>}
      <small className="calPrivacy">Bildet behandles her og fjernes når du lukker vinduet. Bare fargeverdier og profilvalg lagres lokalt.</small>
    </div>
    <div className="calSetup" tabIndex={-1}>
      {batch ? <>
        <p>Fotografer én side med alle fire kryss. Trykk midt i hvert kryss i rekkefølgen 1–4. Papiret må være flatt.</p>
        {found ? <b>Gjenkjent · Ark {found}{found===4?' · Dyna i V10':''}</b> : <label>Side på prøvearket
          <select value={page} onChange={e=>{setPage(+e.target.value);reset(points);}}>
            {[1,2,3,4].map(n=><option value={n} key={n}>{n===4?'4 · Dyna i V10':n+' · Tusj '+((n-1)*24+1)+'–'+n*24}</option>)}
          </select></label>}
        {issue && <p role="alert" className="calError">{issue}</p>}
        {!!readings.length && <>
          {!found && <label className="calCheck calWarn"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>
            Sidemerket er utydelig. Jeg har sjekket at dette er ark {page}.</label>}
          <small>Velg bort usikre prøver. Store avvik er slått av ved start. Røde ringer betyr at feltet ikke kan leses.</small>
          <div className="calResults">{readings.map(row=>
            <label className="calCheck" key={row.key}>
              <input type="checkbox" disabled={!!row.errors.length} checked={selected(row)}
                onChange={()=>setFlips(v=>v.includes(row.key)?v.filter(k=>k!==row.key):[...v,row.key])}/>
              <i style={{background:row.hex || 'transparent'}}/>
              <span>{keyLabel(row.key)} {row.hex && <code>{row.hex.toUpperCase()}</code>}
                {row.errors[0] && <small className="calError">{row.errors[0]}</small>}
                {checkOrder(row) && <small className="calWarn">Kontroller koden. Stort avvik fra kartet.</small>}
                {row.warnings[0] && <small className="calWarn">{row.warnings[0]}</small>}
              </span>
            </label>)}</div>
          {!!updateCount && <small>{updateCount} lagrede prøver erstattes. Du kan angre.</small>}
        </>}
      </> : <>
        <p>Velg tusjene i den rekkefølgen du brukte dem. Velg samme kode flere ganger for flere lag.</p>
        <div className="calActions">Antall strøk
          {[1,2,3].map(n=><button key={n} aria-pressed={codes.length===n} onClick={()=>{
            setCodes(Array.from({length:n},(_,i)=>codes[i] ?? codes.at(-1)!));tell('');
          }}>{n}</button>)}
        </div>
        {initial.length>1 && <button onClick={()=>{setCodes(initial); setDamp(wet);tell('');}}>Fra guiden · {initial.join(' → ')}</button>}
        {codes.map((c,i)=><label key={i} className="calPen">
          <i style={{background:honolulu.find(p=>p.code===c)?.hex}}/>{i+1}.
          <select aria-label={'Tusj '+(i+1)} value={c} onChange={e=>{
            setCodes(codes.map((v,j)=>j===i?e.target.value:v));tell('');
          }}>{pens.map(p=><option key={p.code} value={p.code}>{p.code} · eldre {p.old}</option>)}</select>
        </label>)}
        {codes.length>1 && <div className="calTabs" role="group" aria-label="Mellom strøkene">
          <button aria-pressed={damp} onClick={()=>setDamp(true)}>Vått i vått</button>
          <button aria-pressed={!damp} onClick={()=>setDamp(false)}>La tørke</button>
        </div>}
        {codes.length===3 && codes[0]!==codes[2] && <small className="calWarn">Du kan lagre prøven. Guiden bruker foreløpig tre strøk bare når første og siste tusj er like.</small>}
        {readings[0] ? <ReadingDetail row={readings[0]} old={paper.samples[key]}/> :
        <small>{photo?'Mål på et jevnt felt, unna streker og skygger.':'På bildet markerer du først papiret og så midten av fargefeltet.'}</small>}
      </>}
      <button className="calPrimary" disabled={loading || !chosen.length || !!book.error || (batch && !found && !confirmed)} onClick={save}>
        {batch?'Lagre '+chosen.length+' prøver':'Lagre prøve'}
      </button>
      <small>Prøvene justeres mot papiret på bildet. Kamera, lys og skjerm kan fortsatt påvirke fargene.</small>
    </div>
  </div>;
}
