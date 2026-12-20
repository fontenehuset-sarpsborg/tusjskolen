import { VaseStudy } from './VaseStudy';
import type { SceneSettings } from '../scene/types';
import { ArrowLeft, ArrowRight, Download, PenTool } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { Guide } from '../engine/markers/useMarkerGuide';
import type { Recipe } from '../engine/markers/markerEngine';
import { InkControls, LitColour, MixingStrip } from './InkControls';
import { saveExercise, saveSheet } from '../engine/markers/sheet';
import { WhiteReplay } from './WhiteReplay';
import './markers.css';
import './whiteReplay.css';

export function GuideButton({ open }: { open: () => void }) {
  return <button className="guideOpen" aria-label="Tusjguide" title="Se tusjkoder og øv på papir" onClick={open}>
    <PenTool size={16}/>Tusjguide<small>Se trinnene</small><ArrowRight size={15}/>
  </button>;
}

const codeFor = (s:Recipe['steps'][number]) => s.white ? 'Hvit' : s.pen?.code ?? 'Papir';
const mixed = (s:Recipe['steps'][number]) => s.layers?.some(p=>p.code!==s.pen?.code);

function GuideMethod({ guide }: { guide:Guide }) {
  if (guide.plan?.challenge) {
    const pens=guide.plan.pens;
    return <div className="guideChallenge"><b>{pens.length===1 ? 'Én tusj' : 'To tusjer'}</b>
      <span>{pens.map(p=>p.code).join(' + ')}</span></div>;
  }
  return <div className="guideMethod inkChoices" role="group" aria-label="Velg fremgangsmåte">
    <button aria-pressed={guide.method==='layers'} onClick={()=>guide.setMethod('layers')}
      aria-label="Lag på lag" aria-describedby="layers-tip">
      Lag på lag<small id="layers-tip">Bygg skygger</small>
    </button>
    <button aria-pressed={guide.method==='nearest'} onClick={()=>guide.setMethod('nearest')}
      aria-label="Nærmeste farge" aria-describedby="nearest-tip">
      Nærmeste farge<small id="nearest-tip">Ett lag per felt</small>
    </button>
  </div>;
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
  const { recipe:r, plan, ink, step:i, view, stroke, strokeIndex } = guide;
  const panel = useRef<HTMLDivElement>(null);
  const exerciseInfo = useId(), sheetInfo = useId();
  const [exerciseError, setExerciseError] = useState(false);
  useLayoutEffect(() => {
    const parent = panel.current?.parentElement;
    if (parent) {
      parent.scrollTop = 0;
      // Start the vase comparison at its light switches, including on
      // short phones where scrolling to the first code would hide both.
      if (guide.example && view==='3D') return;
      // Leave room for the first action as well as the pen code on a phone.
      const action = panel.current?.querySelector('.guideAction')?.getBoundingClientRect();
      const bottom = parent.getBoundingClientRect().bottom;
      if (action && action.top + 20 > bottom) parent.scrollTop = action.top + 26 - bottom;
    }
  }, [r?.id, guide.target]);
  useLayoutEffect(() => {
    const el = panel.current;
    const sidebar = el?.parentElement;
    if (el && sidebar && stroke) {
      // Keep the next stroke button and replay together, even when the
      // toolbar or an object on the page was used to jump to this step.
      const area = sidebar.getBoundingClientRect();
      const replay = el.querySelector('.replayTools')?.getBoundingClientRect();
      const jump = el.querySelector('.jumpToHighlights')?.getBoundingClientRect();
      if (replay && jump && (replay.bottom > area.bottom || jump.top < area.top))
        sidebar.scrollTop += Math.max(jump.top-area.top-6,replay.bottom-area.bottom+5);
      return;
    }
    if (el && sidebar && document.activeElement?.closest('.guideTools, .guideSteps')) {
      const code = el.querySelector('.instruction');
      if (code) {
        const area = sidebar.getBoundingClientRect(), card = code.getBoundingClientRect();
        // On a phone, keep the pressed step and as much of its lesson as
        // possible in view together. Arrow buttons stay above the panel.
        const steps = el.querySelector('.guideSteps')!.getBoundingClientRect();
        const top = document.activeElement.closest('.guideSteps') ? steps.top : card.top;
        const offset = Math.min(top - area.top - 5, card.bottom - area.bottom + 6);
        if (offset > 0 || top < area.top)
          sidebar.scrollTop += top < area.top ? top - area.top - 5 : offset;
      }
    }
  }, [i,view,stroke,guide.target]);
  const ready = Boolean(r);
  useLayoutEffect(() => {
    if (ready && document.activeElement === document.body) {
      const focus = guide.example ? '.vaseStudy [aria-pressed=true]' : 'select';
      panel.current?.querySelector<HTMLElement>(focus)?.focus({preventScroll:true});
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
    guide.layerMode === 'overlap' ? 'Skraveringen viser hvor strøkene overlapper.' :
    'Simulert på papir. Trykk i bildet for å velge trinn.';
  const count = current.count + (lesson.undercoat ? r.steps[i+1].count : 0);
  const total = plan.strokes?.length ?? 0;
  const jumpLabel = !stroke ? 'Vis høylys' : total > 1 ? 'Neste høylys' : 'Til første trinn';
  const area = Math.round(100 * count / r.count) || '<1';
  const hint = layers ? previewHint : view === 'Trinn'
    ? (stroke ? 'Ringen viser hvor du skal tegne.' : 'Skravert felt · ' + area + ' % av flaten.')
    : 'Trykk i bildet for å finne trinnet for akkurat det feltet.';
  return <div className="markerGuide" ref={panel}>
    <div className="guideTitle">Ohuhu Honolulu 72<span>Trykk på en flate i bildet</span></div>
    <GuideMethod guide={guide}/>
    {guide.example && <VaseStudy guide={guide}/>}
    <select aria-label="Velg flate" title="Velg flate med originalmateriale" value={r.id} onChange={e => guide.select(plan.recipes.find(v => v.id === +e.target.value)!)}>
      {plan.recipes.map(v => <option key={v.id} value={v.id}>{v.name}{v.material && ' · ' + v.material}</option>)}
    </select>
    <div role="group" aria-label="Oppskrift" className="guideSteps">
      {r.steps.map((s,j) => {
        const code = codeFor(s);
        const label = `${j+1}. ${s.label} ${s.layers?.map(p=>p.code).join(', så ') || code}`;
        return <button key={j} title={label} aria-label={label}
          aria-pressed={(view === 'Trinn' || layers) && i === j} onClick={()=>guide.go(j)}>
          <span>{j+1}<i style={{background:s.preview ?? s.pen?.hex ?? '#fff'}}/></span>
          {mixed(s) && <small className="firstCoat">{s.layers![0].code} ↓</small>}
          <b>{code}</b>
          {s.layers?.length && !mixed(s) ? <small>{s.layers.length} lag</small> : null}
        </button>;
      })}
    </div>
    {total>0 && <button className="jumpToHighlights" aria-label={jumpLabel}
      onClick={()=>stroke && total===1 ? guide.go(0) : guide.showHighlight((strokeIndex+1)%total)}>
      <span>{jumpLabel}</span>
      <small>{stroke ? strokeIndex+1+' av '+total : total+' strøk'}</small>
      {stroke && total===1 ? <ArrowLeft size={15}/> : <ArrowRight size={15}/>}
    </button>}
    <div className={'instruction'+(stroke?' whiteInstruction':'')} aria-live="polite">
      <div className="inkCard">
        <i style={{background:current.preview ?? pen?.hex ?? '#fff'}}/>
        <div><small>Trinn {i+1} av {r.steps.length} · {stroke ? r.name : current.label}</small>
          {mixed(current) ? <>
            <b>{lesson.codes.join(' → ')}</b>
            <small>Eldre koder {current.layers!.map(p=>p.old).join(' → ')}</small>
          </> : <>
            <b>{codeFor(current)}</b>
            {!stroke && <small>{pen ? 'Eldre kode ' + pen.old : current.white ? 'Dekkende tusj · Posca' : 'Uten tusj'}</small>}
          </>}
        </div>
      </div>
      {stroke && guide.frame && <WhiteReplay key={strokeIndex} stroke={stroke} name={r.name} number={strokeIndex+1} count={total}
        frame={guide.frame} line={line} width={current.whiteWidth ?? .4}/>}
      <p className="guideAction">{lesson.text}</p>
      <small className={(!stroke && view==='Trinn') || (layers && guide.layerMode==='overlap') ? 'zoneHint' : ''}>{hint}</small>
      <LitColour base={plan.challenge ? undefined : r.baseHex} target={current.target}/>
      {(layers || lesson.codes.length>1) && <MixingStrip lesson={lesson} coats={current.coats}/>}
      {pen && plan.profile && <small className="measuredNote">
        {plan.profile.samples[pen.code] ? 'Egen tusjprøve' : 'Digital tusjfarge'}
        {lesson.measured && <> · <i style={{background:lesson.measured}}/>Målt lagprøve</>}
      </small>}
      <div className="guideMeta">{r.difficulty} · {r.finish || 'Original'}{r.finish && r.finish !== r.material && ' valgt'} · {mood}</div>
    </div>
    {view==='Trinn' && !stroke && <div className="guideTip">Vil du finne tusjkoden for en skygge? Velg <b>Tusjlag</b> og trykk på skyggen.</div>}
    <div className="budget">
      {!plan.challenge && <>
        <label htmlFor="guideLimit">Maks fargetusjer <b>{limit}</b></label>
        <input id="guideLimit" type="range" min={3} max={72} value={limit} onChange={e => {
          change(+e.target.value);
          if (view==='3D') guide.setView('Tusjlag');
          guide.setMode('full');
        }}/>
      </>}
      <details>
        <summary>Finn fram {plan.pens.length} {plan.pens.length===1 ? 'tusj' : 'tusjer'} til motivet</summary>
        <div className="penList">{plan.pens.map(p => <div key={p.code}><i style={{background:p.hex}}/><b>{p.code}</b><span>eldre {p.old}</span></div>)}</div>
      </details>
      {plan.white && <p className="whitePen">I tillegg kan du bruke en hvit Posca til de markerte høylysene.</p>}
      {!plan.challenge && <small>Blender 0 og hvit tusj teller ikke som farger.</small>}
    </div>
    {layers && <InkControls guide={guide} change={changeInk}/>}
    <button className="guideSave" aria-label="Last ned én øvelse" aria-describedby={exerciseInfo}
      onClick={()=>setExerciseError(!saveExercise(plan,mood,line,ink,r))}>
      <Download size={17}/><span>Last ned én øvelse
        <small id={exerciseInfo}>Valgt flate og tegning · én A4-side</small>
      </span>
    </button>
    {exerciseError && <p role="alert">Kunne ikke åpne originalstreken. Last siden på nytt og prøv igjen.</p>}
    <button className="guideSave" aria-label="Last ned arbeidsark" aria-describedby={sheetInfo}
      onClick={()=>saveSheet(plan,mood,line,ink,r)}>
      <Download size={17}/><span>Last ned arbeidsark
        <small id={sheetInfo}>Hele motivet · tusjliste og oppskrifter</small>
      </span>
    </button>
    {paperButton}
    <p className="caution">Prøv fargene på samme papir først. Skjermfargene er anslag. Blender 0 er fargeløs og kan flytte blekk. Spar hvitt papir til høylys.</p>
  </div>;
}
