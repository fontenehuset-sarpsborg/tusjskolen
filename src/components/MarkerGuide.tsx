import type { SceneSettings } from '../scene/types';
import { ArrowLeft, ArrowRight, Download, PenTool } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import type { Guide } from '../engine/markers/useMarkerGuide';
import { InkControls, MixingStrip } from './InkControls';
import { saveExercise, saveSheet } from '../engine/markers/sheet';
import './markers.css';

export function GuideButton({ open }: { open: () => void }) {
  return <button className="guideOpen" aria-label="Tusjguide" title="Se tusjkoder og følg trinnene på papir" onClick={open}>
    <PenTool size={16}/>Tusjguide<small>Se koder</small><ArrowRight size={15}/>
  </button>;
}

export function GuideToolbar({ guide }: { guide: Guide }) {
  const { view, setView, recipe, step, go } = guide;
  if (!recipe) return <span role="status">{guide.failed ? 'Ingen synlige flater' : 'Leser lys og skygger …'}</span>;
  return <div className="guideTools" role="group" aria-label="Vis tusjguide">
    <button aria-label="Forrige trinn" disabled={!step} onClick={() => go(step-1)}><ArrowLeft size={16}/></button>
    {(['Trinn','Tusjlag','Alle tusjer','3D'] as const).map(v =>
      <button key={v} aria-label={v} aria-pressed={v === view} onClick={() => setView(v)}>
        {v === 'Alle tusjer' ? <><span className="longLabel">{v}</span><span className="shortLabel">Kart</span></> : v}
      </button>)}
    <button aria-label="Neste trinn" disabled={step === recipe.steps.length-1} onClick={() => go(step+1)}><ArrowRight size={16}/></button>
  </div>;
}

