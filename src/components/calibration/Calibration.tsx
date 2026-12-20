import {useLayoutEffect, useRef, useState} from 'react';
import {Camera, RotateCcw, X} from 'lucide-react';
import type {Papers} from '../../state/usePapers';
import {download, ProfileList, type Edit} from './ProfileList';
import {MeasurementPanel} from './MeasurementPanel';
import './calibration.css';

export function ProfileButton({book,open}:{book:Papers;open:()=>void}) {
  return <button className="profileButton" aria-label="Fargeprøver" onClick={open}>
    <Camera size={16}/> <span>Fargeprøver</span><small>{book.profile?book.paper.name:book.value.enabled?'Kalibrer':'Av'}</small>
  </button>;
}

export function Calibration({book,initial,wet,close}:{
  book:Papers;initial:string[];wet:boolean;close:()=>void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [measure,setMeasure] = useState(true);
  const [message,tell] = useState('');
  const [error,warn] = useState('');
  const {value,paper} = book;
  const single = Object.keys(paper.samples).filter(key=>!key.includes('+')).length;
  useLayoutEffect(()=>{
    const el=ref.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  const edit:Edit = (next,message)=>{
    try {
      book.save(next); tell(message);warn('');return true;
    } catch(e) { warn((e as Error).message);return false; }
  };
  function undo() {
    try {book.undo();tell('Siste profilendring er angret.');warn('');}
    catch(e){warn((e as Error).message);}
  }
  return <dialog className="calibration" ref={ref} aria-labelledby="paperTitle" onCancel={e=>{e.preventDefault();close();}}>
    <header>
      <div><small>OHUHU HONOLULU 72</small><h2 id="paperTitle">Fargeprøver</h2></div>
      <button className="calUndo" disabled={!book.canUndo} onClick={undo} title="Angre profilendring" aria-label="Angre profilendring"><RotateCcw/><span>Angre</span></button>
      <button onClick={close} aria-label="Lukk fargeprøver"><X/></button>
    </header>
    <div className="calScroll">
      {book.corrupt!==null && <div className="calRecovery">
        <p>Papirprofilene kan ikke leses. Du kan hente en kopi før du nullstiller og importerer en gyldig sikkerhetskopi.</p>
        <div className="calActions">
          <button onClick={()=>download(book.corrupt!,'text/plain','Tusjskolen-lesefeil.txt')}>Last ned rådata</button>
          <button onClick={()=>{
            if (!confirm('Slette alle uleselige papirprofiler i denne nettleseren? Modellen og scenen beholdes. Dette kan ikke angres.')) return;
            try {book.reset();warn('');tell('Papirprofilene er nullstilt.');setMeasure(false);}
            catch(e){warn((e as Error).message);}
          }}>Nullstill papirprofiler</button>
        </div>
      </div>}
      <div className="calNavigation">
        <div className="calTabs">
          <button aria-pressed={measure} onClick={()=>{setMeasure(true);tell('');warn('');}}>Mål fra bilde</button>
          <button aria-pressed={!measure} onClick={()=>{setMeasure(false);tell('');warn('');}}>Papirprofiler</button>
        </div>
        <select aria-label="Valgt papir" value={value.active} onChange={e=>edit({...value,active:+e.target.value},'Byttet papir. Nye prøver tilhører valgt profil.')}>
          {value.profiles.map((p,i)=><option key={i} value={i}>{p.name} · {Object.keys(p.samples).length} prøver</option>)}
        </select>
        <label className="calCheck"><input type="checkbox" checked={value.enabled} onChange={e=>edit({...value,enabled:e.target.checked},e.target.checked?'Profilen er aktiv.':'Bildet og guiden bruker det digitale fargekartet.')}/>Bruk papirprofil</label>
      </div>
      <div hidden={!measure}><MeasurementPanel key={paper.name} book={book} edit={edit} initial={initial} wet={wet} tell={tell}/></div>
      {!measure && <ProfileList key={paper.name} book={book} edit={edit} warn={warn}/>}
    </div>
    <footer>
      <span role="status" className={book.error||error?'calError':''}>{error||book.error||message||
        (single+' av 72 tusjer målt · '+(Object.keys(paper.samples).length-single)+' lagprøver')}</span>
      {measure && <button className="calReview calPrimary" onClick={()=>{
        const setup = ref.current?.querySelector<HTMLElement>('.calSetup');
        setup?.focus({preventScroll:true});
        setup?.scrollIntoView({block:'start'});
      }}>Kontroller prøven ↓</button>}
      <button onClick={close}>Lukk</button>
    </footer>
  </dialog>;
}
