import * as T from 'three';
import type { Part } from '../../scene/model';
import type { SceneSettings } from '../../scene/types';
import { nightSky } from '../lighting/nightSky.ts';
import { doorLight, doorGLSL } from '../lighting/door.ts';
import { strokeGLSL } from './strokes.ts';

// Shape diffuse light into overlapping passes. Work in display RGB to
// choose the ink colours, then return linear RGB to Three's output stage.
// That keeps the unzoomed marker capture and the interactive frame in sync.
const washes = /* glsl */ `
  varying vec2 vPage;
  uniform vec4 wash; // style, exposure, evening, lifted shadows
  const vec3 weight = vec3(.25,.65,.10);

  vec3 paintRoom(vec3 base, vec3 diffuseLight, vec3 specular, vec3 glow,
                 vec3 n, float ao, float metal, float surface, vec2 door, float facing) {
    vec3 paper = sRGBTransferOETF(vec4(clamp(base,0.,1.),1.)).rgb;
    float value = dot(paper, weight);
    vec3 key = (diffuseLight + .12 * specular + .009) / (base + .025);
    key /= max(.26,1.-metal);
    float lux = dot(key, weight);
    float light = max(0.,lux * wash.y * (1. - .48*(1.-ao)));
    float dark = wash.z;
    float litShade = smoothstep(.01,.26,dot(glow,weight));
    float warm = smoothstep(.035,.31,(key.r-key.b) * wash.y) * smoothstep(.105,.36,lux);
    warm = max(warm,litShade);

    // Reserve three transitions with soft boundaries for the second
    // pass of the nib. Preserve some curvature between the value steps.
    float form = .31*smoothstep(.12,.23,light) + .38*smoothstep(.31,.43,light)
      + .31*smoothstep(.65,.86,light);
    form = mix(form, smoothstep(.03,1.10,light),.26);
    float shade = 1.-form;
    vec3 violet = vec3(.38,.43,.64);
    vec3 shadow = paper * violet + vec3(.035,.034,.09);
    vec3 mid = paper * vec3(.93,.925,1.) + vec3(.012,.008,.014);
    vec3 ink = mix(shadow,mid,smoothstep(-.32,.72,form));
    ink = mix(ink, paper + (1.-paper)*.24, smoothstep(.54,1.,form));
    // On blue paper keep distinct values in the unlit parts of the
    // room. Illuminated areas regain their local colour.
    float blue = float(wash.x > 1.5);
    float tint = mix(.57 * dark, .96, blue);
    float tone = clamp(value * (.48+.52*form) + .11*form, 0.,1.);
    vec3 indigo = mix(vec3(.07,.070,.185), vec3(.214,.474,.752), smoothstep(.12,.61,tone));
    indigo = mix(indigo,vec3(.80,.939,.985),smoothstep(.49,1.,tone));
    ink = mix(ink,indigo,tint);
    float bright = smoothstep(.77,.98,value);
    ink = mix(ink,vec3(.77,.883,.96), blue * bright * (.26+.35*form));
    vec3 warmPaper = mix(paper,vec3(value),(.47+.39*blue)*dark);
    // Preserve a warm highlight on cool turquoise fabrics. Simple
    // channel multiplication would turn the lamp pool olive green.
    float cool = smoothstep(.025,.20,paper.g-paper.r);
    warmPaper = mix(warmPaper, vec3(value), .52*cool*dark);
    vec3 honey = warmPaper*vec3(1.09,.87,.65)+vec3(.115,.074,.049);
    ink = mix(ink, paper*vec3(.91,.53,.60)+vec3(.10,.036,.063), .42*dark*4.*warm*(1.-warm));
    honey = mix(honey,vec3(1.,.952,.707),.39*smoothstep(.5,1.5,light)+litShade*.48);
    ink = mix(ink,honey,warm * (.37+.63*dark));
    ink = mix(ink,vec3(1.,.944,.696),litShade*.53);
    ink *= .83+.17*ao;
    ink *= 1. + .32*(wash.w-.5)*shade;
    ink *= .82 + .18 * wash.y;

    // The doorway has its own warm key, with a narrow amber edge, a
    // little bounce outside the beam and a second pass on turned forms.
    float turn = smoothstep(.13,.38,facing)*.58 + .42*smoothstep(.55,.76,facing);
    float beam = door.x * (.57 + .43*turn);
    vec3 peach = mix(paper,vec3(value),.16 + .47*blue + .37*cool);
    vec3 apricot = mix(peach*vec3(.95,.64,.62)+vec3(.069,.037,.021),
        peach*vec3(1.03,.88,.65)+vec3(.159,.083,.053), turn);
    apricot = mix(apricot,vec3(1.,.911,.61),(.13+.14*turn)*value);
    apricot *= (.82 + .18*wash.y) * (.8+.2*ao);
    ink = mix(ink,apricot,max(door.y*.23,beam)* (1.-.48*litShade));
    // A few slender light-facing edges, like reserved paper or gel pen.
    float rim = smoothstep(.76,.89,1.-n.z) * smoothstep(.27,.54,light+beam);
    float gleam = smoothstep(.2,.72,dot(specular,weight));
    vec2 arc = n.xy - vec2(mix(-.42,.48, max(warm,beam)),.51);
    float flash = length(vec2(arc.y+arc.x * (1.-2.*smoothstep(.29,.71,max(warm,beam))), arc.x*.48));
    float bend = length(fwidth(n.xy)) / max(.001, length(fwidth(vPage)));
    float nib = (1.-smoothstep(.036,.10,flash)) * smoothstep(7.,20.,bend)
      * smoothstep(.23,.57, light+beam) * smoothstep(.16,.4,n.z);
    ink = mix(ink, vec3(1.,.982,.87), max(.38*max(rim,gleam), (.42+.24*dark)*nib*(surface == 2. ? .2 : 1.)));
    return markerStrokes(ink,vPage,n,surface,shade*(1.-beam));
  }
`;