export function GuidePanel({ paperButton, guide, limit, change, changeInk, mood, line }: {
  paperButton:React.ReactNode;
  changeInk: (v:SceneSettings['ink'])=>void;
  guide: Guide; limit: number; change: (v:number)=>void; mood:string; line:SceneSettings['line'];
}) {
  const { recipe:r, plan, ink, step:i, view } = guide;
  const panel = useRef<HTMLDivElement>(null);
  const [exerciseError, setExerciseError] = useState(false);
  useLayoutEffect(() => {
    const parent = panel.current?.parentElement;
    if (parent) {
      parent.scrollTop = 0;
      const card = panel.current?.querySelector('.inkCard')?.getBoundingClientRect();
      if (card && card.bottom > parent.getBoundingClientRect().bottom)
        parent.scrollTop = card.bottom - parent.getBoundingClientRect().bottom + 10;
    }
  }, [r?.id, guide.target]);
  useLayoutEffect(() => {
    const el = panel.current;
    const sidebar = el?.parentElement;
    if (el && sidebar && document.activeElement?.closest('.guideTools, .guideSteps')) {
      const code = el.querySelector('.instruction');
      if (code) {
        const area = sidebar.getBoundingClientRect(), card = code.getBoundingClientRect();
        if (card.top < area.top || card.top + 80 > area.bottom)
          sidebar.scrollTop += card.top - area.top - 7;
      }
    }
  }, [i,view]);
  const ready = Boolean(r);
  useLayoutEffect(() => {
    if (ready && document.activeElement === document.body) {
      panel.current?.querySelector('select')?.focus({preventScroll:true});
    }
  }, [ready]);
  if (!r || !plan || !ink) return <div ref={panel} role="status">
    <h2>Tusjguide</h2>{guide.failed ? 'Ingen flater kunne leses. Gå tilbake til atelieret og prøv å åpne modellen igjen.' : 'Beregner tusjforslag for motivet …'}
  </div>;
  const current = r.steps[i];
  const pen = current.pen;
  const lesson = ink.lessons.get(r.id)![i];
  const layers = view === 'Tusjlag';
  const previewHint = guide.layerMode === 'progress' ? 'Valgt flate til og med trinn ' + (i+1) + '.' :
    guide.layerMode === 'overlap' ? 'Lilla omriss viser hvor fargene overlapper.' :
    'Simulert på papir. Trykk i bildet for å velge trinn.';
  const count = current.count + (lesson.undercoat ? r.steps[i+1].count : 0);
  const area = Math.round(100 * count / r.count) || '<1';
  const hint = layers ? previewHint : view === 'Trinn'
    ? (pen ? 'Fargelegg' : 'Spar papiret') + ' innenfor lilla omriss · ' + area + ' %.'
    : view === '3D' ? 'Du ser lyset i 3D. Velg Trinn for å fortsette.'
    : 'Trykk på en flate i fargekartet for å se trinnene.';
  return <div className="markerGuide" ref={panel}>
    <div className="guideTitle">Ohuhu Honolulu 72<span>Trykk på en flate i bildet</span></div>
    <select aria-label="Velg flate" title="Velg flate med originalmateriale" value={r.id} onChange={e => guide.select(plan.recipes.find(v => v.id === +e.target.value)!)}>
      {plan.recipes.map(v => <option key={v.id} value={v.id}>{v.name}{v.material && ' · ' + v.material}</option>)}
    </select>
    <div className="guideMeta">{r.difficulty} · {r.finish || 'Original'}{r.finish && r.finish !== r.material && ' valgt'} · {mood}</div>
    <div role="group" aria-label="Oppskrift" className="guideSteps">
      {r.steps.map((s,j) => {
        const code = s.pen?.code ?? 'Papir';
        const label = `${j+1}. ${s.label} ${code}`;
        return <button key={j} title={label} aria-label={label}
          aria-pressed={(view === 'Trinn' || layers) && i === j} onClick={()=>guide.go(j)}>
          <span>{j+1}<i style={{background:s.pen?.hex || '#fff'}}/></span>
          <b>{code}</b>
        </button>;
      })}
    </div>
    <div className="instruction" aria-live="polite">
      <div className="inkCard">
        <i style={{background:pen?.hex || '#fff'}}/>
        <div><small>Trinn {i+1} av {r.steps.length} · {current.label}</small>
          <b>{pen?.code ?? 'Papir'}</b>
          <small>{pen ? 'Eldre kode ' + pen.old : 'Uten tusj'}</small>
        </div>
      </div>
      {layers && <MixingStrip lesson={lesson} />}
      {pen && plan.profile && <small className="measuredNote">
        {plan.profile.samples[pen.code] ? 'Egen tusjprøve' : 'Digital tusjfarge'}
        {lesson.measured && <> · <i style={{background:lesson.measured}}/>Målt lagprøve</>}
      </small>}
      <p>{lesson.text}</p>
      <small>{hint}</small>
    </div>
    {layers && <InkControls guide={guide} change={changeInk}/>}
    <div className="budget">
      <details>
        <summary>Finn fram {plan.pens.length} {plan.pens.length===1 ? 'tusj' : 'tusjer'} til motivet</summary>
        <div className="penList">{plan.pens.map(p => <div key={p.code}><i style={{background:p.hex}}/><b>{p.code}</b><span>eldre {p.old}</span></div>)}</div>
      </details>
      <label htmlFor="guideLimit">Tusjgrense <b>{limit}</b></label>
      <input id="guideLimit" type="range" min={3} max={72} value={limit} onChange={e => change(+e.target.value)}/>
    </div>
    <button className="guideSave" title="Utskrivbart A4-ark med originalstrek og trinn for valgt flate"
      onClick={()=>setExerciseError(!saveExercise(plan,mood,line,ink,r))}>
      <Download size={15}/> Last ned én øvelse
    </button>
    {exerciseError && <p role="alert">Kunne ikke åpne originalstreken. Last siden på nytt og prøv igjen.</p>}
    <button className="guideSave" onClick={()=>saveSheet(plan,mood,line,ink,r)}><Download size={15}/> Last ned arbeidsark</button>
    {paperButton}
    <p className="caution">Prøv fargene på samme papir først. Skjermfargene er anslag. Blender 0 er fargeløs og kan flytte blekk. Spar hvitt papir til høylys.</p>
  </div>;
}
