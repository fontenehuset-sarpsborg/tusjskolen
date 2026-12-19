import { useId } from 'react';
import type { InkSettings, Lesson } from '../engine/markers/ink';
import type { Guide } from '../engine/markers/useMarkerGuide';

export function MixingStrip({ lesson }: { lesson: Lesson }) {
  if (!lesson.codes.length) return null;
  // Exact samples instead of letting CSS recompute an RGB approximation.
  return <div className="mixSample">
    <div className="inkStrip" aria-hidden="true">
      {lesson.strip.map((color,i) => <span key={i} style={{backgroundColor:color}}/>)}
    </div>
    <div className="inkOrder">{lesson.codes.join(' → ')}</div>
  </div>;
}

export function InkControls({ guide, change }: { guide: Guide; change:(value:InkSettings)=>void }) {
  const id = useId();
  if (!guide.ink || !guide.recipe) return null;
  const {settings:s} = guide.ink;
  const single = s.passes === 1;
  const current = guide.recipe;
  const lesson = guide.ink.lessons.get(current.id)![guide.step];
  return <div className="inkControls">
    {current.steps.length > 1 && <div role="group" aria-label="Vis lag" className="inkChoices">
      <button aria-pressed={guide.layerMode === 'full'} onClick={()=>guide.setMode('full')}>Ferdig</button>
      <button aria-pressed={guide.layerMode === 'progress'} onClick={()=>guide.setMode('progress')}>Til trinn {guide.step+1}</button>
      {lesson.overlap > 0 && <button aria-pressed={guide.layerMode === 'overlap'} onClick={()=>guide.setMode('overlap')}>Overlapp</button>}
    </div>}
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
  </div>;
}
