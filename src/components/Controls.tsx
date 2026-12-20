import { colorName, tone } from '../state/harmony';
import { useId, useState } from 'react';
import type { SceneSettings } from '../scene/types';
import { defaultScene } from '../scene/defaults';
import { labels, windowAngle, type Source } from '../engine/lighting/presets';

const lightColors:Record<string,string> = {
  '#76beff':'Isblå', '#639aff':'Blå', '#885aff':'Fiolett', '#ff68a6':'Rosa',
  '#ff9573':'Korall', '#ffb457':'Gyllen', '#ffe578':'Gul', '#4edfcf':'Turkis',
};

export function Controls({
  scene: s,
  change,
  calibrate,
  setCalibrate,
}: {
  scene: SceneSettings;
  change: (patch: Partial<SceneSettings>) => void;
  calibrate: boolean;
  setCalibrate: (v: boolean) => void;
}) {
  const statusId = useId();
  const [selected, setId] = useState<Source>();
  // Follow an active light until the user starts editing a particular source.
  const id = selected ?? (['window', 'table', 'wall', 'ambient', 'extra'] as const)
    .find(key => s.lights[key].enabled && s.lights[key].power > 0) ?? 'window';
  const light = s.lights[id];
  const setLight = (patch: Partial<typeof light>) => {
    setId(id);
    change({ lights: { ...s.lights, [id]: { ...light, ...patch } } });
  };
  function slider(
    name: string,
    value: number,
    min: number,
    max: number,
    step: number,
    set: (v: number) => void,
    unit = '%',
    description?: string,
  ) {
    return (
      <label>
        {name}{' '}
        <strong>
          {Number(value.toFixed(2))}
          {unit}
        </strong>
        <input
          type="range"
          aria-label={name}
          aria-describedby={description}
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
    );
  }
  return (
    <div className="controls">
      <details className="lineDetails" onToggle={e=>{if(!e.currentTarget.open)setCalibrate(false);}}>
        <summary>Visning og strek</summary>
      <label>
        <input
          type="checkbox"
          checked={s.illustration}
          onChange={() => {
            setCalibrate(false);
            change({ illustration: !s.illustration });
          }}
        />{' '}
        Illustrasjonsmodus
      </label>
      {s.illustration && (
        <>
          {slider('Originalstrek', s.line.opacity, 0, 100, 1, (opacity) =>
            change({ line: { ...s.line, opacity } }),
          )}
          <button
            className="toggle"
            aria-pressed={calibrate}
            onClick={() => setCalibrate(!calibrate)}
          >
            {calibrate ? 'Ferdig med kalibrering' : 'Kalibrer strek'}
          </button>
          {calibrate && (
            <div>
              <p>
                Rosa viser originalstreken. Bruk piltastene på valgt glidebryter
                for finjustering.
              </p>
              {slider('X', s.line.x, -25, 25, 0.05, (x) =>
                change({ line: { ...s.line, x } }),
              )}
              {slider('Y', s.line.y, -25, 25, 0.05, (y) =>
                change({ line: { ...s.line, y } }),
              )}
              {slider('Skala', s.line.scale, 60, 140, 0.1, (scale) =>
                change({ line: { ...s.line, scale } }),
              )}
              <label>
                <input
                  type="checkbox"
                  checked={s.line.dark}
                  onChange={() =>
                    change({ line: { ...s.line, dark: !s.line.dark } })
                  }
                />{' '}
                Mørk strek etter kalibrering
              </label>
              <button
                className="toggle"
                onClick={() => change({ line: defaultScene.line })}
              >
                Nullstill strek
              </button>
            </div>
          )}
        </>
      )}
      </details>
      <details>
        <summary>Lyskilder og skygger</summary>
        {(Object.keys(labels) as Source[]).map((key) => (
          <div key={key} className="source">
            <input
              type="checkbox"
              aria-label={labels[key]}
              checked={s.lights[key].enabled}
              onChange={() => {
                setId(key);
                change({
                  lights: {
                    ...s.lights,
                    [key]: {
                      ...s.lights[key],
                      enabled: !s.lights[key].enabled,
                    },
                  },
                });
              }}
            />
            <button aria-pressed={id === key} onClick={() => setId(key)}>
              {labels[key]}
            </button>
          </div>
        ))}
        <div className="lightSettings">
          <div id={statusId} className="lightStatus" role="status">
            {labels[id]} · {light.enabled ? 'På' : 'Av'}
          </div>
          {slider('Intensitet', light.power, 0, 200, 1,
            (power) => setLight({ power }), '%', statusId)}
          <label className="lightHue">
            Fargetone
            {light.tint && <i aria-hidden="true" style={{background:light.tint}}/>}
            <select value={light.tint??''} aria-label="Fargetone" onChange={e=>setLight({tint:e.target.value || undefined})}>
              <option value="">Temperatur</option>
              {light.tint && !lightColors[light.tint] && <option value={light.tint}>{colorName(tone(light.tint))} · valgt</option>}
              {Object.entries(lightColors).map(([hex,name])=><option key={hex} value={hex}>{name}</option>)}
            </select>
          </label>
          {light.tint && <small>Juster temperaturen for å fjerne fargetonen.</small>}
          {slider('Temperatur', light.kelvin, 2000, 11000, 100,
            (kelvin) => setLight({ kelvin, tint:undefined }), ' K', statusId)}
          {id === 'window' &&
            slider('Lysvinkel', windowAngle(s.mood, light.elevation), 5, 65, 1,
              (elevation) => setLight({ elevation }), '°', statusId)}
          {id === 'extra' && (
            <>
              {slider('Sideveis', s.extraX, -100, 100, 1,
                (extraX) => change({ extraX }), '%', statusId)}
              {slider('Dybde', s.extraZ, -100, 100, 1,
                (extraZ) => change({ extraZ }), '%', statusId)}
            </>
          )}
        </div>
        <label>
          Skygger{' '}
          <select aria-label="Skygger"
            value={s.shadows}
            onChange={(e) =>
              change({ shadows: e.target.value as SceneSettings['shadows'] })
            }
          >
            {['Av', 'Normal', 'Høy'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        {s.illustration && s.shadows !== 'Av' &&
          slider('Kontaktskygger', s.contact, 0, 100, 1, (contact) =>
            change({ contact }),
          )}
      </details>
    </div>
  );
}