export function illustration(scene:T.Scene, renderer:T.WebGLRenderer, parts:Part[], camera:T.OrthographicCamera, bedroom:boolean) {
  const door = doorLight(scene, renderer, parts, camera);
  const sky = nightSky(scene,camera);
  camera.updateMatrixWorld(true);
  const page = new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const uniforms = {
    ...door.uniforms,
    pageProjection:{value:page},
    wash:{value:new T.Vector4()},
  };
  return {
    apply(s:SceneSettings) {
      const style = !s.illustration || s.stil === '3D' ? 0 : s.stil === 'Blåtime' ? 2 : 1;
      renderer.toneMapping = style ? T.NoToneMapping : T.ACESFilmicToneMapping;
      const ambient = s.lights.ambient;
      const window = s.lights.window;
      const day = (ambient.enabled ? ambient.power*.006 : 0) + (window.enabled ? window.power*.003 : 0);
      const dark = 1 - T.MathUtils.smoothstep(day,.14,.9);
      uniforms.wash.value.set(style,renderer.toneMappingExposure,dark,s.artistic/100);
      door.apply(s);
      sky.apply(bedroom && style > 0 && dark > .82);
    },
    install(program:T.WebGLProgramParametersWithUniforms) {
      Object.assign(program.uniforms,uniforms);
      program.vertexShader = /* glsl */ `
        uniform mat4 pageProjection, hallProjection;
        varying vec4 vHall;
        varying vec2 vPage;
      ` + program.vertexShader.replace('#include <project_vertex>', /* glsl */ `
        #include <project_vertex>
        vec4 pointOnPage = modelMatrix * vec4(transformed,1.);
        vHall = hallProjection * pointOnPage;
        vPage = .5 + .5 * (pageProjection * pointOnPage).xy;
      `);
      program.fragmentShader = strokeGLSL + doorGLSL + washes + program.fragmentShader.replace(
        '#include <opaque_fragment>', /* glsl */ `
          vec3 hallNormal = inverseTransformDirection(normal,viewMatrix);
          float facing = max(dot(hallNormal,normalize(vec3(1.,.235,.57))),0.);
          vec2 beam = hallLight(facing);
          if (wash.x > .5) {
            float contact = 1.;
            #ifdef USE_AOMAP
              contact = ambientOcclusion;
            #endif
            vec3 result = paintRoom(diffuseColor.rgb,totalDiffuse,totalSpecular,totalEmissiveRadiance,
              normal,contact,metalnessFactor,surfacePattern.x,beam,facing);
            outgoingLight = sRGBTransferEOTF(vec4(result,1.)).rgb;
          } else {
            outgoingLight += diffuseColor.rgb * vec3(1.64,.80,.33)
              * (beam.x * (.28+.72*facing) + .10*beam.y);
          }
          #include <opaque_fragment>
        `);
    },
    dispose() { door.dispose(); sky.dispose(); },
  };
}
export type Illustration = ReturnType<typeof illustration>;
