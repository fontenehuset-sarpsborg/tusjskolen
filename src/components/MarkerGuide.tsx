import type { SceneSettings } from '../scene/types';
import { ArrowLeft, ArrowRight, Download, PenTool } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import type { Guide } from '../engine/markers/useMarkerGuide';
import type { Recipe } from '../engine/markers/markerEngine';
import { saveSheet } from '../engine/markers/sheet';
import './markers.css';

function advice(r: Recipe, i: number) {
  const s = r.steps[i];
  if (!s.pen && r.steps.length === 1) return 'Behold det hvite papiret i hele feltet. Velg neste flate når du er klar.';
  if (!s.pen) return 'La det markerte feltet stå hvitt. Fargelegg rundt det i de neste trinnene.';
  const prior = r.steps[i - 1]?.pen;
  if (r.material === 'Bakgrunn') return 'Legg jevne strøk fra vinduskarmen og inn. La himmelen få samme farge mellom alle sprossene.';
  if (/pels|tøffel/i.test(r.finish))
    return prior ? 'Dra korte, spisse strøk fra skyggen ut i den lysere pelsen. La noen lyse hår stå igjen.'
      : 'Bruk penselspissen. Løft den mot slutten av hvert korte strøk, og følg formen på pelsen.';
  if (/messing|metall|keramikk|glass|sølv|krom|gull|porselen/i.test(r.finish))
    return 'Følg buen med et jevnt strøk. Behold en skarp kant der lyset speiler seg i overflaten.';
  if (/blad/i.test(r.finish)) return 'Dra strøk fra midtnerven mot kanten av bladet. Løft spissen gradvis.';
  if (/tre|lakk|eik|ask|list|bjørk|valnøtt|furu/i.test(r.finish))
    return 'Følg treets lengderetning. Bruk smale, parallelle strøk og la litt lys skinne mellom dem.';
  if (/skjerm|papir/i.test(r.finish)) return 'Følg foldene i skjermen. Løft spissen mot lyset fra pæren.';
  if (/fløyel|pute/i.test(r.finish)) return 'Dra myke strøk i samme retning langs buen. Stopp før den lyse kanten.';
  if (prior) return s.label === 'Skygge'
    ? 'Start i den mørkeste delen. Løft spissen mot den lyse kanten, og myk opp bare overgangen med ' + prior.code + '.'
    : 'Legg ett tynt lag i feltet. Møt grunnfargen med korte strøk mens kanten fortsatt er fuktig.';
  return /bomull|kant|lin|quilt|ull/i.test(r.finish)
    ? 'Følg stoffets buer med lette strøk. Fyll ett markert felt om gangen med litt overlapp.'
    : 'Dekk det markerte feltet med ett jevnt lag. La strøkene møtes mens kanten er fuktig.';
}

export function GuideButton({ open }: { open: () => void }) {
  return <button className="guideOpen" onClick={open}><PenTool size={16} />Tusjguide<ArrowRight size={15}/></button>;
}

export function GuideToolbar({ guide }: { guide: Guide }) {
  const { view, setView, recipe, step, go } = guide;
  if (!recipe) return <span role="status">{guide.failed ? 'Ingen synlige flater' : 'Leser lys og skygger …'}</span>;
  return <div className="guideTools" role="group" aria-label="Vis tusjguide">
    <button aria-label="Forrige trinn" disabled={!step} onClick={() => go(step-1)}><ArrowLeft size={16}/></button>
    {(['Trinn','Alle tusjer','3D'] as const).map(v =>
      <button key={v} aria-pressed={v === view} onClick={() => setView(v)}>{v}</button>)}
    <button aria-label="Neste trinn" disabled={step === recipe.steps.length-1} onClick={() => go(step+1)}><ArrowRight size={16}/></button>
  </div>;
}

export function GuidePanel({ guide, limit, change, mood, line }: {
  guide: Guide; limit: number; change: (v:number)=>void; mood:string; line:SceneSettings['line'];
}) {
  const { recipe:r, plan, step:i, view } = guide;
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const parent = panel.current?.parentElement;
    if (parent) parent.scrollTop = 0;
  }, [r?.id]);
  const ready = Boolean(r);
  useLayoutEffect(() => {
    if (ready && document.activeElement === document.body) {
      panel.current?.querySelector('select')?.focus({preventScroll:true});
    }
  }, [ready]);
  if (!r || !plan) return <div ref={panel} role="status">
    <h2>Tusjguide</h2>{guide.failed ? 'Ingen flater kunne leses. Gå tilbake til atelieret og prøv å åpne modellen igjen.' : 'Beregner tusjforslag for motivet …'}
  </div>;
  const current = r.steps[i];
  const pen = current.pen;
  return <div className="markerGuide" ref={panel}>
    <div className="guideTitle">OHUHU HONOLULU 72</div>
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
      <p>{advice(r,i)}</p>
      <small>{view === 'Trinn' ? 'Lilla omriss · ' + (Math.round(100 * current.count / r.count) || '<1') + ' % av flaten.' : view === '3D' ? 'Du ser lyset i 3D. Velg Trinn for å fortsette.' : 'Hele motivet med foreslåtte tusjfarger.'}</small>
    </div>
    <div role="group" aria-label="Oppskrift" className="guideSteps">
      {r.steps.map((s,j) => <button key={j} aria-pressed={view === 'Trinn' && i === j} onClick={()=>guide.go(j)}>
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
    <button className="guideSave" onClick={()=>saveSheet(plan,mood,line)}><Download size={15}/> Last ned arbeidsark</button>
    <p className="caution">Prøv fargene på samme papir først. Skjermfargene er anslag. Blender 0 er fargeløs og kan flytte blekk. Spar hvitt papir til høylys.</p>
  </div>;
}
