import { applyMaterials } from '../engine/materials/apply';
import { rig } from '../engine/lighting/lighting';
import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import type { SceneSettings } from '../scene/types';
import { loadModel } from '../scene/model';
import { pick } from '../scene/pick';
import { bedroomAnchors, cutaway, illustrationCamera, layout } from '../scene/view';
import { Overlay } from '../engine/lineart/Overlay';

export type BlenderMeshSelection = NonNullable<ReturnType<typeof pick>>;
interface Props {
  modelUrl: string;
  settings: SceneSettings;
  onSelect: (mesh: BlenderMeshSelection) => void;
  onResult: (ok:boolean)=>void;
  calibrate?: boolean;
}
export default function ThreeScene({
  modelUrl,
  settings,
  onSelect,
  onResult,
  calibrate = false,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const latest = useRef({ settings, onSelect });
  const refresh = useRef<() => void>(() => {});
  const [status, setStatus] = useState('Åpner modellen …');
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  function adjust(factor: number) {
    zoomRef.current = factor
      ? T.MathUtils.clamp(zoomRef.current * factor, 0.45, 4)
      : 1;
    setZoom(zoomRef.current);
    refresh.current();
  }
  useEffect(() => {
    latest.current = { settings, onSelect };
  }, [settings, onSelect]);
  // UI drags and calibration only change DOM layers.
  useEffect(() => {
    refresh.current();
  }, [
    settings.illustration,
    settings.lights,
    settings.light,
    settings.artistic,
    settings.shadows,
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
        const v7Helpers = bedroomAnchors(model).size >= 4 && model.getObjectByName('Duvet_Group');
        const hasFluffy = parts.some((p) => p.name === 'Dyne • Fluffy');
        stage.add(model, camera);
        stage.background = new T.Color('#ede9df');
        const lighting = rig(stage, renderer, parts, camera);
        function render() {
          if (frame) return;
          frame = requestAnimationFrame(() => {
            frame = 0;
            const s = latest.current.settings;
            const scale = zoomRef.current * (s.illustration ? 1.08 : 1);
            layout(camera, el, scale);
            // Distances from the center to the four ink borders in the V6 original.
            const margin = (v: number) => Math.max(0, 50 - v * scale) + '%';
            canvas.style.clipPath = s.illustration
              ? 'inset(' +
                [margin(44.9), margin(42.5), margin(45.4), margin(43.3)].join(
                  ' ',
                ) +
                ')'
              : 'none';
            parts.forEach((p) => {
              p.mesh.visible =
                !s.illustration ||
                (!cutaway.test(p.name) &&
                  !(v7Helpers && p.name === 'Icosphere') &&
                  !(hasFluffy && p.name === 'Dyne • Klassisk'));
            });
            applyMaterials(parts, s);
            lighting.apply(s);
            renderer.render(stage, camera);
          });
        }
        refresh.current = render;
        const observer = new ResizeObserver(() => {
          renderer.setSize(el.clientWidth || 1, el.clientHeight || 1, false);
          render();
        });
        observer.observe(el);
        canvas.onclick = (e) => {
          const hit = pick(e, canvas, camera, parts);
          if (hit) latest.current.onSelect(hit);
        };
        canvas.onwheel = (e) => {
          e.preventDefault();
          adjust(Math.exp(-e.deltaY * 0.0015));
        };
        cleanup = () => {
          observer.disconnect();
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
      {status ? (
        <div className="threeStatus">{status}</div>
      ) : (
        <>
          {settings.illustration && (
            <Overlay line={settings.line} calibrate={calibrate} />
          )}
          <div className="zoom">
            <button title="Zoom ut" onClick={() => adjust(1 / 1.15)}>
              −
            </button>
            <button title="Tilpass" onClick={() => adjust(0)}>
              {Math.round(zoom * 100)}%
            </button>
            <button title="Zoom inn" onClick={() => adjust(1.15)}>
              +
            </button>
          </div>
        </>
      )}
    </div>
  );
}
