import { useId } from 'react';
import type { InkSettings, Lesson } from '../engine/markers/ink';
import type { Guide } from '../engine/markers/useMarkerGuide';
import { warmth } from '../engine/markers/oklab';
import { colorName, tone } from '../state/harmony';

function describe(hex:string) {
  const t = tone(hex);
  const name = t.hue >= 37 && t.hue < 69 && t.chroma > .105 && t.L > .6 ? 'Oransje' : colorName(t);
  return { hex, name, temperature:warmth(t), lightness:Math.round(t.L * 100) };
}

export function LitColour({ base, target }: { base?:string; target?:[number,number,number] }) {
  if (!target) return null;
  const source = base && describe(base);
  const lit = describe('#' + target.map(v => Math.round(v).toString(16).padStart(2,'0')).join(''));
  return <div className="litColour">
    <div>
      {source && <><span><i style={{background:source.hex}}/>Objekt · {source.name.toLowerCase()}</span>
        <span aria-hidden="true">→</span></>}
      <span><i style={{background:lit.hex}}/>Mål · {lit.name.toLowerCase()}</span>
    </div>
    <small title="Anslått lyshet i bildet fra 0 (svart) til 100 (hvitt)">
      {lit.temperature} · Lyshet {lit.lightness}/100
    </small>
  </div>;
}

export function MixingStrip({ lesson, coats }: { lesson: Lesson; coats?:string[] }) {
  if (!lesson.codes.length) return null;
  const { codes } = lesson;
  const repeat = !coats && codes.length > 1 && codes.every(c => c===codes[0]);
  const label = repeat ? 'Opptil ' : lesson.overlap ? 'Overlapp · ' : '';
  // Exact samples instead of letting CSS recompute an RGB approximation.
  return <div className="mixSample">
    {!!lesson.strip.length && <div className="inkStrip" aria-hidden="true">
      {lesson.strip.map((color,i) => <span key={i} style={{backgroundColor:color}}/>)}
    </div>}
    <div className="inkSequence">
      <span>{label}{codes.length} lag</span>
      <b className="inkOrder" aria-label={codes.join(', så ')}>{codes.join(' → ')}</b>
    </div>
    {coats && coats.length>1 && <small>Lyshet etter hvert lag · {coats.map(hex=>describe(hex).lightness).join(' → ')}</small>}
  </div>;
}

export function InkControls({ guide, change }: { guide: Guide; change:(value:InkSettings)=>void }) {
  const id = useId();
  if (!guide.ink || !guide.recipe) return null;
  const {settings:s} = guide.ink;
  const single = s.passes === 1;
  const current = guide.recipe;
  const lesson = guide.ink.lessons.get(current.id)![guide.step];
  const fixed = guide.plan?.challenge || guide.method === 'nearest';
  if (fixed && current.steps.length === 1) return null;
  return <div className="inkControls">
    {current.steps.length > 1 && <div role="group" aria-label="Vis lag" className="inkChoices">
      <button aria-pressed={guide.layerMode === 'full'} onClick={()=>guide.setMode('full')}>Ferdig</button>
      <button aria-pressed={guide.layerMode === 'progress'} onClick={()=>guide.setMode('progress')}>Til trinn {guide.step+1}</button>
      {lesson.overlap > 0 && <button aria-pressed={guide.layerMode === 'overlap'} onClick={()=>guide.setMode('overlap')}>Overlapp</button>}
    </div>}
    {!fixed && <>
      <div className="inkRow">
        <span>Maks lag</span>
        <div className="inkChoices" role="group" aria-label="Maks lag">
          {([1,2,3] as const).map(n =>
            <button key={n} aria-pressed={s.passes === n} onClick={()=>change({...s, passes:n})}>{n}</button>)}
        </div>
      </div>
      {!single && <>
        <div className="inkChoices" role="group" aria-label="Tid mellom lag">
          <button aria-pressed={s.wet} onClick={()=>change({...s, wet:true})}>Vått i vått</button>
          <button aria-pressed={!s.wet} onClick={()=>change({...s, wet:false})}>La tørke</button>
        </div>
        <label htmlFor={id} className="inkRow">Mykhet <b>{s.softness} %</b></label>
        <input id={id} type="range" min={0} max={100} step={5} aria-label="Mykhet"
          value={s.softness} onChange={e=>change({...s,softness:e.target.valueAsNumber})}/>
      </>}
      <small>{single ? 'Ett lag per felt. Velg to eller tre for å blande.' :
        'Gjelder hele motivet. ' + (s.softness ? 'Prøv strøkene på en papirbit.' : 'Ingen overlapp mellom fargene.')}</small>
    </>}
  </div>;
}
