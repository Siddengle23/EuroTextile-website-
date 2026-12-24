// Prepares the moving grounds' shaders ahead of time, so the page doesn't freeze for a moment the first
// time each one scrolls into view. The browser keeps a compiled shader, and it finds it again only if the
// source text is exactly the same: these are the texts js/vendor/fx builds for the four WebGL grounds
// (the shared helpers come from the kit itself). If the kit or a ground's settings list changes, capture
// them again. A text that no longer matches does no harm; that ground just compiles on arrival, as before.
import { GLSL_LIB } from "./vendor/fx/fx.js";

const VERT = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

// [before GLSL_LIB, after GLSL_LIB]
const FRAGS = [
[`#version 300 es
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float u_time;
uniform vec2 u_res;
uniform float u_seed;
uniform float u_dpr;
uniform vec3 u_mouse;
uniform vec3 u_c0, u_c1, u_c2, u_c3, u_c4, u_c5;
uniform float u_ribWidth;
uniform float u_angle;
uniform float u_distortion;
uniform float u_highlight;
uniform float u_shadow;
uniform float u_background;
uniform float u_blur;
uniform float u_speed;
uniform float u_clear;
uniform float u_calm;
uniform float u_calmX;
uniform float u_calmY;
uniform vec3 u_kNear;
uniform vec3 u_kFar;
uniform vec3 u_k0;
uniform vec3 u_k1;
uniform vec3 u_k2;
uniform float u_lightK;
uniform float u_firm0;
uniform vec2 u_calmP;
uniform vec2 u_dir;
uniform float u_span;
uniform vec4 u_b0;
uniform vec4 u_b1;
uniform vec4 u_b2;
`,
`
#line 1

float sq(float x) { return x * x; }

// a soft shape: flat core, edge from firm to soft; c.xy centre, c.z vertical stretch, r radius
float shape(vec2 p, vec3 c, float r, float firm) {
  float d = length((p - c.xy) * vec2(1.0, c.z)) / r;
  return 1.0 - smoothstep(firm, 1.0, d);
}
vec3 moveShape(vec4 b, float t) {
  return vec3(b.xy + 0.16 * vec2(sin(t + b.w), cos(t * 0.8 + b.w * 1.7)), 1.0 + 0.12 * sin(t * 0.6 + b.w));
}

// the field behind the glass, in OKLab; q in centred height units (y up), already warped
vec3 field(vec2 q, vec3 c0, vec3 c1, vec3 c2) {
  float s = dot(q - u_calmP, u_dir) / u_span;
  vec3 col = mix(u_kNear, u_kFar, smoothstep(-0.05, 0.9, s));
  float bold = step(0.5, u_background);
  // the main shape, a smaller deeper one overlapping its edge, and a pale glint; their edges are
  // firm enough for the ribs to break them visibly
  col = mix(col, u_k0, shape(q, c0, u_b0.z, mix(u_firm0, 0.86, bold)));
  col = mix(col, u_k1, shape(q, c1, u_b1.z, 0.55) * (1.0 - bold * 0.4) * 0.92);
  col = mix(col, u_k2, shape(q, c2, u_b2.z, 0.35) * (1.0 - bold) * 0.85);
  return col;
}

void main() {
  vec2 css = gl_FragCoord.xy / u_dpr;                   // CSS px, y up
  vec2 res = u_res / u_dpr;
  vec2 uv = fx_uv();
  float t = u_time * u_speed * 1.6 + u_seed * 0.21;
  float a = radians(u_angle);
  vec2 across = vec2(cos(a), -sin(a));                  // perpendicular to the ribs
  float x = dot(css, across);
  float W = max(4.0, u_ribWidth);
  float u = fract(x / W);
  float cu = u - 0.5;

  // glass or clear: the clear part sits on the calm side
  float edgeX = u_calmX < 0.5 ? res.x * u_clear : res.x * (1.0 - u_clear);
  float sideD = u_calmX < 0.5 ? css.x - edgeX : edgeX - css.x;   // > 0 inside the glass
  float glass = u_clear > 0.001 ? smoothstep(-0.5, 0.5, sideD) : 1.0;

  // cylinder lens: the slope of the rib surface grows toward its edges, and so does the bend
  float slope = cu / sqrt(0.3 - cu * cu);
  float bend = -u_distortion * 4.2 * slope * W * glass;
  vec2 sp = css + across * bend;
  vec2 p = (sp - 0.5 * res) / res.y;
  // slow organic warp of the field, once per pixel (the blur taps share it)
  p += 0.08 * vec2(fx_noise(p * 1.3 + vec2(t * 0.6, 0.0)), fx_noise(p * 1.3 + vec2(4.1, -t * 0.5)));
  vec3 c0 = moveShape(u_b0, t), c1 = moveShape(u_b1, t * 1.1), c2 = moveShape(u_b2, t * 0.9);
  vec3 col;
  if (u_blur > 0.001) {
    vec2 o = across * (u_blur * W * 0.6) / res.y;
    col = 0.5 * (field(p + o, c0, c1, c2) + field(p - o, c0, c1, c2));
  } else col = field(p, c0, c1, c2);

  // calm area: the field flattens toward the near tone
  float m = fx_calm(uv, vec2(u_calmX, u_calmY), 0.4 + 0.45 * u_calm) * u_calm;
  col = mix(col, u_kNear, m * 0.85);

  // light on the ribs: a soft roll across each rib, a thin line on the lit side, a seam where ribs meet
  float roll = -slope * 0.5;
  float hl = exp(-sq((u - 0.16) / 0.055)) + 0.35 * exp(-sq((u - 0.05) / 0.03));
  float seam = exp(-sq((1.0 - u) / 0.075)) + exp(-sq(u / 0.04)) * 0.5;
  float calmRib = 1.0 - 0.6 * m;
  float lightAmt = (roll * 0.018 * (0.4 + u_highlight) + hl * u_highlight * 0.3) * glass * calmRib;
  float shadowAmt = (seam * u_shadow * 0.15 + max(0.0, -roll) * u_shadow * 0.03) * glass * calmRib;
  col.x += lightAmt * u_lightK - shadowAmt;
  col.yz *= 1.0 - 0.25 * hl * u_highlight * glass;

  // the edge of the pane when part is clear: a bright bevel and a soft shadow beside it
  if (u_clear > 0.001) {
    float bev = exp(-sq(sideD / 1.2));
    float sh = exp(-max(0.0, -sideD) / 10.0) * step(sideD, 0.0);
    col.x += bev * 0.06 - sh * 0.025 * u_shadow * 3.0;
  }

  col.x += fx_grain(gl_FragCoord.xy, 0.0) * 0.006;
  fxColor = vec4(fx_dither(fx_rgb(col)), 1.0);
}
`],
[`#version 300 es
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float u_time;
uniform vec2 u_res;
uniform float u_seed;
uniform float u_dpr;
uniform vec3 u_mouse;
uniform vec3 u_c0, u_c1, u_c2, u_c3, u_c4, u_c5;
uniform float u_speed;
uniform float u_lines;
uniform float u_warp;
uniform float u_relief;
uniform float u_softness;
uniform float u_joins;
uniform float u_angle;
uniform float u_tint;
uniform float u_calm;
uniform float u_calmX;
uniform float u_calmY;
uniform float u_sigma;
uniform vec2 u_rot;
uniform vec3 u_hi;
uniform vec3 u_lo;
uniform vec3 u_ground;
uniform vec3 u_line;
uniform float u_lineA;
uniform vec4 u_q0;
uniform vec3 u_k0;
uniform vec4 u_q1;
uniform vec3 u_k1;
uniform vec4 u_q2;
uniform vec3 u_k2;
uniform vec4 u_q3;
uniform vec3 u_k3;
uniform vec4 u_q4;
uniform vec3 u_k4;
uniform vec4 u_q5;
uniform vec3 u_k5;
uniform vec4 u_q6;
uniform vec3 u_k6;
uniform vec4 u_q7;
uniform vec3 u_k7;
uniform vec4 u_q8;
uniform vec3 u_k8;
uniform vec4 u_q9;
uniform vec3 u_k9;
uniform vec4 u_q10;
uniform vec3 u_k10;
uniform vec4 u_q11;
uniform vec3 u_k11;
`,
`
#line 1

// the warp in two octaves; its slopes are taken from the broad octave only (half the cost)
vec2 warpLo(vec2 q, float t) {
  return vec2(fx_noise(q * 0.85 + vec2(0.0, t * 0.13)), fx_noise(q * 0.85 + vec2(5.2, 1.3) - vec2(t * 0.11, 0.0)));
}
vec2 warpHi(vec2 q, float t) {
  return 0.45 * vec2(fx_noise(q * 1.9 + vec2(3.7, -t * 0.17)), fx_noise(q * 1.9 + vec2(-2.1 + t * 0.15, 6.4)));
}
#define MESH_ADD(Q, K, I) { vec2 c_ = Q.xy + Q.w * vec2(sin(t * (0.83 + 0.07 * I) + Q.z), sin(t * (0.61 + 0.09 * I) + Q.z * 1.7 + 1.3)); vec2 e_ = pw - c_; float w_ = exp(-dot(e_, e_) * is2); acc += w_ * K; ws += w_; }

void main() {
  vec2 uv = fx_uv();
  vec2 p = fx_p();
  float t = u_time * u_speed * 3.4 + u_seed * 0.0731;
  vec2 so = vec2(u_seed * 0.0131, u_seed * 0.0217);
  float px = 1.0 / u_res.y;                      // one canvas pixel in height units

  // the fold: a slow warp of the plane, and its slopes (for the light and for even line widths)
  float e = 0.02;
  float k = u_warp * 0.42;
  vec2 wl = warpLo(p + so, t);
  vec2 w = wl + warpHi(p + so, t);
  vec2 wx = (warpLo(p + so + vec2(e, 0.0), t) - wl) / e;
  vec2 wy = (warpLo(p + so + vec2(0.0, e), t) - wl) / e;
  vec2 pw = p + w * k;

  // Gaussian weights: smooth islands, no plateaus or seams
  float sg = u_sigma * (0.6 + 0.8 * u_softness);
  float is2 = 1.0 / (2.0 * sg * sg);
  vec3 acc = vec3(0.0);
  float ws = 1e-6;
  MESH_ADD(u_q0, u_k0, 0.0)
  MESH_ADD(u_q1, u_k1, 1.0)
  MESH_ADD(u_q2, u_k2, 2.0)
  MESH_ADD(u_q3, u_k3, 3.0)
  MESH_ADD(u_q4, u_k4, 4.0)
  MESH_ADD(u_q5, u_k5, 5.0)
  MESH_ADD(u_q6, u_k6, 6.0)
  MESH_ADD(u_q7, u_k7, 7.0)
  MESH_ADD(u_q8, u_k8, 8.0)
  MESH_ADD(u_q9, u_k9, 9.0)
  MESH_ADD(u_q10, u_k10, 10.0)
  MESH_ADD(u_q11, u_k11, 11.0)
  vec3 col = acc / ws;

  // light on the folds: the warp's slope along a light direction
  float slope = dot(wx * 0.6 + wy * 0.8, vec2(-0.8, 0.6));
  float rl = clamp(slope * u_relief * 1.4, -1.0, 1.0);
  col = mix(col, u_hi, max(rl, 0.0) * 0.4);
  col = mix(col, u_lo, max(-rl, 0.0) * 0.3);

  // the calm area for text: toward the ground colour, keeping a trace of the mesh
  // (wide, since text runs sideways)
  vec2 cd = (uv - vec2(u_calmX, u_calmY)) * vec2(u_res.x / u_res.y * 0.55, 1.0);
  float cr = 0.24 + 0.36 * u_calm;
  float m = (1.0 - smoothstep(cr * 0.4, cr, length(cd))) * min(1.0, u_calm * 2.2);
  col = mix(col, u_ground, m * 0.9);

  // the mesh: lines of the warped, turned grid, a constant width in pixels wherever the grid stretches
  if (u_lines > 0.5) {
    vec2 g = vec2(dot(pw, u_rot), dot(pw, vec2(-u_rot.y, u_rot.x))) * u_lines + so * 3.0;
    // gradients of the two grid coordinates (per height unit)
    mat2 J = mat2(1.0 + k * wx.x, k * wx.y, k * wy.x, 1.0 + k * wy.y);   // columns: d(pw)/dx, d(pw)/dy
    vec2 gu = vec2(dot(J[0], u_rot), dot(J[1], u_rot)) * u_lines;
    vec2 gv = vec2(dot(J[0], vec2(-u_rot.y, u_rot.x)), dot(J[1], vec2(-u_rot.y, u_rot.x))) * u_lines;
    vec2 f = abs(fract(g + 0.5) - 0.5);
    vec2 dpx = f / vec2(length(gu), length(gv)) / px;               // distance to the nearest line, px
    float lw = 0.55 * u_dpr;
    float line = max(1.0 - smoothstep(lw - 0.5, lw + 0.7, dpx.x), 1.0 - smoothstep(lw - 0.5, lw + 0.7, dpx.y));
    float rj = 1.9 * u_dpr;
    float join = u_joins * (1.0 - smoothstep(rj - 0.7, rj + 0.7, length(dpx)));
    float show = 1.0 - m;
    col = mix(col, u_line, line * u_lineA * show);
    col = mix(col, u_line, join * min(1.0, u_lineA * 3.2) * show);
  }
  fxColor = vec4(fx_dither(fx_rgb(col)), 1.0);
}
`],
[`#version 300 es
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float u_time;
uniform vec2 u_res;
uniform float u_seed;
uniform float u_dpr;
uniform vec3 u_mouse;
uniform vec3 u_c0, u_c1, u_c2, u_c3, u_c4, u_c5;
uniform float u_levels;
uniform float u_scale;
uniform float u_lineWidth;
uniform float u_indexEvery;
uniform float u_opacity;
uniform float u_speed;
uniform float u_octaves;
uniform float u_tint;
uniform float u_shade;
uniform float u_edge;
uniform float u_calm;
uniform float u_calmX;
uniform float u_calmY;
uniform vec3 u_kGround;
uniform vec3 u_kInk;
uniform vec3 u_kIdx;
uniform vec3 u_kHigh;
uniform vec3 u_kLow;
uniform float u_shadeDir;
uniform vec2 u_off;
`,
`
#line 1

float ct_height(vec2 p, float t) {
  // very slow breathing: the field bends a little in place instead of sliding away
  vec2 w = vec2(fx_noise(p * 0.42 + vec2(t, 3.7)), fx_noise(p * 0.42 + vec2(-2.9, 1.3 - t * 0.83)));
  p += w * 0.38;
  float s = 0.0, a = 1.0, nrm = 0.0;
  for (int i = 0; i < 4; i++) {
    if (float(i) > u_octaves - 0.5) break;
    s += a * fx_noise(p);
    nrm += a;
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + vec2(5.3, 1.9);
    a *= 0.42;
  }
  return s / sqrt(nrm);
}
float ct_field(vec2 fc, float t) {
  vec2 p = (fc - 0.5 * u_res) / u_res.y * u_scale * 0.62 + u_off;
  return ct_height(p, t) * u_levels;
}

void main() {
  vec2 uv = fx_uv();
  float t = u_time * u_speed * 1.6;
  float f = ct_field(gl_FragCoord.xy, t);
#if __VERSION__ >= 300
  vec2 g = vec2(dFdx(f), dFdy(f));
#else
  vec2 g = vec2(ct_field(gl_FragCoord.xy + vec2(1.0, 0.0), t) - f, ct_field(gl_FragCoord.xy + vec2(0.0, 1.0), t) - f);
#endif
  float gl = max(length(g), 1e-5);

  // distance in device px to the nearest contour, and which contour it is
  float idx = floor(f + 0.5);
  float dpx = abs(f - idx) / gl;
  float every = max(u_indexEvery, 1.0);
  float isIdx = u_indexEvery > 0.5 ? 1.0 - step(0.5, mod(idx, every)) : 0.0;

  float w = u_lineWidth * u_dpr * mix(1.0, 1.85, isIdx);
  float cov = clamp(max(w, 1.0) * 0.5 + 0.5 - dpx, 0.0, 1.0) * min(w, 1.0);
  // where lines crowd closer than a few pixels they fade instead of turning into moire
  float gap = mix(1.0, every, isIdx) / gl;
  cov *= smoothstep(1.5 * u_dpr, 4.0 * u_dpr, gap);

  // tiny closed loops (a summit or pit just crossing a level) read as specks. They sit where the
  // field is nearly flat, so only there: step about 5 CSS px up and down the slope; on a normal slope
  // the field keeps changing at its rate, around a tiny loop it has already turned over
  float g0 = u_res.y / (u_scale * 0.62 * u_levels);
  if (cov > 0.0 && 1.0 / gl > 2.5 * g0) {
    vec2 n = g / gl;
    float s = 5.0 * u_dpr;
    float up = ct_field(gl_FragCoord.xy + n * s, t) - f;
    float dn = f - ct_field(gl_FragCoord.xy - n * s, t);
    cov *= smoothstep(0.15, 0.55, min(up, dn) / (gl * s));
  }

  float a = cov * u_opacity * mix(1.0, 1.45, isIdx);

  // fade toward the edges and in the calm area
  float asp = u_res.x / u_res.y;
  float e = min(min(uv.x, 1.0 - uv.x) * asp, min(uv.y, 1.0 - uv.y));
  a *= mix(1.0, smoothstep(0.0, 0.3, e), u_edge);
  a *= 1.0 - u_calm * fx_calm(uv, vec2(u_calmX, u_calmY), 0.32 + 0.4 * u_calm);

  // the ground: stepped elevation tints between index lines (high ground lifts toward the accent,
  // low ground deepens a touch toward the ink), then a hillshade lit from the upper left
  float band = floor(f / every + 0.5);
  float el = clamp(band / 3.0, -1.0, 1.0);
  vec3 gnd = el > 0.0 ? mix(u_kGround, u_kHigh, el * u_tint) : mix(u_kGround, u_kLow, -el * u_tint);
  vec2 gn = g / u_dpr;
  float lit = clamp(dot(gn, vec2(0.7, -0.7)) * 9.0, -1.0, 1.0);
  gnd.x += u_shade * 0.05 * lit * u_shadeDir;

  vec3 ink = mix(u_kInk, u_kIdx, isIdx * u_tint);
  vec3 lab = mix(gnd, ink, a);
  fxColor = vec4(fx_dither(fx_rgb(lab)), 1.0);
}
`],
[`#version 300 es
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform float u_time;
uniform vec2 u_res;
uniform float u_seed;
uniform float u_dpr;
uniform vec3 u_mouse;
uniform vec3 u_c0, u_c1, u_c2, u_c3, u_c4, u_c5;
uniform float u_speed;
uniform float u_softness;
uniform float u_warp;
uniform float u_grain;
uniform float u_scatter;
uniform float u_tint;
uniform float u_contrast;
uniform float u_calm;
uniform float u_calmX;
uniform float u_calmY;
uniform float u_grainMotion;
uniform vec3 u_kNear;
uniform vec3 u_kFar;
uniform float u_grainAmp;
uniform float u_dissolve;
uniform vec2 u_calmP;
uniform vec2 u_dir;
uniform float u_span;
uniform vec4 u_b0;
uniform vec4 u_b1;
uniform vec4 u_b2;
uniform vec3 u_k0;
uniform vec3 u_k1;
uniform vec3 u_k2;
`,
`
#line 1

float blobW(vec2 p, vec4 b, float t) {
  vec2 c = b.xy + 0.13 * vec2(sin(t + b.w), cos(t * 0.83 + b.w * 1.7));
  float r = length(p - c) / (b.z * (0.6 + 0.7 * u_softness));
  // flat core, then an edge from firm (exponent 6) to soft (exponent 2)
  return exp(-pow(r, 6.0 - 4.0 * u_softness) * 1.2);
}

// grainy dissolve in weight space: a blend weight is pushed up or down by this grain's own random
// value, most in the middle of a transition and not at all in flat areas, so colours meet in a fine
// stipple (the printed, sprayed edge) instead of a smooth fade
float dissolve(float w, float z) {
  return clamp(w + z * u_dissolve * 4.0 * w * (1.0 - w), 0.0, 1.0);
}

void main() {
  vec2 uv = fx_uv();
  vec2 p = fx_p();
  float t = u_time * u_speed * 0.12 + u_seed * 0.37;

  // grains are one CSS pixel (whole device pixels), so the texture looks the same at any DPR
  float gc = max(1.0, floor(u_dpr + 0.5));
  vec2 gp = floor(gl_FragCoord.xy / gc);
  float z = fx_hash(gp + vec2(17.0, 3.0)) + fx_hash(gp + vec2(511.0, 97.0)) - 1.0;

  // slow organic bend of the whole field
  vec2 q = p * 1.1 + u_seed * 0.0123;
  vec2 w = vec2(fx_noise(q + vec2(0.0, t * 0.9)), fx_noise(q * 1.1 + vec2(5.2, 1.3) - vec2(t * 0.7, 0.0)));
  p += w * 0.5 * u_warp;

  // tonal ramp: near colour at the calm side, far colour across the frame
  float s = dot(p - u_calmP, u_dir) / u_span;
  s += 0.22 * fx_noise(p * 1.6 + vec2(t * 0.5, 3.1));
  vec3 col = mix(u_kNear, u_kFar, dissolve(smoothstep(-0.1, 0.75, s), z));

  // blobs, painted in OKLab; each blob takes a different slice of the grain's randomness
  col = mix(col, u_k1, dissolve(blobW(p, u_b1, t), fract(z * 7.31 + 0.5) * 2.0 - 1.0));
  col = mix(col, u_k2, dissolve(blobW(p, u_b2, t * 0.9), fract(z * 3.17 + 0.25) * 2.0 - 1.0));
  col = mix(col, u_k0, dissolve(blobW(p, u_b0, t * 1.1), z));

  // calm area for text
  float m = fx_calm(uv, vec2(u_calmX, u_calmY), 0.35 + 0.4 * u_calm) * u_calm;
  col = mix(col, u_kNear, m);

  // film grain on lightness (24 frames a second when it moves)
  float frame = u_grainMotion > 0.5 ? floor(u_time * 24.0) : 0.0;
  // softer near pure white and black, where clipped grain reads as dirt
  float amp = u_grainAmp * u_grain * (1.0 - 0.6 * smoothstep(0.86, 1.0, col.x)) * (1.0 - 0.5 * smoothstep(0.22, 0.0, col.x));
  col.x += fx_grain(gp, frame) * amp;

  fxColor = vec4(fx_dither(fx_rgb(col)), 1.0);
}
`]
];

