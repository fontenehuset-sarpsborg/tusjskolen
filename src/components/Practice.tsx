import { useState } from 'react';
import { Contrast, Dices, BookOpen } from 'lucide-react';
import type { SceneSettings } from '../scene/types';
import { shotFor, shotKinds, type ShotKind } from '../engine/lighting/shots';
import { moodSettings } from '../engine/lighting/presets';
import { nextStudy, usesWhite } from '../engine/markers/challenge';
import './practice.css';

type Props = {scene:SceneSettings; change:(patch:Partial<SceneSettings>)=>void};
export function Practice({scene:s,change,example}:Props & {example? : ()=>void}) {
  const count = s.challenge?.length || 0;
  const [showTip, setTip] = useState(false);
  function setup(kind:string) {
    change(kind ? shotFor(s,kind as ShotKind) : {...moodSettings(s.mood),shot:undefined});
  }
  const draw = (n:number)=>change(n ? nextStudy(n===1?1:2,s) : {challenge:[]});
  const allowed = !count && s.stil!=='3D';
  return <section className="practice" aria-label="Øv på lys og lag">
    <div>
      <label htmlFor="lightingStudy">Lysoppsett</label>
      <select id="lightingStudy" aria-label="Lysoppsett" value={s.shot??''} onChange={e=>setup(e.target.value)}>
        <option value="">Vanlig stemning</option>
        {shotKinds.map(k=><option key={k}>{k}</option>)}
      </select>
      {s.shot && <button aria-label="Ny variant av lyset" title="Ny variant av samme lysoppsett" onClick={()=>setup(s.shot!)}><Dices size={17}/></button>}
    </div>
    <div>
      <label htmlFor="studyCount">Øvelse</label>
      <select id="studyCount" aria-label="Øvelse" value={count} onChange={e=>draw(+e.target.value)}>
        <option value="0">Frie farger</option><option value="1">Én tusj</option><option value="2">To tusjer</option>
      </select>
      {!!count && <button aria-label="Trekk nye tusjer" title="Bytt tusjer og behold lyset" onClick={()=>draw(count)}><Dices size={17}/></button>}
    </div>
    {s.shot==='Slagskygge' && s.shadows==='Av' && <p>Skygger er slått av. <button className="restoreShadow" onClick={()=>change({shadows:'Normal'})}>Slå på skygger</button></p>}
    {count>0 ? <p><b>{s.challenge?.join(' + ')}</b> · {count===1?'Spar papiret. Legg ett, to og tre lag med samme tusj.':'Prøv tusjene hver for seg og oppå hverandre.'} Hvitt er papir.</p>
    : allowed && <>
      <div>
        <label htmlFor="whitePen">Hvit tusj</label>
        <select id="whitePen" aria-label="Hvit tusj" value={s.white??'Auto'}
          onChange={e=>change({white:e.target.value as SceneSettings['white']})}>
          <option value="Auto">Auto · {usesWhite({...s,white:'Auto'})?'på':'av'}</option>
          <option>På</option><option>Av</option>
        </select>
        <button aria-label="Om hvit tusj" aria-expanded={showTip} onClick={()=>setTip(!showTip)}>?</button>
      </div>
      {showTip && <p>Bruk en dekkende hvit tusj som Posca helt til slutt på tørr farge. Auto velger små reflekser på belyste buer når lyset gir tydelig kontrast. Spar papiret i store lyse felt.</p>}
    </>}
    {example && <button className="vaseLink" onClick={example} title="Åpne et eksempel uten å endre bildet ditt"><BookOpen size={16}/>Oransje vase i blått lys</button>}
  </section>;
}

export function QuickStudy({scene:s,grey,toggle,open,change}:Props & {
  grey:boolean;toggle:()=>void;open:()=>void;
}) {
  return <div className="quickStudy">
    {s.illustration && !!s.challenge?.length &&
      <button className="exitStudy" aria-label="Avslutt øvelse" title="Tilbake til frie farger"
        onClick={()=>change({challenge:[]})}>{s.challenge.join(' + ')} ×</button>}
    <button aria-pressed={grey} onClick={toggle} aria-label="Gråtoner" title="Sammenlign lys og mørke uten farge">
      <Contrast size={15}/>{grey?'Vis farger':'Gråtoner'}
    </button>
    <button onClick={open} className="openStudy"><BookOpen size={15}/>Se tutorial</button>
  </div>;
}
