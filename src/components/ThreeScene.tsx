import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { SceneSettings, SceneObjectId } from '../scene/types';
import { classifyBlenderObject } from '../scene/blenderMapping';

export type BlenderMeshSelection = {
  name: string;
  category: SceneObjectId | null;
  originalColor: string;
};

interface Props {
  modelUrl: string;
  settings: SceneSettings;
  onSelect: (mesh: BlenderMeshSelection) => void;
}

interface Viewer {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  camera: THREE.OrthographicCamera;
  model: THREE.Group;
  sunlight: THREE.DirectionalLight;
  ambient: THREE.HemisphereLight;
  highlight: THREE.BoxHelper | null;
  render: () => void;
}

export default function ThreeScene({modelUrl,settings,onSelect}: Props) {
  const mount = useRef<HTMLDivElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const selectRef = useRef(onSelect);
  const settingsRef = useRef(settings);
  const [status,setStatus] = useState('Laster Blender-scenen …');
  const [stats,setStats] = useState('');
  useEffect(() => {selectRef.current = onSelect;},[onSelect]);
  useEffect(() => {settingsRef.current = settings;},[settings]);

  useEffect(() => {
    const root=mount.current;
    if (!root) return;
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    let current: Viewer | null = null;
    let cleanupControls = () => {};
    let renderPending = false;
    let frame = 0;
    const renderOnce = () => {
      if (renderPending || !current || cancelled) return;
      renderPending = true;
      frame = requestAnimationFrame(() => {
        renderPending = false;
        if(current && !cancelled) current.renderer.render(current.scene,current.camera);
      });
    };

    const stage = new THREE.Scene();
    stage.background = new THREE.Color('#ede9df');
    const ambient = new THREE.HemisphereLight(0xdde9ff,0x907a72,2.0);
    stage.add(ambient);
    const sunlight = new THREE.DirectionalLight(0xffe7cb,3.0);
    sunlight.position.set(4,11,9);
    stage.add(sunlight);
    // Shadows are a next-step feature. This first renderer prioritizes responsiveness.
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
    } catch {
      setStatus('Nettleseren støtter ikke WebGL på denne enheten.');
      return;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.5));
    renderer.domElement.className='blenderCanvas';
    renderer.domElement.setAttribute('aria-label','Interaktiv 3D-modell fra Blender. Klikk på et objekt for å endre farge.');
    root.appendChild(renderer.domElement);

    new GLTFLoader().loadAsync(modelUrl).then(gltf => {
      if(cancelled) {
        gltf.scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();}});
        return;
      }
      const model = gltf.scene;
      model.updateMatrixWorld(true);
      let count=0;
      model.traverse(obj => {
        if (!(obj instanceof THREE.Mesh)) return;
        count++;
        // glTF materials are often shared; clone to enable per-mesh editing.
        const original = Array.isArray(obj.material) ? obj.material : [obj.material];
        obj.material = Array.isArray(obj.material) ? original.map(m=>m.clone()) : original[0].clone();
        const own = Array.isArray(obj.material) ? obj.material : [obj.material];
        obj.userData.baseColors=own.map(m=>m instanceof THREE.MeshStandardMaterial ? m.color.getHexString() : null);
        obj.userData.baseRoughness=own.map(m=>m instanceof THREE.MeshStandardMaterial ? m.roughness : null);
      });
      stage.add(model);
      const imported = gltf.cameras.find(c=>c instanceof THREE.OrthographicCamera) as THREE.OrthographicCamera | undefined;
      let camera: THREE.OrthographicCamera;
      if (imported) {
        camera = imported.clone();
        imported.updateWorldMatrix(true,false);
        imported.getWorldPosition(camera.position);
        imported.getWorldQuaternion(camera.quaternion);
        camera.near = .01;
        camera.far = 2000;
      } else {
        camera = new THREE.OrthographicCamera(-4,4,4,-4,.01,2000);
        const box=new THREE.Box3().setFromObject(model);
        const center=box.getCenter(new THREE.Vector3());
        camera.position.copy(center).add(new THREE.Vector3(8,8,8));
        camera.lookAt(center);
      }
      stage.add(camera);
      const bounds = {width:camera.right-camera.left,height:camera.top-camera.bottom};
      const resize = () => {
        const width=Math.max(1,root.clientWidth);
        const height=Math.max(1,root.clientHeight);
        const aspect=width/height;
        const target=bounds.width/bounds.height;
        const halfWidth=(aspect>target?bounds.height*aspect:bounds.width)/2;
        const halfHeight=(aspect>target?bounds.height:bounds.width/aspect)/2;
        camera.left=-halfWidth;camera.right=halfWidth;
        camera.top=halfHeight;camera.bottom=-halfHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(width,height,false);
        renderOnce();
      };
      current={scene:stage,renderer,camera,model,sunlight,ambient,highlight:null,render:renderOnce};
      viewer.current=current;

      const raycaster=new THREE.Raycaster();
      const pointer=new THREE.Vector2();
      const click = (e: PointerEvent) => {
        const rect=renderer.domElement.getBoundingClientRect();
        pointer.set(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
        raycaster.setFromCamera(pointer,camera);
        const hit=raycaster.intersectObject(model,true).find(h=>h.object instanceof THREE.Mesh);
        if(!hit)return;
        const mesh=hit.object as THREE.Mesh;
        const material = Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
        const originalColor=material instanceof THREE.MeshStandardMaterial ? '#'+material.color.getHexString() : '#999999';
        if(current?.highlight){stage.remove(current.highlight);current.highlight.geometry.dispose();current.highlight.material.dispose();}
        const highlight=new THREE.BoxHelper(mesh,0xe783b4);
        stage.add(highlight);
        if(current)current.highlight=highlight;
        selectRef.current({name:mesh.name||'Uten navn',category:classifyBlenderObject(mesh.name),originalColor});
        renderOnce();
      };
      const wheel=(e:WheelEvent)=>{
        e.preventDefault();
        camera.zoom=THREE.MathUtils.clamp(camera.zoom*(e.deltaY>0?.91:1.09),.45,4);
        camera.updateProjectionMatrix();
        renderOnce();
      };
      renderer.domElement.addEventListener('pointerdown',click);
      renderer.domElement.addEventListener('wheel',wheel,{passive:false});
      cleanupControls=()=>{
        renderer.domElement.removeEventListener('pointerdown',click);
        renderer.domElement.removeEventListener('wheel',wheel);
      };
      resizeObserver=new ResizeObserver(resize);
      resizeObserver.observe(root);
      resize();
      applySettings(current,settingsRef.current);
      setStats(count+' mesh · ortografisk Blender-kamera'+(imported?'':' (reservekamera)'));
      setStatus('');
    }).catch(error=>{if(!cancelled)setStatus('Kunne ikke åpne GLB: '+String(error?.message||error));});
    return () => {
      cancelled=true;
      cancelAnimationFrame(frame);
      cleanupControls();
      resizeObserver?.disconnect();
      if(current?.highlight){stage.remove(current.highlight);current.highlight.geometry.dispose();current.highlight.material.dispose();}
      if(current){
        current.model.traverse(o=>{if(o instanceof THREE.Mesh){
          o.geometry.dispose();
          const mats=Array.isArray(o.material)?o.material:[o.material];
          mats.forEach(m=>m.dispose());
        }});
        viewer.current=null;
      }
      renderer.dispose();
      if(root.contains(renderer.domElement))root.removeChild(renderer.domElement);
    };
  },[modelUrl]);

  useEffect(()=>{if(viewer.current)applySettings(viewer.current,settings);},[settings]);

  return <div className="threeRoot" ref={mount}>
    {status&&<div className="threeStatus" role="status">{status}</div>}
    {!status&&<div className="threeCaption">3D fra Blender · {stats} · Klikk objekt · Rull for zoom</div>}
  </div>;
}