const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 2000 }) : f => setTimeout(f, 200);

export default function warm() {
    try {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        if (navigator.connection && navigator.connection.saveData) return;
        const gl = document.createElement("canvas").getContext("webgl2", {
            alpha: false, antialias: false, depth: false, stencil: false
        });
        if (!gl) return;
        const done = () => { const x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); };
        // without this the browser would wait for each compile, which is the freeze being avoided
        const par = gl.getExtension("KHR_parallel_shader_compile");
        if (!par) return done();
        let i = 0;
        const next = () => {
            if (i >= FRAGS.length || gl.isContextLost()) return done();
            const [before, after] = FRAGS[i++];
            const prog = gl.createProgram();
            for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, before + GLSL_LIB + after]]) {
                const sh = gl.createShader(type);
                gl.shaderSource(sh, src);
                gl.compileShader(sh);
                gl.attachShader(prog, sh);
            }
            gl.bindAttribLocation(prog, 0, "a_pos");
            gl.linkProgram(prog);
            let tries = 0;
            const poll = () => {
                if (gl.isContextLost() || ++tries > 200) return done();
                if (gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR)) idle(next);
                else setTimeout(poll, 50);
            };
            setTimeout(poll, 50);
        };
        next();
    } catch (e) { /* the grounds compile on arrival, as before */ }
}

export const whenIdle = () => {
    const go = () => idle(warm);
    if (document.readyState === "complete") go(); else addEventListener("load", go, { once: true });
};
