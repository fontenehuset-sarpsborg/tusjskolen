import { useEffect, useRef, useState } from 'react';
import { Dice5, Lock, SlidersHorizontal } from 'lucide-react';
import type { SceneSettings } from '../scene/types';
import type { BlenderMeshSelection } from './ThreeScene';
import { allLocked, visibleColor } from '../state/edit';
import { anchors, colorsOnly, diceKey, everything, loadPlan, toggleAnchor, type RollPlan } from '../state/dice';
import { Favorites } from './Favorites';
import { colorName, tone } from '../state/harmony';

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
  const summary=active.map(([,label])=>label).join(' · ');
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
  const title=ready ? colorName(tone(samples[0].hex))+' + '+colorName(tone(samples[1].hex)).toLowerCase()
    : 'Fargepalett';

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
      <div className="sectionHead">Fargepalett</div>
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
    {ready && <Favorites scene={scene} title={title} colors={samples.map(s=>s.hex)} change={change}/>}
    {active.length>1 && !open && <div className="rollSummary">{summary}</div>}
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
        <div className="rollPresets">
          <button onClick={()=>configure(colorsOnly)}>Bare farger</button>
          <button onClick={()=>configure(everything)}>Alt</button>
        </div>
        <small aria-live="polite">{!active.length?'Velg minst én ting. Lukk for å bruke bare farger.':
          plan.lighting && plan.difficulty ? 'Lys stiller lampene på nytt. Nivå endrer antall tusjer per flate.' :
          plan.difficulty ? 'Nivå endrer hvor mange tusjer guiden foreslår per flate.' :
          plan.lighting ? 'Lys velger en ny stemning og stiller lampene på nytt.' :
          'Lys og nivå beholdes. Låste ting står i ro.'}</small>
        <button className="doneOptions" onClick={close}>{active.length?'Ferdig':'Bruk bare farger'}</button>
      </div>
    </dialog>
    {notice && <div role="status" className="rollNotice">{notice}</div>}
    {ready && <div className="rollResult">
      <div className="holdHeading"><span><Lock size={12}/>Lås ved kast</span>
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
