export const UV_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const NOISE = /* glsl */ `
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 6; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return v;
}
/* Concreto aparente: liso, con nubes suaves, escurrimientos verticales y poros aislados. p en metros. */
float concrete(vec2 p) {
  float cloud = fbm(p * 1.3 + 3.0);
  float mottle = fbm(p * 9.0 + cloud * 3.0);
  float drip = fbm(vec2(p.x * 7.0, p.y * 0.5));
  float stain = smoothstep(0.52, 0.72, fbm(p * 2.4 + 11.0));
  float pore = smoothstep(0.90, 0.97, noise(p * 42.0)) * smoothstep(0.4, 0.7, noise(p * 2.0));
  return 0.60 + 0.34 * (cloud - 0.5) + 0.24 * (mottle - 0.5) + 0.26 * (drip - 0.5) + 0.07 * (noise(p * 150.0) - 0.5)
    - 0.13 * stain - 0.22 * pore;
}
/* Juntas finas entre placas y cuadricula pareja de huecos de cimbra */
float seams(vec2 p) {
  vec2 cell = vec2(1.44, 0.80);
  vec2 e = abs(fract(p / cell + 0.5) - 0.5) * cell;
  float joint = min(e.x, e.y);
  float line = 1.0 - smoothstep(0.002, 0.007, joint);
  float worn = 0.10 * (1.0 - smoothstep(0.0, 0.05, joint)) * noise(p * 9.0);
  vec2 grid = vec2(0.48, 0.40);
  vec2 h = (fract(p / grid) - 0.5) * grid;
  float r = length(h);
  float hole = 1.0 - smoothstep(0.012, 0.016, r);
  float ring = smoothstep(0.024, 0.018, r) * (1.0 - hole);
  /* Borde inferior del hueco iluminado: da profundidad */
  float rim = ring * smoothstep(0.0, -0.016, h.y);
  return 1.0 - 0.5 * line - worn - 0.8 * hole - 0.12 * ring + 0.35 * rim;
}
float boxDistance(vec2 p, vec2 half_, float r) {
  vec2 q = abs(p) - half_ + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
const vec3 BG = vec3(0.035, 0.035, 0.043);
const vec3 NEON = vec3(0.224, 1.0, 0.078);
/* Flash casi neutro, apenas calido: el concreto se lee gris de verdad */
const vec3 FLASH = vec3(1.0, 0.985, 0.965);
/* Hunde las sombras y sube la saturacion */
vec3 grade(vec3 c) {
  c = max(c, 0.0);
  c = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 1.25);
  c = clamp(c, 0.0, 1.0);
  return max(mix(c, c * c * (3.0 - 2.0 * c), 0.75) * 1.12, BG * 0.7);
}
varying vec2 vUv;
`

const frag = (body: string) => `${NOISE}\nvoid main() {\n${body}\n}`

/** Muro del espejo: x de -2.5 a 2.5, y de 0 a 3.6. */
export const frontWall = (half: string) => frag(/* glsl */ `
  vec2 p = vec2(vUv.x * 5.0 - 2.5, vUv.y * 6.2 - 2.6);
  float c = concrete(p) * seams(p + vec2(0.1, 0.0));
  float d = max(boxDistance(p - vec2(0.0, 0.98), vec2(${half}, 0.93), 0.09), 0.0);
  float halo = 0.60 * exp(-d * 8.0) + 0.16 * exp(-d * 2.6);
  vec2 k = p - vec2(-0.8, 1.6);
  float key = (0.62 * exp(-dot(k, k) * 0.38) + 0.14) * (1.0 - 0.72 * smoothstep(1.85, 2.35, p.y));
  /* Segunda luz: el muro sigue vivo detras de los stickers */
  vec2 k2 = p - vec2(0.5, -1.0);
  key += 0.34 * exp(-dot(k2, k2) * 0.5);
  /* Relleno para las orillas en computadora */
  key += 0.16 * smoothstep(1.2, 1.9, abs(p.x)) * exp(-(p.y - 1.4) * (p.y - 1.4) * 0.6);
  float shadow = 1.0 - 0.5 * exp(-max(boxDistance(p - vec2(0.05, 0.93), vec2(${half}, 0.93), 0.09), 0.0) * 16.0);
  vec3 col = BG + c * (NEON * halo + FLASH * key * shadow);
  col = mix(BG, col, 1.0 - smoothstep(${half} + 1.1, 2.48, abs(p.x)));
  gl_FragColor = vec4(grade(col), 1.0);`)

