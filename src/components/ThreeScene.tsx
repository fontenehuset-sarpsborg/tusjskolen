import { createPortal } from 'react-dom';
import { applyMaterials } from '../engine/materials/apply';
import { illustration } from '../engine/materials/illustration';
import { rig } from '../engine/lighting/lighting';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as T from 'three';
import type { SceneSettings } from '../scene/types';
import { loadModel } from '../scene/model';
import { bindPan, boundedPan, revealStep } from '../scene/pan';
import { describe, pick } from '../scene/pick';
import { bedroomAnchors, cutaway, illustrationCamera, layout } from '../scene/view';
import type { Guide } from '../engine/markers/useMarkerGuide';
import { finishingLayer } from '../engine/highlights/layer';
import { captureMarkers } from '../engine/markers/capture';
import { MarkerMap } from '../engine/markers/MarkerMap';
import { Overlay } from '../engine/lineart/Overlay';
import { illustrationClip } from '../engine/lineart/frame';

export type BlenderMeshSelection = NonNullable<ReturnType<typeof pick>>;
interface Props {
  guide: Guide;
  showInk: boolean;
  zoomHost: HTMLDivElement | null;
  modelUrl: string;
  settings: SceneSettings;
  onSelect: (mesh: BlenderMeshSelection) => void;
  onObjects: (objects: BlenderMeshSelection[])=>void;
  onResult: (ok:boolean)=>void;
  onWhiteCount: (count:number|null)=>void;
  calibrate?: boolean;
}
export default function ThreeScene({
  guide,
  showInk,
  zoomHost,
  modelUrl,
  settings,
  onSelect,
  onObjects,
  onResult,
  onWhiteCount,
  calibrate = false,
}: Props) {
  const retryLine = useRef(false);
  const highlights = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const latest = useRef({ settings, onSelect, guide });
  const refresh = useRef<() => void>(() => {});
  const [status, setStatus] = useState('Åpner modellen …');
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  const pan = useRef({ x: 0, y: 0 });
  function adjust(factor: number) {
    const next = factor
      ? T.MathUtils.clamp(zoomRef.current * factor, 0.45, 4)
      : 1;
    const ratio = next / zoomRef.current;
    zoomRef.current = Math.abs(next - 1) < 1e-8 ? 1 : next;
    pan.current = boundedPan(pan.current.x * ratio, pan.current.y * ratio, zoomRef.current);
    setZoom(zoomRef.current);
    refresh.current();
  }
  useEffect(() => {
    latest.current = { settings, onSelect, guide };
  }, [settings, onSelect, guide]);
  useEffect(() => {
    if (guide.pending) refresh.current();
  }, [guide.pending, guide.active]);
  // Reframe only on a guide selection. Dragging or zooming manually must
  // still let the user look away from the active area.
  const {plan,recipe,step,view,layerMode,ink}=guide;
  const originalView = useRef<{zoom:number;pan:{x:number;y:number}} | null>(null);
  useLayoutEffect(()=>{
    if (guide.example && plan && recipe && !originalView.current) {
      originalView.current = {zoom:zoomRef.current, pan:pan.current};
      zoomRef.current = 3.25;
      pan.current = revealStep(plan,plan.zones,recipe.id,step,{x:0,y:0},zoomRef.current);
    } else if (!guide.example && originalView.current) {
      zoomRef.current=originalView.current.zoom;
      pan.current=originalView.current.pan;
      originalView.current=null;
    } else return;
    setZoom(zoomRef.current);
    refresh.current();
  },[guide.example,plan,recipe,step]);
  useLayoutEffect(()=>{
    if (!guide.active || !plan || !recipe || view==='3D' || view==='Alle tusjer') return;
    const zones=view==='Tusjlag' && layerMode==='overlap' && ink ? ink.joins : plan.zones;
    const next=revealStep(plan,zones,recipe.id,step,pan.current,zoomRef.current);
    if (next!==pan.current) {
      pan.current=next;
      refresh.current();
    }
  },[guide.active,plan,recipe,step,view,layerMode,guide.target]);
  // UI drags and calibration only change DOM layers.
  useEffect(() => {
    refresh.current();
  }, [
    settings.illustration,
    settings.stil,
    settings.shot,
    settings.challenge,
    settings.white,
    settings.whiteWidth,
    settings.line,
    settings.door,
    settings.mood,
    settings.lights,
    settings.light,
    settings.artistic,
    settings.shadows,
    settings.contact,
    settings.extraX,
    settings.extraZ,
    settings.meshOverrides,
    settings.colorOverrides,
    settings.materialOverrides,
  ]);
  useEffect(() => {
    const el = root.current!;
    let stopped = false,
      frame = 0;
    let cleanup = () => {};
    setStatus('Åpner modellen …');
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ antialias: true });
    } catch {
      setStatus('WebGL er ikke tilgjengelig.');
      onResult(false);
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    const canvas = renderer.domElement;
    canvas.className = 'blenderCanvas';
    canvas.setAttribute('aria-label','Kaninens soverom. Zoom inn og dra eller bruk piltastene for å flytte utsnittet. Velg objekt med objektlisten.');
    el.prepend(canvas);
    loadModel(modelUrl)
      .then((asset) => {
        if (stopped) {
          asset.dispose();
          return;
        }
        if(!asset.parts.length){
          asset.dispose();
          throw Error('Modellen har ingen flater.');
        }
        const { model, parts } = asset,
          stage = new T.Scene(),
          camera = illustrationCamera(model);
        const bedroom = bedroomAnchors(model).size >= 4;
        const v7Helpers = bedroom && model.getObjectByName('Duvet_Group');
        const hasFluffy = parts.some((p) => p.name === 'Dyne • Fluffy');
        stage.add(model, camera);
        stage.background = new T.Color('#ede9df');
        const lighting = rig(stage, renderer, parts, camera);
        const art = illustration(stage, renderer, parts, camera, bedroom);
        const white=finishingLayer(highlights.current!,()=>{
          if(renderer.getContext().isContextLost()) throw Error('WebGL');
          const sample=captureMarkers(renderer,stage,camera,parts,art.lightPass);
          sample.windowSky=bedroom;
          return sample;
        },onWhiteCount);
        function restored(){white.reset();render()}
        let listedMode: boolean | undefined;
        function render() {
          if (frame) return;
          frame = requestAnimationFrame(() => {
            frame = 0;
            const s = latest.current.settings;
            const scale = zoomRef.current * (s.illustration ? 1.08 : 1);
            const { x, y } = pan.current;
            layout(camera, el, scale, x, y);
            canvas.dataset.pannable = String(zoomRef.current > 1);
            canvas.tabIndex = zoomRef.current > 1 ? 0 : -1;
            canvas.style.clipPath = s.illustration ? illustrationClip(scale, x, y) : 'none';
            parts.forEach((p) => {
              p.mesh.visible =
                !s.illustration ||
                (!cutaway.test(p.name) &&
                  !(v7Helpers && p.name === 'Icosphere') &&
                  !(hasFluffy && p.name === 'Dyne • Klassisk'));
            });
            if (listedMode !== s.illustration) {
              listedMode = s.illustration;
              const items = new Map<string,BlenderMeshSelection>();
              for (const p of parts) {
                if (p.mesh.visible && p.category && !items.has(p.name))
                  items.set(p.name,describe(p));
              }
              onObjects([...items.values()].sort((a,b)=>a.name.localeCompare(b.name,'nb',{numeric:true})));
            }
            applyMaterials(parts, s, camera.right - camera.left, art);
            lighting.apply(s);
            art.apply(s);
            renderer.render(stage, camera);
            const request = latest.current.guide;
            const needsSample=request.pending || (retryLine.current && (request.active || request.frame !== undefined));
            retryLine.current=false;
            white.update(s,el.querySelector('.inkFrame img'),needsSample ? request.receive : undefined, !request.active);
          });
        }
        refresh.current = render;
        canvas.addEventListener('webglcontextrestored', restored);
        const observer = new ResizeObserver(() => {
          renderer.setSize(el.clientWidth || 1, el.clientHeight || 1, false);
          render();
        });
        observer.observe(el);
        const unbindPan = bindPan(canvas, zoomRef, pan, render, (e) => {
          const guide = latest.current.guide;
          if (guide.active) {
            const rect = canvas.getBoundingClientRect();
            guide.pick(.5 + ((e.clientX - rect.left) / rect.width - .5 - pan.current.x) / camera.zoom,
              .5 + ((e.clientY - rect.top) / rect.height - .5 - pan.current.y) / camera.zoom);
            return;
          }
          const hit = pick(e, canvas, camera, parts);
          if (hit) latest.current.onSelect(hit);
        });
        canvas.onwheel = (e) => {
          e.preventDefault();
          adjust(Math.exp(-e.deltaY * 0.0015));
        };
        cleanup = () => {
          unbindPan();
          white.reset();
          observer.disconnect();
          canvas.removeEventListener('webglcontextrestored', restored);
          art.dispose();
          lighting.dispose();
          asset.dispose();
        };
        setStatus('');
        onResult(true);
        el.dataset.camera = camera.name;
        render();
      })
      .catch((e) => {
        if (!stopped) { setStatus('Kunne ikke åpne GLB. ' + e.message); onResult(false); }
      });
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      refresh.current = () => {};
      cleanup();
      renderer.dispose();
      canvas.remove();
    };
  }, [modelUrl]);
  return (
    <div className="threeRoot" ref={root}>
      <canvas aria-hidden="true" className="whiteHighlights" ref={highlights}
        style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none',
          transform:'translate(var(--pan-x,0%),var(--pan-y,0%)) scale(var(--zoom,1))'}} />
      {status ? (
        <div className="threeStatus">{status}</div>
      ) : (
        <>
          {(guide.active || showInk) && <MarkerMap guide={guide} />}
          {settings.illustration && (
            <Overlay line={settings.line} calibrate={calibrate} onReady={()=>{retryLine.current=true;refresh.current()}} />
          )}
          {zoomHost && createPortal(<div className="zoom" role="group" aria-label="Zoom">
            <button title="Zoom ut" onClick={() => adjust(1 / 1.15)}>
              −
            </button>
            <button title="Tilpass" onClick={() => adjust(0)}>
              {Math.round(zoom * 100)}%
            </button>
            <button title="Zoom inn" onClick={() => adjust(1.15)}>
              +
            </button>
          </div>,zoomHost)}
        </>
      )}
    </div>
  );
}
