// Stroke widths are measured on the unzoomed drawing. The seeds belong
// to individual passes of the nib, never to pixels or animation frames.
export const strokeGLSL = /* glsl */ `
  vec3 nibSeed(vec2 id) {
    vec3 q = fract(id.xyx * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.xxy + q.yzz) * q.zyx);
  }

  vec3 markerStrokes(vec3 ink, vec2 page, vec3 n, float surface, float shade) {
    bool wood = surface == 3.0;
    bool fur = surface == 2.0;
    // Follow the board diagonals, sweep across cloth, stand the nib
    // upright for the walls. Keep each pass gently curved and tapered.
    vec2 along = wood ? vec2(.91, n.x > .45 ? .415 : -.415)
      : surface == 0.0 ? vec2(.27, .963) : vec2(.773, .635);
    vec2 p = vec2(dot(page, along), dot(page, vec2(-along.y, along.x)));
    p *= vec2(wood ? 6.8 : 13.0, wood ? 70.0 : 50.0);
    p.y += .75 * sin(p.x * 1.2 + p.y * .15) + .125 * sin(p.y * 1.77 + p.x * 2.5);
    float width = fwidth(p.y);
    float row = floor(p.y + .5);
    float offset = p.y - row;
    float run = p.x + row * .69;
    vec3 a = nibSeed(vec2(floor(run), row));
    vec3 b = nibSeed(vec2(floor(run) + 1.0, row));
    vec3 pass = mix(a, b, smoothstep(.0, 1.0, fract(run)));
    float edge = abs(offset + .25 * (pass.y - .5));
    float wet = smoothstep(.32, .79, pass.z);
    float overlap = 1.0 - smoothstep(.02, .13 + pass.y * .21 + width * .48, edge);
    float stain = overlap * (.082 * wet - .010) - .005;
    // Broken touches inside a long stroke where the pen is lifted.
    float lift = length(vec2((fract(run) - .5) * 2.5, (offset + .07) * 1.8));
    stain += (.027 - pass.x * .058) * (1.0 - smoothstep(.18, .75, lift));
    if (surface == 0.0) stain *= .64;
    if (wood) {
      // Interrupted thin lines along the length of the board.
      stain += .100 * smoothstep(.4, .86, pass.x)
        * (1.0 - smoothstep(.02, .073 + width * .52, edge));
    }
    stain *= (1.0 - smoothstep(.15, .47, width)) * (.65 + .65 * shade);
    if (surface == 1.0 || surface == 4.0) {
      // Sparse flicks of a brush tip around the turning edge of a fold.
      // The turn of the normal determines their length and direction.
      vec2 cell = page * 43.0;
      vec3 seed = nibSeed(floor(cell));
      vec2 q = fract(cell) - .5 + .43 * (seed.xy - .5);
      float turn = length(n.xy);
      float liftOff = dot(q, n.xy) / max(.1, turn);
      float aa = fwidth(cell.y);
      float flick = 1.0 - smoothstep(.035, .078 + aa * .57, length(vec2(liftOff, length(q) * .29)));
      float bend = length(fwidth(n.xy)) / max(aa, .0001);
      float touches = flick * smoothstep(.015, .12, bend)
        * smoothstep(.37, .85, seed.z) * smoothstep(.47, .75, turn);
      stain += .136 * touches * (.12 + .88 * shade) * (1.0 - smoothstep(.07, .20, aa));
    }
    if (fur) {
      // Small dabs only on the turned-away side, leaving the face clear.
      vec2 cell = page * 77.0;
      vec3 dab = nibSeed(floor(cell));
      vec2 tip = fract(cell) - .5 + .60 * (dab.xy - .5);
      tip.x += .35 * n.x * tip.y;
      tip.y *= 1.27;
      float aa = fwidth(cell.y);
      float mark = 1.0 - smoothstep(.06, .22 + .46 * aa, length(tip));
      stain *= .38;
      float side = 1.0 - smoothstep(.39, .88, abs(n.z));
      float accent = smoothstep(.45, .65, dab.z) - .48 * (1.0 - smoothstep(.04, .21, dab.z));
      stain += .18 * mark * accent * side * (.34 + .66 * shade)
        * (1.0 - smoothstep(.16, .38, aa));
    }
    // A cool second layer keeps the stroke visible in deep shadow.
    return clamp(ink - stain * (ink * vec3(1.02, .91, .71) + .135 * shade), 0.0, 1.0);
  }
`;
