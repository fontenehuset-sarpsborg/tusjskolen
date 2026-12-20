import type { Guide } from '../engine/markers/useMarkerGuide';

export function VaseStudy({guide}: {guide:Guide}) {
  const cool = guide.example?.mood==='Natt';
  return <div className="vaseStudy">
    <strong>Samme oransje vase</strong>
    <div className="inkChoices" role="group" aria-label="Sammenlign vasedetalj">
      <button aria-pressed={!cool} onClick={()=>guide.showVase(false)}>I dagslys</button>
      <button aria-pressed={cool} onClick={()=>guide.showVase(true)}>I blått lys</button>
    </div>
    <p>{cool ? 'Finn det lyse feltet. Spar papiret der før du legger den kjølige tonen. Lyseblå tusj kan ikke lysne et mørkt oransje lag.'
      : 'Se hvor vasen er lysest. Bytt til blått lys og sammenlign tusjkodene for samme vase.'}
      {' '}Trykk på et trinn for å se feltet.</p>
  </div>;
}
