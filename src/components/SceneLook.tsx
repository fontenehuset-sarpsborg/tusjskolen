import { DoorOpen, MoonStar, Sparkles, Sun, Sunrise, Sunset } from 'lucide-react';
import { doorMood, moods, moodSettings, styles } from '../engine/lighting/presets';
import type { SceneSettings } from '../scene/types';
import './sceneLook.css';

const icons = [Sunrise, Sun, Sunset, MoonStar, Sparkles, DoorOpen];
const descriptions = {
  Tusj: 'Markerte skygger og synlige tusjstrøk',
  Blåtime: 'Blå skygger og varm glød',
  '3D': 'Vis de opprinnelige 3D-materialene',
};

type Props = {
  scene: SceneSettings;
  live: boolean;
  change: (patch: Partial<SceneSettings>) => void;
};

export function SceneLook({ scene, live, change }: Props) {
  const showLook = live && scene.illustration;
  return <div className="sidebarGroup moodBlock">
    {live && !showLook && <button className="toggle showIllustration" onClick={() => change({illustration:true})}>
      Tilbake til illustrasjonen
    </button>}
    {showLook && <>
      <div className="lookTitle">Fargestil</div>
      <div className="lookStyles" role="group" aria-label="Fargestil">
        {styles.map(stil => <button key={stil} title={descriptions[stil]}
          aria-pressed={scene.stil === stil} onClick={() => {
            if (scene.stil !== stil) change({stil});
          }}>
          <i aria-hidden="true" data-style={stil}/>{stil}
        </button>)}
      </div>
    </>}
    <div className="lookTitle">Lys i bildet</div>
    <div className="moods" role="group" aria-label="Lys i bildet">
      {moods.map((mood, i) => {
        if (!showLook && mood === doorMood) return null;
        const Icon = icons[i];
        return <button key={mood} aria-pressed={scene.mood === mood}
          className={scene.mood === mood ? 'active' : ''}
          onClick={() => change({...moodSettings(mood),shot:undefined})}>
          <Icon size={16} aria-hidden="true"/>{mood}
        </button>;
      })}
    </div>
    {showLook && <>
      <label htmlFor="doorOpening">Døråpning <strong>{scene.door ? scene.door+'%' : 'Lukket'}</strong></label>
      <input id="doorOpening" type="range" aria-label="Døråpning" min="0" max="100"
        aria-valuetext={scene.door ? scene.door+' %' : 'Lukket'}
        value={scene.door} onChange={e => change({door:e.target.valueAsNumber})}/>
    </>}
  </div>;
}
