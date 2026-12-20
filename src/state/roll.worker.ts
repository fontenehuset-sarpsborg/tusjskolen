import type { SceneSettings } from '../scene/types';
import type { RollPlan } from './dice';
import type { Surface } from './palettes';
import { rollScene } from './edit';

export type Request = {id:number; scene:SceneSettings; meshes:Surface[]; plan:RollPlan};
export type Reply = {id:number; winner:SceneSettings|null};

self.onmessage=({data:{id,scene,meshes,plan}}:MessageEvent<Request>)=>{
  const winner=rollScene(scene,meshes,plan);
  self.postMessage({id,winner:winner===scene ? null : winner} satisfies Reply);
};
