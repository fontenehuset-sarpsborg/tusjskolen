import { defaultScene } from '../../scene/defaults.ts';
import { moodSettings } from '../lighting/presets.ts';
import type { SceneSettings } from '../../scene/types';

// A temporary lesson uses the same renderer, light rig and marker analysis
// as an ordinary roll. It has no scene history and never writes over a drawing.
export function vaseStudy(cool:boolean):SceneSettings {
  const mood = moodSettings(cool ? 'Natt' : 'Dagslys');
  if (cool) {
    mood.lights.table.enabled=false;
    mood.lights.extra={enabled:true,power:92,kelvin:6500,tint:'#49b6ff'};
  }
  return {
    ...defaultScene,...mood, extraX:48, extraZ:3, white:'Av',
    selected:'plant', meshOverrides:{ Vase:{color:'#ef8743',difficulty:'Avansert'} },
  };
}
