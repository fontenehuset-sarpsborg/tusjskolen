import { Eye } from 'lucide-react';
import type { Guide } from '../engine/markers/useMarkerGuide';
import { describe } from '../state/harmony';
import './markerBudget.css';

type Props = {
  guide: Guide;
  limit: number;
  change: (limit:number)=>void;
  comparing: boolean;
  compare: ()=>void;
};

export function MarkerBudget({guide,limit,change,comparing,compare}:Props) {
  const { plan, failed, pending } = guide;
  const pens = plan?.pens ?? [];
  const chips = pens.map(p=>({...p,...describe(p.hex)})).sort((a,b)=>b.lightness-a.lightness);
  const measured = pens.filter(p=>plan?.profile?.samples[p.code]).length;
  return <section className="markerBudget" aria-label="Tusjer i bildet">
    <div className="limitHeading">
      <label htmlFor="markerLimit">Maks fargetusjer <b>{limit}</b></label>
      <button type="button" disabled={!plan || !!failed} onClick={compare}
        title={comparing ? 'Vis bildet med valgte tusjer' : 'Sammenlign med målbildet før valg av tusjer'}>
        <Eye size={14} aria-hidden/>{comparing ? 'Vis tusj' : 'Vis mål'}
      </button>
    </div>
    <input type="range" min="3" max="72" id="markerLimit" value={limit}
      aria-label="Maks fargetusjer" onChange={e=>change(e.target.valueAsNumber)}/>
    {failed ? <span role="alert">Kunne ikke beregne tusjene. Viser målbildet.</span> :
      <details>
        <summary>
          <span role="status">{pending ? 'Velger tusjer …' : comparing ? 'Målbilde · uten grense' :
            pens.length+' i bruk'}</span>
          {!comparing && <span className="budgetStrip" aria-hidden>{chips.map(p=>
            <i key={p.code} style={{background:p.hex}}/>)}</span>}
        </summary>
        <div className="penRoster">
          {chips.map(p=><div key={p.code}>
            <i style={{background:p.hex}}/><b>{p.code}</b><span>{p.name}</span>
            <span aria-label={'Lyshet '+p.lightness}>{p.lightness}</span>
          </div>)}
        </div>
        <p>{guide.method==='layers' ? 'Lag på lag' : 'Nærmeste farge'} · lyshet 0–100. {measured ? measured+' av '+pens.length+' enkeltfarger målt på eget papir.' : 'Enkeltfargene er anslag.'}</p>
        <p>Flere lag av samme tusj teller én gang. Blender 0 og hvit tusj er utenom.</p>
      </details>}
  </section>;
}
