import type { SceneSettings } from '../scene/types';
import { ArrowLeft, ArrowRight, Download, PenTool } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import type { Guide } from '../engine/markers/useMarkerGuide';
import { InkControls, MixingStrip } from './InkControls';
import { saveSheet } from '../engine/markers/sheet';
import './markers.css';

export function GuideButton({ open }: { open: () => void }) {
  return <button className="guideOpen" onClick={open}><PenTool size={16} />Tusjguide<ArrowRight size={15}/></button>;
}

export function GuideToolbar({ guide }: { guide: Guide }) {
  const { view, setView, recipe, step, go } = guide;
  if (!recipe) return <span role="status">{guide.failed ? 'Ingen synlige flater' : 'Leser lys og skygger …'}</span>;
  return <div className="guideTools" role="group" aria-label="Vis tusjguide">
    <button aria-label="Forrige trinn" disabled={!step} onClick={() => go(step-1)}><ArrowLeft size={16}/></button>
    {(['Trinn','Tusjlag','Alle tusjer','3D'] as const).map(v =>
      <button key={v} aria-label={v} aria-pressed={v === view} onClick={() => setView(v)}>
        <span className="longLabel">{v}</span>
        <span className="shortLabel">{v === 'Tusjlag' ? 'Lag' : v === 'Alle tusjer' ? 'Kart' : v}</span>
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
  return <div className="markerGuide" ref={panel}>
    <div className="guideTitle">OHUHU HONOLULU 72</div>
    {paperButton}
    <select aria-label="Velg flate" value={r.id} onChange={e => guide.select(plan.recipes.find(v => v.id === +e.target.value)!)}>
      {plan.recipes.map(v => <option key={v.id} value={v.id}>{v.name}{v.material && ' · ' + v.material}</option>)}
    </select>
    <div className="guideMeta">{r.difficulty} · {r.finish || 'Original'} · {mood}</div>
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
      <small>{layers ? previewHint : view === 'Trinn' ? 'Lilla omriss · ' + (Math.round(100 * current.count / r.count) || '<1') + ' % av flaten.' : view === '3D' ? 'Du ser lyset i 3D. Velg Trinn for å fortsette.' : 'Hele motivet med foreslåtte tusjfarger.'}</small>
    </div>
    {layers && <InkControls guide={guide} change={changeInk}/>}
    <div role="group" aria-label="Oppskrift" className="guideSteps">
      {r.steps.map((s,j) => <button key={j} aria-pressed={(view === 'Trinn' || layers) && i === j} onClick={()=>guide.go(j)}>
        <i style={{background:s.pen?.hex || '#fff'}}/><span>{j+1}. {s.label}</span>
        <b>{s.pen?.code ?? 'Papir'}</b>
      </button>)}
    </div>
    <div className="budget">
      <label htmlFor="guideLimit">Tusjgrense <b>{limit}</b></label>
      <input id="guideLimit" type="range" min={3} max={72} value={limit} onChange={e => change(+e.target.value)}/>
      <details>
        <summary>{plan.pens.length} tusjer i hele motivet</summary>
        <div className="penList">{plan.pens.map(p => <div key={p.code}><i style={{background:p.hex}}/><b>{p.code}</b><span>eldre {p.old}</span></div>)}</div>
      </details>
    </div>
    <button className="guideSave" onClick={()=>saveSheet(plan,mood,line,ink,r)}><Download size={15}/> Last ned arbeidsark</button>
    <p className="caution">Prøv fargene på samme papir først. Skjermfargene er anslag. Blender 0 er fargeløs og kan flytte blekk. Spar hvitt papir til høylys.</p>
  </div>;
}