/** Fondo del estudio: x de -2.8 a 2.8, y de 0 a 3.9. Destello directo y tubo de neón. */
export const BACK_WALL = frag(/* glsl */ `
  vec2 p = vec2(vUv.x * 5.6 - 2.8, vUv.y * 3.9);
  float c = concrete(p + 20.0) * seams(p + vec2(0.0, 0.2));
  vec2 q = p - vec2(clamp(p.x, -1.05, 1.05), 3.08);
  float d = length(q);
  float tube = 0.75 * exp(-d * 7.0) + 0.3 * exp(-d * 1.9);
  vec2 f = p - vec2(0.0, 2.05);
  float flash = 0.72 * exp(-dot(f, f) * 0.42);
  vec3 col = BG * 0.6 + c * (NEON * tube * 1.05 + FLASH * flash);
  col *= 0.35 + 0.65 * smoothstep(0.0, 0.5, p.y) * smoothstep(2.8, 2.2, abs(p.x));
  col = mix(BG, col, smoothstep(3.88, 3.3, p.y));
  gl_FragColor = vec4(grade(col), 1.0);`)

/** Piso del estudio: x de -2.8 a 2.8, z de 0 a -9 (uv.y = 1 al fondo). */
export const ROOM_FLOOR = frag(/* glsl */ `
  vec2 p = vec2(vUv.x * 5.6 - 2.8, vUv.y * 9.0);
  float c = concrete(p * 1.2 + 40.0);
  float wet = 0.5 + smoothstep(0.42, 0.62, fbm(p * 1.4));
  float back = exp(-(9.0 - p.y) * 0.75) * exp(-p.x * p.x * 0.35);
  float flash = 0.3 * exp(-dot(p - vec2(0.0, 6.0), p - vec2(0.0, 6.0)) * 0.16);
  vec3 col = BG * 0.6 + c * (NEON * 0.5 * back * wet + FLASH * flash * wet);
  gl_FragColor = vec4(grade(col), 1.0);`)

/** Muros laterales: uv.x = 1 al fondo. */
export const SIDE_WALL = frag(/* glsl */ `
  vec2 p = vec2(vUv.x * 9.0, vUv.y * 3.9);
  float c = concrete(p + 60.0) * seams(p);
  vec2 f = p - vec2(7.6, 2.3);
  vec2 n = p - vec2(9.6, 3.0);
  vec3 col = BG * 0.6 + c * (FLASH * 0.26 * exp(-dot(f, f) * 0.14) + NEON * 0.35 * exp(-length(n) * 0.9));
  gl_FragColor = vec4(grade(col), 1.0);`)

/** Muro horneado con grafiti encima: la pintura toma la luz del concreto y aparece trazo por trazo. */
export const PAINTED_FRAGMENT = /* glsl */ `
uniform sampler2D map;
uniform sampler2D uInk;
uniform sampler2D uWhen;
uniform float uPaint, uLight;
varying vec2 vUv;
void main() {
  vec3 wall = texture2D(map, vUv).rgb;
  vec4 ink = texture2D(uInk, vUv);
  float when = texture2D(uWhen, vUv).r;
  /* El frente del spray avanza con grano, no con un corte limpio */
  vec2 cell = floor(vUv * vec2(1900.0, 2350.0));
  float grit = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
  float shown = smoothstep(0.0, 0.05, uPaint * 1.12 - when - grit * 0.06);
  float light = 0.34 + dot(wall, vec3(0.36, 0.30, 0.34)) * 1.0;
  /* La textura del concreto asoma a traves de la pintura */
  float cover = ink.a * shown * 0.94;
  vec3 col = wall * (1.0 - cover) + ink.rgb * shown * 0.94 * light;
  gl_FragColor = vec4(col * uLight, 1.0);
}`

