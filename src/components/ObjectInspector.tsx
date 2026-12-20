import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Check, Dice5, GripVertical, Lock, Unlock, X } from 'lucide-react';
import { materialLibrary } from '../engine/materials/library';
import type { ObjectSettings, SceneSettings } from '../scene/types';
import { describe } from '../state/harmony';
import { sampleColors } from '../state/dice';
import { colorOptions, editGroup, editMesh, visibleColor } from '../state/edit';
import { fixedDetailColor } from '../state/roomStyle';
import { GuideButton } from './MarkerGuide';
import type { BlenderMeshSelection } from './ThreeScene';
import { panelBounds, useInspector } from './useInspector';
import './objectInspector.css';

// Contrast for the text printed directly on the colour chip, independent of
// the perceptual 0–100 lightness shown to the student.
function chipText(hex:string) {
  const [r,g,b]=[1,3,5].map(i=>{
    const c=parseInt(hex.slice(i,i+2),16)/255;
    return c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4;
  });
  return .2126*r+.7152*g+.0722*b>.179 ? '#000' : '#fff';
}

const tabs = {
  Farge: { field: 'color', roll: 'Ny farge', label: 'Farge' },
  Materiale: { field: 'material', roll: 'Nytt materiale', label: 'Materiale' },
  Teknikk: { field: 'difficulty', roll: 'Nytt nivå', label: 'Nivå' },
} as const;
export type Tab = keyof typeof tabs;

interface Props {
  open: boolean;
  scene: SceneSettings;
  target: BlenderMeshSelection | null;
  group: boolean;
  setGroup: (v: boolean) => void;
  tab: Tab;
  setTab: (v: Tab) => void;
  close: () => void;
  onChange: (change: (s: SceneSettings) => SceneSettings) => void;
  onRoll: () => void;
  notice?: string;
  openGuide: () => void;
  modelActive: boolean;
}

function useMovablePanel(open: boolean) {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const ref = useInspector(open, setPosition);
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  function end() { drag.current = null; }
  useEffect(() => {
    const reset = () => { end(); setPosition({ x: 0, y: 0 }); };
    window.addEventListener('resize', reset);
    return () => window.removeEventListener('resize', reset);
  }, []);
  function start(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest('button')) return;
    drag.current = { id: e.pointerId, x: e.clientX - position.x, y: e.clientY - position.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const anchor = drag.current;
    if (!anchor || anchor.id !== e.pointerId || !ref.current) return;
    const clamp = panelBounds(ref.current);
    setPosition(clamp({ x: e.clientX - anchor.x, y: e.clientY - anchor.y }));
  }
  return {
    ref,
    style: { transform: 'translate(' + position.x + 'px,' + position.y + 'px)' },
    handle: { onPointerDown: start, onPointerMove: move, onLostPointerCapture: end, onPointerCancel: end, onPointerUp: end },
  };
}

