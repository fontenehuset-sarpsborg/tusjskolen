import { useEffect, useRef, useState } from 'react';
import { Dice5, Lock, SlidersHorizontal } from 'lucide-react';
import type { SceneSettings } from '../scene/types';
import type { BlenderMeshSelection } from './ThreeScene';
import { allLocked, visibleColor } from '../state/edit';
import { anchors, colorsOnly, defaultPlan, diceKey, everything, loadPlan, practiceOptions, toggleAnchor, type RollPlan } from '../state/dice';
import { Favorites } from './Favorites';
import { colorName, tone } from '../state/harmony';
import { shotKinds, type ShotKind } from '../engine/lighting/shots';
import { challengeStops } from '../engine/markers/challenge';
import './roll.css';

const options = [
  ['color','Farger','Nye farger'],
  ['lighting','Lys','Nytt lys'],
  ['material','Materialer','Nye materialer'],
  ['difficulty','Nivå','Nytt nivå'],
] as const;
type Props = {
  scene: SceneSettings;
  meshes: BlenderMeshSelection[];
  disabled: boolean;
  roll: (plan:RollPlan)=>boolean;
  change: (scene:SceneSettings)=>void;
};

export function SceneDice({scene,meshes,disabled,roll,change}:Props) {
  const [plan,setPlan]=useState(loadPlan);
  const [open,setOpen]=useState(false);
  const [notice,setNotice]=useState('');
  useEffect(()=>setNotice(''),[scene]);
  const dialog=useRef<HTMLDialogElement>(null);
  const active=options.filter(([id])=>plan[id]);
  const action=active.length===0?'Velg hva som endres':active.length===1 ? active[0][2] :
    active.length===options.length?'Overrask meg':'Kast terningen';
  const codes=scene.illustration ? scene.challenge : undefined;
  const study=codes?.length===1?'Én tusj':codes?.length===2?'To tusjer':'';
  const summary=scene.shot ? scene.shot+' · '+scene.mood : study || active.map(([,label])=>label).join(' · ');
  const samples=anchors.map(({label,id,match})=>{
    const parts=meshes.filter(m=>match.test(m.name));
    const primary=parts.find(m=>m.name==='Hodegavl')??parts[0];
    const category=scene.objects.find(o=>o.id===id)!;
    const hex=primary ? visibleColor(scene,primary) : category.color;
    const count=parts.filter(m=>scene.meshOverrides?.[m.name]?.locked).length;
    const groupLock=allLocked(category.locked);
    const inherited=options.filter(([key])=>key!=='lighting' && category.locked[key]).map(([,name])=>name);
    const held=groupLock || (parts.length>0 && count===parts.length);
    const partial=!held && (count>0 || inherited.length>0);
    const info=groupLock ? 'Låst i '+category.name : inherited.length ?
      inherited.join(' og ')+' låst i '+category.name : '';
    return {label,hex,parts,held,partial,groupLock,info};
  });
  const ready=!disabled && meshes.length>0;
  const palette=ready ? colorName(tone(samples[0].hex))+' + '+colorName(tone(samples[1].hex)).toLowerCase()
    : 'Fargepalett';
  const title=codes?.length ? codes.join(' + ') : palette;
  // Favourites have five swatches. In a study show the actual progression
  // from paper through the challenge inks instead of the underlying paints.
  const stops=study ? challengeStops(scene) : [];
  const savedColors=stops.length
    ? samples.map((_,i)=>stops[Math.round(i*(stops.length-1)/(samples.length-1))].hex)
    : samples.map(s=>s.hex);

  function configure(value:RollPlan) {
    setPlan(value);
    setNotice('');
    try { localStorage.setItem(diceKey,JSON.stringify(value)); } catch { /* Session only. */ }
  }
  function cast() {
    setNotice(roll(plan)?'':'Ingen endring. Prøv andre valg eller åpne en lås.');
  }
  function close() {
    if (!active.length) configure(colorsOnly);
    dialog.current?.close();
    setOpen(false);
  }
  return <section className="dicePanel" aria-label="Terning">
    <div className="paletteHeading">
      <div className="sectionHead">{study || 'Fargepalett'}</div>
      <h2 aria-live="polite">{title}</h2>
    </div>
    <div className="diceRow">
      <button className="fullButton" title="Kast terningen for hele scenen" disabled={disabled || !active.length}
        onClick={cast}><Dice5 size={19}/>{action}</button>
      <button className="diceSettings" aria-haspopup="dialog" aria-label="Valg for terningen" aria-expanded={open}
        aria-controls="roll-options" onClick={()=>{setOpen(true);dialog.current?.showModal();}}>
        <SlidersHorizontal size={15}/>Valg
      </button>
    </div>
    {ready && <Favorites scene={scene} title={title} colors={savedColors} change={change}/>}
    {(active.length>1 || scene.shot || study) && !open && <div className="rollSummary" aria-live="polite">{summary}</div>}
    <dialog ref={dialog} className="rollOptions" id="roll-options" aria-labelledby="roll-heading"
      onCancel={close} onClick={e=>{if(e.target===e.currentTarget)close();}}>
      <div>
        <strong id="roll-heading">Hva skal terningen endre?</strong>
        <div className="rollChecks">
          {options.map(([key,label])=><label key={key}>
            <input type="checkbox" checked={plan[key]} onChange={()=>configure({...plan,[key]:!plan[key]})}/>
            {label}
          </label>)}
        </div>
        <div className="rollSelects">
          <label>Lysstil
            <select aria-label="Lysstil" value={plan.shot ?? ''} disabled={!plan.lighting} onChange={e=>
              configure({...plan,shot:(e.target.value || undefined) as ShotKind|undefined})}>
              <option value="">Varier</option>
              {shotKinds.map(kind=><option key={kind}>{kind}</option>)}
            </select>
          </label>
          <label>Utfordring
            <select aria-label="Utfordring" value={plan.practice ?? 'keep'} disabled={!plan.color || !scene.illustration} onChange={e=>
              configure({...plan,practice:e.target.value as RollPlan['practice']})}>
              {Object.entries(practiceOptions).map(([key,label])=><option key={key} value={key}>{label}</option>)}
            </select>
          </label>
        </div>
        <small aria-live="polite">{!active.length?'Velg minst én ting. Lukk for å bruke bare farger.':
          !scene.illustration ? 'Gå tilbake til illustrasjonen for å øve med én eller to tusjer.' :
          !plan.color ? 'Slå på Farger for å variere antall tusjer. Låste valg beholdes.' :
          plan.practice==='mix' ? 'Omtrent hvert fjerde kast gir en øvelse med én eller to tusjer.' :
          plan.practice==='one' ? 'Bruk samme tusj i flere lag. La papiret stå igjen der lyset treffer.' :
          plan.practice==='two' ? 'Legg tusjene over hverandre for å lage en tredje tone.' :
          plan.practice==='free' ? 'Neste kast bruker hele paletten. Tusjgrensen i guiden beholdes.' :
          'Du beholder tusjene i en pågående øvelse.'}</small>
        <div className="rollPresets">
          <button onClick={()=>configure(defaultPlan)}>Standard</button>
          <button onClick={()=>configure(colorsOnly)}>Bare farger</button>
          <button onClick={()=>configure(everything)}>Alt</button>
        </div>
        <button className="doneOptions" onClick={close}>{active.length?'Ferdig':'Bruk bare farger'}</button>
      </div>
    </dialog>
    {notice && <div role="status" className="rollNotice">{notice}</div>}
    {ready && <div className="rollResult">
      <div className="holdHeading"><span><Lock size={12}/>{study?'Lås grunnfarger':'Lås ved kast'}</span>
        <b>{title}</b>
      </div>
      <div className="anchorRow">
        {samples.map(({label,hex,parts,held,partial,groupLock,info})=>{
          const action=partial ? 'Delvis låst. Lås alle deler' : (held?'Lås opp ':'Lås ')+label.toLowerCase();
          const tip=groupLock ? info : info ? info+'. '+action : action;
          return <button key={label} aria-label={'Behold '+label.toLowerCase()+' ved kast'}
            disabled={!parts.length || groupLock} aria-pressed={partial?'mixed':held}
            aria-description={tip} title={tip+' · '+hex} onClick={()=>{
              change(toggleAnchor(scene,parts.map(m=>m.name)));
              setNotice('');
            }}>
            <i style={{backgroundColor:hex}}>{(held||partial)&&<Lock size={15}/>}</i>
            {label}
          </button>;
        })}
      </div>
    </div>}
  </section>;
}
