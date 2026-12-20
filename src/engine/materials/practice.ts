import * as T from 'three';
import type { SceneSettings } from '../../scene/types';
import { challengeStops, usesWhite } from '../markers/challenge.ts';

// Quantise *lit* surfaces, not their unlit paint. The guide samples these
// same discrete values without the outline. Nib highlights remain paper
// in a limited study, never a hidden third pen.
export const practiceGLSL = /* glsl */ `
  uniform vec3 study[6];
  uniform vec2 tools; // ink count and opaque white enabled
  vec3 printStudy(vec3 pigment, float form, float warmth, float dark, float baseValue, float hard) {
    float y = dot(pigment, vec3(.25,.65,.10));
    // Lift the middle of the range under a single lamp. Keep the broad
    // strip from the doorway on ink, saving paper for the very brightest tip.
    float v = .81*y + .19*form + dark*(.07-.045*smoothstep(.45,.84,y));
    // A broad cast shadow otherwise pushes pale fur, a darker bow and
    // bedding into the same coat. Leave a lighter step on light paper.
    float shade = 1. - smoothstep(.18,.69,form);
    v += shade * (.062*hard + .118*smoothstep(.69,.935,baseValue));
    if (v > .923 || y > .96) return study[0];
    if (tools.x<1.5) {
      if (v > .615-.119*dark) return study[1];
      if (v > .407-.070*dark) return study[2];
      return study[3];
    }
    // Warm pools of light use the pale pen. A second stroke where the
    // fabric curves, both pens on the threshold, deep pen in the shade.
    float hue = pigment.r - pigment.b;
    float warmPass = .36*warmth + .64*smoothstep(-.18,.24,hue);
    if (v > .685-.159*dark || (warmPass>.50 && v>.435-.055*dark)) {
      return v>.695-.084*dark ? study[1] : study[2];
    }
    if (v > .468-.054*dark || (warmPass<.28 && v>.407-.039*dark)) return study[3];
    return v>.318-.032*dark || warmPass>.58 ? study[4] : study[5];
  }
`;

export function practiceTools() {
  const study = Array.from({length:6},()=>new T.Vector3());
  const tools = new T.Vector2();
  return {
    uniforms: { study:{value:study}, tools:{value:tools} },
    update(s: SceneSettings) {
      const stops = s.illustration && s.challenge?.length ? challengeStops(s) : [];
      tools.set(stops.length ? s.challenge!.length : 0,usesWhite(s) ? 1 : 0);
      stops.forEach(({hex},i)=>{
        const rgb = Number.parseInt(hex.slice(1),16);
        study[i].set(rgb>>16, rgb>>8 & 255, rgb & 255).multiplyScalar(1/255);
      });
      return stops;
    },
  };
}