/** Cristal: espejo oscuro con un CRT detrás. uCollapse apaga la imagen en una línea. */
export const GLASS_FRAGMENT = /* glsl */ `
uniform sampler2D uText;
uniform sampler2D uDigits;
uniform sampler2D uPiece;
uniform vec2 uCollapse;
uniform float uAspect, uGarment, uDim, uTime, uSheen, uDigit, uPop, uPieceMix, uPieceAspect, uAlpha, uFx, uBlink;
varying vec2 vUv;


float inside(vec2 p) {
  vec2 s = step(vec2(0.0), p) * step(p, vec2(1.0));
  return s.x * s.y;
}
vec3 screen(vec2 uv) {
  vec3 text = texture2D(uText, uv).rgb;
  float split = 0.0028 * uFx;
  if (split > 0.0) {
    text.r = texture2D(uText, uv + vec2(split, 0.0)).r;
    text.b = texture2D(uText, uv - vec2(split, 0.0)).b;
  }
  /* La línea TAP TO ENTER late despacio */
  float tap = smoothstep(0.615, 0.605, uv.y) * smoothstep(0.525, 0.535, uv.y);
  text *= mix(1.0, uBlink, tap);

  /* Cuenta 3, 2, 1: cada numero entra grande y se asienta */
  vec2 z = (uv - vec2(0.5, 0.30)) / (vec2(0.3865 / uAspect, 0.4562) * (1.0 + 0.35 * uPop)) + 0.5;
  if (inside(z) > 0.5) {
    text += texture2D(uDigits, vec2((uDigit - 1.0 + z.x) / 3.0, z.y)).rgb * (1.0 - uPieceMix) * (1.0 - uPop) * 0.85;
  }
  /* Y revela una prenda del drop en el mismo lugar */
  float jump = (step(0.5, fract(uv.y * 9.0 + uTime * 3.0)) - 0.5) * 0.05 * (1.0 - uPieceMix) * uFx;
  vec2 g = vec2((uv.x - 0.5 + jump) * uAspect / (uGarment * uPieceAspect), (uv.y - 0.12 - uGarment * 0.5) / uGarment) + 0.5;
  /* En el espejo ancho el texto se apaga y la prenda llena el cristal */
  text *= 1.0 - uDim * uPieceMix;
  if (uPieceMix > 0.0 && inside(g) > 0.5) {
    vec4 piece = texture2D(uPiece, g);
    vec3 lit = pow(piece.rgb, vec3(0.4545)) * 0.98;
    text = mix(text, lit, piece.a * uPieceMix);
  }
  return text;
}
void main() {
  vec2 c = vUv - 0.5;
  vec2 q = c * (1.0 + 0.09 * dot(c, c));
  vec2 s = q / max(uCollapse, vec2(0.0001)) + 0.5;
  float closing = 1.0 - uCollapse.y;

  /* Espejo a oscuras: horizonte tenue y vetas de luz */
  float diag = vUv.x * uAspect + vUv.y * 0.42;
  vec3 col = mix(vec3(0.008, 0.009, 0.013), vec3(0.040, 0.041, 0.045), smoothstep(0.1, 1.0, vUv.y));
  col += 0.030 * smoothstep(0.02, 0.0, abs(diag - 0.62) - 0.05) + 0.018 * smoothstep(0.02, 0.0, abs(diag - 0.78) - 0.016);

  if (inside(s) > 0.5) {
    float line = 0.9 + 0.1 * sin(gl_FragCoord.y * 2.0944);
    vec3 lit = screen(s) + vec3(0.004, 0.018, 0.010);
    float roll = 0.03 * smoothstep(0.16, 0.0, abs(fract(vUv.y + uTime * 0.09) - 0.5));
    lit = lit * line + roll;
    /* Al cerrarse, toda la luz se concentra en la línea */
    lit += vec3(0.85, 1.0, 0.88) * pow(closing, 6.0) * 1.2;
    col += lit;
  }
  float glow = pow(closing, 4.0) * uCollapse.x;
  col += vec3(0.5, 0.9, 0.55) * glow * exp(-abs(c.y) * 26.0) * smoothstep(0.5 * uCollapse.x + 0.05, 0.0, abs(c.x)) * 0.7;

  vec2 e = min(vUv, 1.0 - vUv) * vec2(uAspect, 1.0);
  col *= 0.45 + 0.55 * smoothstep(0.0, 0.09, min(e.x, e.y));
  float band = (diag - uSheen) * 7.0;
  col += vec3(0.80, 0.88, 1.0) * 0.16 * exp(-band * band);
  gl_FragColor = vec4(col, uAlpha);
}`

/** Halo aditivo alrededor de la línea de neón del marco. */
export const HALO_FRAGMENT = /* glsl */ `
uniform vec2 uSize;
uniform vec2 uHalf;
uniform float uPower;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * uSize;
  vec2 q = abs(p) - uHalf + 0.05;
  float d = abs(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.05);
  float edge = smoothstep(0.0, 0.08, min(min(vUv.x, 1.0 - vUv.x) * uSize.x, min(vUv.y, 1.0 - vUv.y) * uSize.y));
  gl_FragColor = vec4(vec3(0.224, 1.0, 0.078) * (0.26 * exp(-d * 60.0) + 0.05 * exp(-d * 11.0)) * uPower * edge, 1.0);
}`
