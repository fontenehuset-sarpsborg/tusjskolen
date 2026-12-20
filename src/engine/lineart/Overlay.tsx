import { useState } from 'react';
import type { SceneSettings } from '../../scene/types';
export function Overlay({
  line,
  calibrate,
}: {
  line: SceneSettings['line'];
  calibrate: boolean;
}) {
  const [missing,setMissing]=useState(false);
  const [attempt,setAttempt]=useState(0);
  return <>
    <div
      className={'inkFrame' + (calibrate ? ' calibrating' : '')}
      style={{ transform: 'translate(var(--pan-x,0%),var(--pan-y,0%)) scale(var(--zoom,1))' }}
    >
      <img
        alt=""
        src={import.meta.env.BASE_URL + 'lineart/original.webp' + (attempt ? '?retry='+attempt : '')}
        onError={()=>setMissing(true)}
        onLoad={()=>setMissing(false)}
        style={{
          visibility:missing ? 'hidden' : undefined,
          left: line.x + '%',
          top: line.y + '%',
          transform: 'scale(' + line.scale / 100 + ')',
          opacity: line.opacity / 100,
          filter: line.dark && !calibrate ? 'brightness(.16)' : 'none',
        }}
      />
    </div>
    {missing && <div className="sceneError" role="alert">
      <span>Originalstreken mangler.</span>
      <button onClick={()=>setAttempt(n=>n+1)}>Hent strek på nytt</button>
    </div>}
  </>;
}
