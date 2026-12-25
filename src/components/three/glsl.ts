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
/* Concreto colado: manchas, poros y escurrimientos. p en metros. */
float concrete(vec2 p) {
  float large = fbm(p * 1.1 + 3.0);
  float mid = fbm(p * 5.0 + large * 2.0);
  float drip = fbm(vec2(p.x * 5.0, p.y * 0.45));
  float pore = smoothstep(0.80, 0.92, noise(p * 34.0)) * smoothstep(0.35, 0.7, noise(p * 3.0));
  return 0.5 + 0.55 * (large - 0.5) + 0.35 * (mid - 0.5) + 0.3 * (drip - 0.5) + 0.12 * (noise(p * 120.0) - 0.5) - 0.2 * pore;
}
/* Juntas de cimbra y huecos de los tirantes. */
float seams(vec2 p, vec2 cell) {
  vec2 q = abs(fract(p / cell) - 0.5) * cell;
  vec2 e = cell * 0.5 - q;
  float line = 1.0 - smoothstep(0.003, 0.011, min(e.x, e.y));
  float hole = 1.0 - smoothstep(0.017, 0.024, length(e - vec2(0.17)));
  return 1.0 - 0.55 * line - 0.6 * hole;
}
float boxDistance(vec2 p, vec2 half_, float r) {
  vec2 q = abs(p) - half_ + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
const vec3 BG = vec3(0.035, 0.035, 0.043);
const vec3 NEON = vec3(0.224, 1.0, 0.078);
const vec3 COLD = vec3(0.86, 0.90, 1.0);
varying vec2 vUv;
`

const frag = (body: string) => `${NOISE}\nvoid main() {\n${body}\n}`

/** Muro del espejo: x de -2.5 a 2.5, y de 0 a 3.6. */
export const FRONT_WALL = frag(/* glsl */ `
  vec2 p = vec2(vUv.x * 5.0 - 2.5, vUv.y * 3.6);
  float c = concrete(p) * seams(p + vec2(0.62, 0.35), vec2(1.24, 1.2));
  float d = max(boxDistance(p - vec2(0.0, 0.98), vec2(0.58, 0.93), 0.09), 0.0);
  float halo = 0.34 * exp(-d * 8.0) + 0.15 * exp(-d * 2.4);
  float key = 0.46 * exp(-dot(p - vec2(-0.55, 2.35), p - vec2(-0.55, 2.35)) * 0.55);
  float shadow = 1.0 - 0.5 * exp(-max(boxDistance(p - vec2(0.05, 0.93), vec2(0.58, 0.93), 0.09), 0.0) * 16.0);
  vec3 col = BG + c * (NEON * halo + COLD * key * shadow + 0.025);
  col = mix(BG, col, 1.0 - smoothstep(1.3, 2.45, abs(p.x)));
  gl_FragColor = vec4(col, 1.0);`)

/** Piso frente al espejo: x de -2.5 a 2.5, z de 0 a 4 (uv.y = 1 junto al muro). */
export const FRONT_FLOOR = frag(/* glsl */ `
  vec2 p = vec2(vUv.x * 5.0 - 2.5, (1.0 - vUv.y) * 4.0);
  float c = concrete(p * 1.3 + 9.0);
  float spill = exp(-p.y * 1.7) * exp(-p.x * p.x * 1.6);
  float wet = 0.6 + 0.8 * smoothstep(0.45, 0.62, fbm(p * 1.6 + 5.0));
  vec3 col = BG + c * wet * (NEON * 0.4 * spill + COLD * 0.09 * exp(-dot(p, p) * 0.3));
  col = mix(BG, col, 1.0 - smoothstep(1.3, 2.4, abs(p.x)));
  gl_FragColor = vec4(col, 1.0);`)

/** Fondo del estudio: x de -2.8 a 2.8, y de 0 a 3.9. Destello directo y tubo de neón. */
export const BACK_WALL = frag(/* glsl */ `
  vec2 p = vec2(vUv.x * 5.6 - 2.8, vUv.y * 3.9);
  float c = concrete(p + 20.0) * seams(p + vec2(0.7, 0.1), vec2(1.4, 1.3));
  vec2 q = p - vec2(clamp(p.x, -1.05, 1.05), 3.08);
  float d = length(q);
  float tube = 0.75 * exp(-d * 7.0) + 0.3 * exp(-d * 1.9);
  vec2 f = p - vec2(0.0, 2.05);
  float flash = 0.62 * exp(-dot(f, f) * 0.42);
  vec3 col = BG * 0.6 + c * (NEON * tube + COLD * flash);
  col *= 0.35 + 0.65 * smoothstep(0.0, 0.5, p.y) * smoothstep(2.8, 2.2, abs(p.x));
  col = mix(BG, col, smoothstep(3.88, 3.3, p.y));
  gl_FragColor = vec4(col, 1.0);`)

/** Piso del estudio: x de -2.8 a 2.8, z de 0 a -9 (uv.y = 1 al fondo). */
export const ROOM_FLOOR = frag(/* glsl */ `
  vec2 p = vec2(vUv.x * 5.6 - 2.8, vUv.y * 9.0);
  float c = concrete(p * 1.2 + 40.0);
  float wet = 0.5 + smoothstep(0.42, 0.62, fbm(p * 1.4));
  float back = exp(-(9.0 - p.y) * 0.75) * exp(-p.x * p.x * 0.35);
  float flash = 0.3 * exp(-dot(p - vec2(0.0, 6.0), p - vec2(0.0, 6.0)) * 0.16);
  vec3 col = BG * 0.6 + c * (NEON * 0.3 * back * wet + COLD * flash * wet);
  gl_FragColor = vec4(col, 1.0);`)

/** Muros laterales: uv.x = 1 al fondo. */
export const SIDE_WALL = frag(/* glsl */ `
  vec2 p = vec2(vUv.x * 9.0, vUv.y * 3.9);
  float c = concrete(p + 60.0) * seams(p, vec2(1.4, 1.3));
  vec2 f = p - vec2(7.6, 2.3);
  vec2 n = p - vec2(9.6, 3.0);
  vec3 col = BG * 0.6 + c * (COLD * 0.26 * exp(-dot(f, f) * 0.14) + NEON * 0.2 * exp(-length(n) * 0.9));
  gl_FragColor = vec4(col, 1.0);`)

/** Cristal: espejo oscuro con un CRT detrás. uCollapse apaga la imagen en una línea. */
export const GLASS_FRAGMENT = /* glsl */ `
uniform sampler2D uText;
uniform sampler2D uDigits;
uniform sampler2D uPiece;
uniform vec2 uCollapse;
uniform float uTime, uSheen, uDigit, uPieceMix, uPieceAspect, uAlpha, uFx, uBlink;
varying vec2 vUv;

const float ASPECT = 0.6234;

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

  /* Zona central: la cuenta regresiva o una prenda del drop */
  vec2 z = (uv - vec2(0.5, 0.275)) / vec2(0.62, 0.62 * ASPECT * 1.18) + 0.5;
  if (inside(z) > 0.5) {
    vec3 digit = texture2D(uDigits, vec2((uDigit + z.x) / 10.0, z.y)).rgb;
    text += digit * (1.0 - uPieceMix) * 0.8;
  }
  float jump = (step(0.5, fract(uv.y * 9.0 + uTime * 3.0)) - 0.5) * 0.05 * (1.0 - uPieceMix) * uFx;
  vec2 g = vec2((uv.x - 0.5 + jump) * ASPECT / (0.47 * uPieceAspect), (uv.y - 0.275) / 0.47) + 0.5;
  if (uPieceMix > 0.0 && inside(g) > 0.5) {
    vec4 piece = texture2D(uPiece, g);
    vec3 lit = pow(piece.rgb, vec3(0.4545)) * 0.86 + 0.05;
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
  float diag = vUv.x * ASPECT + vUv.y * 0.42;
  vec3 col = mix(vec3(0.020, 0.022, 0.027), vec3(0.075, 0.080, 0.092), smoothstep(0.1, 1.0, vUv.y));
  col += 0.030 * smoothstep(0.02, 0.0, abs(diag - 0.62) - 0.05) + 0.018 * smoothstep(0.02, 0.0, abs(diag - 0.78) - 0.016);

  if (inside(s) > 0.5) {
    float line = 0.9 + 0.1 * sin(gl_FragCoord.y * 2.0944);
    vec3 lit = screen(s) + vec3(0.030, 0.042, 0.036);
    float roll = 0.03 * smoothstep(0.16, 0.0, abs(fract(vUv.y + uTime * 0.09) - 0.5));
    lit = lit * line + roll;
    /* Al cerrarse, toda la luz se concentra en la línea */
    lit += vec3(0.85, 1.0, 0.88) * pow(closing, 6.0) * 1.2;
    col += lit;
  }
  float glow = pow(closing, 4.0) * uCollapse.x;
  col += vec3(0.5, 0.9, 0.55) * glow * exp(-abs(c.y) * 26.0) * smoothstep(0.5 * uCollapse.x + 0.05, 0.0, abs(c.x)) * 0.7;

  vec2 e = min(vUv, 1.0 - vUv) * vec2(ASPECT, 1.0);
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
