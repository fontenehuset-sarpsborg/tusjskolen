import type { SceneSettings } from '../../scene/types';
export function Overlay({
  line,
  calibrate,
}: {
  line: SceneSettings['line'];
  calibrate: boolean;
}) {
  return (
    <div
      className={'inkFrame' + (calibrate ? ' calibrating' : '')}
      style={{ transform: 'translate(var(--pan-x,0%),var(--pan-y,0%)) scale(var(--zoom,1))' }}
    >
      <img
        alt=""
        src={import.meta.env.BASE_URL + 'lineart/original.webp'}
        style={{
          left: line.x + '%',
          top: line.y + '%',
          transform: 'scale(' + line.scale / 100 + ')',
          opacity: line.opacity / 100,
          filter: line.dark && !calibrate ? 'brightness(.16)' : 'none',
        }}
      />
    </div>
  );
}