function applySettings(v:Viewer, settings:SceneSettings) {
  const night=settings.mood==='Natt';
  const dusk=settings.mood==='Skumring';
  const moodColor=night?0x9dbcf4:dusk?0xffcaa3:settings.mood==='Morgen'?0xfff0be:0xffffff;
  const exposure=.85+(settings.light/100)*.75;
  v.renderer.toneMappingExposure=exposure;
  v.ambient.intensity=(night?.25:.65)+(settings.light/100)*1.45;
  v.sunlight.color.setHex(moodColor);
  v.sunlight.intensity=night?.5:1+(settings.light/100)*3;
  v.model.traverse(obj=>{
    if(!(obj instanceof THREE.Mesh))return;
    const override=settings.meshOverrides?.[obj.name]?.color ??
      (classifyBlenderObject(obj.name) ? settings.colorOverrides?.[classifyBlenderObject(obj.name)!] : undefined);
    const mats=Array.isArray(obj.material)?obj.material:[obj.material];
    mats.forEach((mat,index)=>{
      if(!(mat instanceof THREE.MeshStandardMaterial))return;
      const color = override ?? (obj.userData.baseColors as (string|null)[])[index];
      if(color) mat.color.set(color.startsWith('#')?color:'#'+color);
    });
  });
  v.render();
}
