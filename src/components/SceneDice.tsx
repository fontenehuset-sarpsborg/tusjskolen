import { Dice5, Lock, Unlock } from 'lucide-react';
import type { SceneObjectId, SceneSettings } from '../scene/types';
import type { BlenderMeshSelection } from './ThreeScene';
import { visibleColor } from '../state/edit';

const samples: [SceneObjectId, string][] = [
  ['blanket','Dyne • Fluffy'], ['decor','Sløyfe'], ['bed','Hodegavl'], ['pillow','Hodepute'],
  ['curtain','Gardin'],
];

export function SceneDice({scene, meshes, disabled, roll, toggleLight}:{
  scene: SceneSettings;
  meshes: BlenderMeshSelection[];
  disabled: boolean;
  roll: ()=>void;
  toggleLight: ()=>void;
}) {
  const title = scene.paletteTitle ?? scene.paletteHistory?.at(-1);
  return <>
    <div className="diceRow">
      <button className="fullButton" aria-label="Kast terningen for hele scenen"
        title="Kast terningen for hele scenen" disabled={disabled} onClick={roll}>
        <Dice5 size={19}/>Kast terningen
      </button>
      <button className="lightLock" aria-label="Behold lyset ved terningkast" aria-pressed={Boolean(scene.keepLighting)}
        title={scene.keepLighting?'Lås opp lyset for terningkast':'Behold lyset ved terningkast'}
        onClick={toggleLight}>
        {scene.keepLighting?<Lock size={14}/>:<Unlock size={14}/>}Lys
      </button>
    </div>
    {title && <div className="rollResult" role="status">
      <span title="Hovedfarge og aksent ved siste kast">{title}</span>
      <div aria-hidden="true">{samples.map(([id,name])=>{
        const mesh=meshes.find(m=>m.name===name) ?? meshes.find(m=>m.category===id);
        const object=scene.objects.find(o=>o.id===id);
        const color=mesh ? visibleColor(scene,mesh) : object?.color;
        return <i key={id} title={(mesh?.name ?? object?.name)+' · '+color} style={{background:color}}/>;
      })}</div>
    </div>}
  </>;
}
