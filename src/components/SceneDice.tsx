import { useEffect, useRef, useState } from 'react';
import { Dice5, Lock, SlidersHorizontal } from 'lucide-react';
import type { SceneSettings } from '../scene/types';
import type { BlenderMeshSelection } from './ThreeScene';
import { allLocked, visibleColor } from '../state/edit';
import {
  anchors, colorsOnly, creativeModes, defaultPlan, everything, practiceOptions,
  selectMode, toggleAnchor, type CreativeMode, type RollPlan,
} from '../state/dice';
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
const hints:Record<CreativeMode,string> = {
  Vakkert:'Mykt lys og samstemte farger.',
  Kult:'Sterke kontraster og farget lys.',
  Utfordring:'Én eller to tusjer. Bygg skygger i lag.',
  Stemning:'Dørlys, lampelys og skumring.',
};
type Props = {
  scene: SceneSettings;
  meshes: BlenderMeshSelection[];
  disabled: boolean;
  plan: RollPlan;
  setPlan: (value:RollPlan)=>void;
  roll: ()=>boolean;
  change: (scene:SceneSettings)=>void;
};

export function SceneDice({scene,meshes,disabled,plan,setPlan,roll,change}:Props) {
  const [open,setOpen]=useState(false);
  const [notice,setNotice]=useState('');
  useEffect(()=>setNotice(''),[scene]);
  const dialog=useRef<HTMLDialogElement>(null);
  const active=options.filter(([id])=>plan[id]);
  const action=active.length===0?'Velg hva som endres':active.length===1 ? active[0][2] :
    active.length===options.length?'Overrask meg':'Kast terningen';
  const challenge=plan.mode==='Utfordring';
  const unavailable=challenge && !scene.illustration;
  const hint=!plan.mode || !active.length ? '' :
    unavailable ? 'Slå på illustrasjonsmodus for å øve, eller velg et annet kast.' :
    challenge && plan.practice==='one' ? 'Én tusj i opptil tre lag.' :
    challenge && plan.practice==='two' ? 'To tusjer hver for seg og sammen.' :
    challenge ? hints.Utfordring :
    plan.lighting && plan.shot ? 'Valgt lysstil · '+plan.shot :
    plan.color && plan.lighting ? hints[plan.mode] :
    active.map(([,name])=>name).join(' · ');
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
  }
  function toggle(key:typeof options[number][0]) {
    const next={...plan,[key]:!plan[key]};
    // With colours disabled, a roll keeps the study already on the paper.
    if (challenge && !next.color) configure({...next,mode:undefined,practice:'keep'});
    else configure(next);
  }
  function setPractice(value:string) {
    const practice=(value || undefined) as RollPlan['practice'];
    // Custom practice preferences in the mixed roll should survive editing.
    const mode=!plan.mode || practice==='keep' || practice==='mix' ? undefined :
      practice==='free' ? plan.mode : 'Utfordring';
    configure({...plan,practice,mode});
  }
  function cast() {
    setNotice(roll()?'':'Ingen endring. Prøv andre valg eller åpne en lås.');
  }
  function close() {
    if (!active.length) configure(colorsOnly);
    dialog.current?.close();
    setOpen(false);
  }
  const locks=<div className="anchorRow">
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
  </div>;
  return <section className="dicePanel" aria-label="Terning">
    <div className="paletteHeading">
      <div className="sectionHead">{study || 'Farger før lys'}</div>
      <h2 aria-live="polite">{title}</h2>
    </div>
    <label className="creativeRoll">
      Neste kast
      <select aria-label="Neste kast" aria-describedby={hint?'roll-hint':undefined} value={plan.mode ?? ''} onChange={e=>
        configure(selectMode(plan,(e.target.value || undefined) as CreativeMode|undefined))}>
        <option value="">Blandet</option>
        {creativeModes.map(mode=><option key={mode} disabled={mode==='Utfordring' && !scene.illustration}>{mode}</option>)}
      </select>
    </label>
    {hint && <div id="roll-hint" className="creativeHint" aria-live="polite">{hint}</div>}
    <div className="diceRow">
      <button className="fullButton" title="Kast terningen for hele scenen" disabled={disabled || unavailable || !active.length}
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
            <input type="checkbox" checked={plan[key]} onChange={()=>toggle(key)}/>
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
            <select aria-label="Utfordring" value={plan.practice ?? (challenge ? '' : 'keep')} disabled={!plan.color || !scene.illustration}
              onChange={e=>setPractice(e.target.value)}>
              {challenge && <option value="">Varier</option>}
              {Object.entries(practiceOptions).map(([key,label])=>!challenge || key==='one' || key==='two'
                ? <option key={key} value={key}>{label}</option> : null)}
            </select>
          </label>
        </div>
        <small aria-live="polite">{!active.length?'Velg minst én ting. Lukk for å bruke bare farger.':
          !scene.illustration ? 'Gå tilbake til illustrasjonen for å øve med én eller to tusjer.' :
          !plan.color ? 'Slå på Farger for å variere antall tusjer. Låste valg beholdes.' :
          challenge && !plan.practice ? 'Varier mellom øvelser med én og to tusjer. Hvitt er bart papir.' :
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
      <div className="holdHeading"><span>{study ? 'Lag for lag' : <><Lock size={12}/>Lås ved kast</>}</span>
        <b>{title}</b>
      </div>
      {study && <div className={'studySteps'+(codes?.length===2?' pair':'')} aria-label="Fargeprøver i lag" role="list">
        {stops.map(({hex,codes:layers},i)=>{
          const repeated=layers.length>1 && layers[0]===layers[1];
          const caption=!i ? 'Papir' : codes?.length===1 ? layers.length+' lag' :
            repeated ? '2× '+layers[0] : layers.length===1 ? layers[0] : 'Begge';
          return <span role="listitem" key={i} title={layers.join(' → ') || 'Bart papir'}>
            <i style={{backgroundColor:hex}}/>{caption}
          </span>;
        })}
      </div>}
      {study ? <details className="studyLocks">
        <summary>Lås objekter ved kast</summary>
        <p>Låsene gjelder objektene i rommet. Øvelsen bruker bare {title}.</p>
        {locks}
      </details> : locks}
    </div>}
  </section>;
}