export function ObjectInspector({
  open, scene, target, group, setGroup, tab, setTab, close,
  onChange, onRoll, notice, openGuide, modelActive,
}: Props) {
  const panel = useMovablePanel(open);
  const content = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (content.current) content.current.scrollTop = 0;
  }, [open, target?.name, scene.selected, group, tab]);
  if (!open) return null;

  const selected = scene.objects.find(o => o.id === scene.selected)!;
  const mesh = group ? null : target;
  const edit = mesh ? scene.meshOverrides?.[mesh.name] : undefined;
  const color = mesh ? visibleColor(scene, mesh) : selected.color;
  const difficulty = edit?.difficulty ?? selected.difficulty;
  const finish = mesh
    ? edit?.material === undefined ? (mesh.category && scene.materialOverrides?.[mesh.category]) : edit.material
    : modelActive ? scene.materialOverrides?.[selected.id] : selected.material;
  const { field, roll, label } = tabs[tab];
  const locks = selected.locked;
  const locked = mesh ? Boolean(edit?.locked) : locks.all;
  const inherited = Boolean(mesh?.category && (locks.all || locks[field]));
  const blocked = locked || inherited || (!mesh && locks[field]);
  const fixedColor = field === 'color' && !!mesh && fixedDetailColor(mesh.name);
  const rollStatus = blocked ? 'Låst ved kast' : fixedColor ? 'Fast ved kast · velg manuelt'
    : notice || (mesh ? 'Kun dette objektet' : 'Hele kategorien');
  const name = mesh ? mesh.name : selected.name;
  const lockTitle = mesh ? 'Lås/fjern lås for dette Blender-objektet' : locked ? 'Lås opp objekt' : 'Lås objekt';

  function change(patch: Pick<Partial<ObjectSettings>, 'color' | 'material' | 'difficulty'>) {
    onChange(s => mesh ? editMesh(s, mesh.name, patch) : editGroup(s, selected.id, patch));
  }
  function toggle(which: keyof ObjectSettings['locked']) {
    onChange(s => editGroup(s, selected.id, { locked: { ...locks, [which]: !locks[which] } }));
  }
  function toggleLock() {
    if (mesh) onChange(s => editMesh(s, mesh.name, { locked: !locked }));
    else toggle('all');
  }
  const palette = [...new Set(sampleColors(scene).map(hex => hex.toLowerCase()))];
  const current = describe(color);
  function swatches(colors: string[]) {
    return <div className="swatches">{colors.map(c => {
      const {name,lightness} = describe(c);
      const chosen = color.toLowerCase() === c;
      const label = name + ' · lyshet ' + lightness + '/100 · ' + c.toUpperCase();
      return <button key={c} title={label} aria-label={'Velg ' + label} aria-pressed={chosen}
        className={chosen ? 'chosen' : ''} style={{background:c,color:chipText(c)}}
        onClick={() => change({color:c})}>
        <span>{name}</span>
        <b>{chosen && <Check aria-hidden="true" size={11} strokeWidth={3}/>}{lightness}</b>
      </button>;
    })}</div>;
  }

  return <div className="inspector objectInspector" ref={panel.ref} style={panel.style}
    tabIndex={-1} role="dialog" aria-labelledby="objectName">
    <div className="inspectorHead" {...panel.handle}>
      <div className="objectHeading" title="Dra for å flytte vinduet">
        <GripVertical size={17} aria-hidden="true" />
        <div>
          <small className="meshCategory">{mesh ? mesh.category ? 'Objekt · ' + selected.name : 'Objekt' : 'Hele kategorien'}</small>
          <h3 id="objectName" title={name}>{name}</h3>
        </div>
      </div>
      <div className="headBtns">
        <button title={lockTitle} aria-pressed={locked} onClick={toggleLock}
          aria-label={'Lås ' + name + ' ved terningkast'}>
          {locked ? <Lock size={15}/> : <Unlock size={15}/>}
          <span>{locked ? 'Låst' : 'Lås'}</span>
        </button>
        <button title="Lukk" aria-label="Lukk" onClick={close}><X size={18}/></button>
      </div>
    </div>
    <div ref={content} className="objectContent">
      {target?.category && <div className="scope" role="group" aria-label="Endre">
        <button aria-pressed={!group} onClick={() => setGroup(false)}>Kun dette objektet</button>
        <button aria-pressed={group} onClick={() => setGroup(true)}>Alle · {selected.name}</button>
      </div>}
      <div className="inspectorTabs" role="group" aria-label="Egenskap">
        {(Object.keys(tabs) as Tab[]).map(t => <button key={t} className={tab === t ? 'active' : ''}
          aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      <div className={mesh && tab === 'Farge' ? 'inspectorBody meshColors' : 'inspectorBody'}>
        <div className="propLabel">
          {tab === 'Farge' ? <div className="colorRow">
            <input aria-label="Velg farge" type="color" value={color} onChange={e => change({ color: e.target.value })}/>
            <div className="colourReadout" aria-live="polite" style={{'--chip-text':chipText(color)} as CSSProperties}>
              <strong>{current.name}</strong>
              <span>Lyshet {current.lightness}<span>/100</span></span>
              <code>{color.toUpperCase()}</code>
            </div>
          </div> : <b>{tab === 'Materiale' ? 'Materialtype' : 'Vanskelighetsgrad'}</b>}
          {!mesh && <button onClick={() => toggle(field)} aria-pressed={locks[field]}
            title={'Lås ' + label.toLowerCase()} aria-label={'Lås ' + label.toLowerCase() + ' ved terningkast'}>
            {locks[field] ? <Lock size={14}/> : <Unlock size={14}/>}
            {locks[field] ? label + ' låst' : 'Lås ' + label.toLowerCase()}
          </button>}
        </div>
        {tab === 'Farge' && <>
          {palette.length > 0 && <div className="objectPalette"><span>Fra siste kast</span>{swatches(palette)}</div>}
          {swatches(colorOptions.filter(c => !palette.includes(c)))}
        </>}
        {tab === 'Materiale' && <>
          <select aria-label="Materialtype" value={finish || ''} onChange={e => {
            const material = e.target.value;
            if (mesh && !material) onChange(s => editMesh(s, mesh.name, { material: null }));
            else change({ material });
          }}>
            {modelActive && <option value="" disabled={!mesh}>GLB · {mesh?.originalMaterial || 'Original'}</option>}
            {Object.entries(materialLibrary).map(([family, materials]) =>
              <optgroup label={family} key={family}>{materials.map(m => <option key={m}>{m}</option>)}</optgroup>)}
          </select>
          <p className="helper">Materialet styrer glans og lysrespons. Grunnfargen beholdes.</p>
        </>}
        {tab === 'Teknikk' && <>
          <div className="difficulty">
            {(['Enkel', 'Klassisk', 'Avansert'] as const).map(d =>
              <button key={d} className={difficulty === d ? 'active' : ''} aria-pressed={difficulty === d}
                onClick={() => change({ difficulty: d })}>{d}</button>)}
          </div>
          <p className="helper">{modelActive
            ? 'Opptil ' + ({ Enkel: 2, Klassisk: 3, Avansert: 4 })[difficulty] + ' tusjer per flate i tusjguiden.'
            : 'Åpne en GLB-fil for å se tusjforslag.'}</p>
          {modelActive && <GuideButton open={openGuide} />}
        </>}
      </div>
    </div>
    <div className="inspectorFoot">
      <button disabled={blocked || fixedColor} aria-describedby="objectRollStatus" onClick={onRoll}>
        <Dice5 size={17}/>{roll}
      </button>
      <div id="objectRollStatus" role="status">
        {inherited ? <button className="inheritedLock" onClick={() => setGroup(true)}>
          <Lock size={13}/> Låst i {selected.name}
        </button> : <span>{rollStatus}</span>}
      </div>
    </div>
  </div>;
}
