/* Liquid 3D engine: solid forms drawn only with contour lines (WebGL2).
   What every 3D story shares: a perspective camera, bold outlines with a clean margin around them, and ripples that spread
   from the silhouettes across the whole frame. The forms themselves come in kits (hand3d.js, …); a scene names the ones it
   needs. Like the 2D engine, everything is a pure function of time.
     LQ3.mount(canvas, scene, theme) → { render(t), ready(), dur, poster }, or null where WebGL2 is missing
     scene: { kits, dur, poster, frame(t, aspect, shift) → { cam, style, …what its kits draw } }   theme: { bg, ink, shift(W, H) } */
const LQ3 = (() => {
  // ---------- vectors and matrices (column-major) ----------
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mulS = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const M = {
    id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    mul: (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
    chain: (...m) => m.reduce((a, b) => M.mul(a, b)),
    t: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
    s: (k) => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1],
    rx: (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
    ry: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
    rz: (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    basis: (x, y, z, o) => [...x, 0, ...y, 0, ...z, 0, ...o, 1],
    inv: (m) => { // rigid + uniform scale
      const s2 = m[0] * m[0] + m[1] * m[1] + m[2] * m[2], k = 1 / s2, r = [m[0] * k, m[4] * k, m[8] * k, 0, m[1] * k, m[5] * k, m[9] * k, 0, m[2] * k, m[6] * k, m[10] * k, 0, 0, 0, 0, 1];
      r[12] = -(r[0] * m[12] + r[4] * m[13] + r[8] * m[14]); r[13] = -(r[1] * m[12] + r[5] * m[13] + r[9] * m[14]); r[14] = -(r[2] * m[12] + r[6] * m[13] + r[10] * m[14]); return r;
    },
    p: (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]],
    d: (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2], m[1] * v[0] + m[5] * v[1] + m[9] * v[2], m[2] * v[0] + m[6] * v[1] + m[10] * v[2]],
    persp: (f, asp, n, r, sx, sy) => [f / asp, 0, 0, 0, 0, f, 0, 0, sx, sy, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0],
    look: (e, c, roll) => { const z = norm(sub(e, c)); let x = norm(cross([0, 1, 0], z)), y = cross(z, x); const cr = Math.cos(roll), sr = Math.sin(roll), x2 = add(mulS(x, cr), mulS(y, sr)), y2 = add(mulS(y, cr), mulS(x, -sr)); return M.inv(M.basis(x2, y2, z, e)); },
  };

  // ---------- motion ----------
  const T = (() => {
    const { sin, cos, exp, min, max, sqrt, hypot } = Math;
    const cl = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, s5 = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
    // a damped spring's answer to a step: every pose change overshoots and settles like a real one
    const step = (t, w, z) => { if (t <= 0) return 0; if (z >= 1) return 1 - exp(-w * t) * (1 + w * t); const d = w * sqrt(1 - z * z); return 1 - exp(-z * w * t) * (cos(d * t) + z * w / d * sin(d * t)); };
    // a channel: [[time, value, speed, damping], …]
    const ch = (t, k, w0 = 10, z0 = .62) => { let v = k[0][1]; for (let i = 1; i < k.length; i++) v += (k[i][1] - k[i - 1][1]) * step(t - k[i][0], k[i][2] || w0, k[i][3] || z0); return v; };
    // smooth camera keys: monotone cubic through [time, …values]
    const track = (keys) => { const n = keys.length, m = keys[0].length, T = keys.map((k) => k[0]), tan = keys.map(() => new Array(m).fill(0));
      for (let c = 1; c < m; c++) { const d = []; for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][c] - keys[i][c]) / (T[i + 1] - T[i])); for (let i = 1; i < n - 1; i++) tan[i][c] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (T[i + 1] - T[i - 1]) / ((2 * T[i + 1] - T[i] - T[i - 1]) / d[i - 1] + (T[i + 1] + T[i] - 2 * T[i - 1]) / d[i]); tan[0][c] = 0; tan[n - 1][c] = 0; }
      return (t) => { if (t <= T[0]) return keys[0].slice(1); if (t >= T[n - 1]) return keys[n - 1].slice(1); let i = 0; while (t > T[i + 1]) i++; const h = T[i + 1] - T[i], u = (t - T[i]) / h, a = u * u * (3 - 2 * u), b = u * (1 - u) * (1 - u), q = u * u * (1 - u); return keys[i].map((v, c) => c ? v + (keys[i + 1][c] - v) * a + h * (b * tan[i][c] - q * tan[i + 1][c]) : 0).slice(1); }; };
    // rotations as quaternions, to hand a note over from the wind to the fingers
    const toQ = (m) => { const k = hypot(m[0], m[1], m[2]), a = m.map((v) => v / k), tr = a[0] + a[5] + a[10]; let q; if (tr > 0) { const s = sqrt(tr + 1) * 2; q = [(a[6] - a[9]) / s, (a[8] - a[2]) / s, (a[1] - a[4]) / s, s / 4]; } else if (a[0] > a[5] && a[0] > a[10]) { const s = sqrt(1 + a[0] - a[5] - a[10]) * 2; q = [s / 4, (a[4] + a[1]) / s, (a[8] + a[2]) / s, (a[6] - a[9]) / s]; } else if (a[5] > a[10]) { const s = sqrt(1 + a[5] - a[0] - a[10]) * 2; q = [(a[4] + a[1]) / s, s / 4, (a[9] + a[6]) / s, (a[8] - a[2]) / s]; } else { const s = sqrt(1 + a[10] - a[0] - a[5]) * 2; q = [(a[8] + a[2]) / s, (a[9] + a[6]) / s, s / 4, (a[1] - a[4]) / s]; } return q; };
    const blend = (A, B, k) => { if (k <= 0) return A; if (k >= 1) return B; const a = toQ(A); let b = toQ(B); if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0) b = b.map((v) => -v); let q = a.map((v, i) => mix(v, b[i], k)); const l = hypot(...q); q = q.map((v) => v / l); const [x, y, z, w] = q;
      return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0, 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, mix(A[12], B[12], k), mix(A[13], B[13], k), mix(A[14], B[14], k), 1]; };
    return { cl, mix, ss, s5, step, ch, track, blend };
  })();

  return { M, V: { sub, add, mul: mulS, dot, cross, norm }, RAD: Math.PI / 180, T, kit: {} };
})();

// ---------- the renderer ----------
LQ3.mount = (canvas, scene, theme = {}) => {
  // where a page would have to draw this without a graphics chip there is no 3D, unless theme.soft asks for it (to record frames)
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: !theme.soft });
  if (!gl) return null;
  let live = LQ3.painter(gl, canvas, scene, theme);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); live = null; });
  canvas.addEventListener("webglcontextrestored", () => { live = LQ3.painter(gl, canvas, scene, theme); });
  return { gl, dur: scene.dur, poster: scene.poster ?? 0, every: 1, ready: () => !!live && live.ready(), render: (t) => live && live.render(t) };
};

LQ3.painter = (gl, canvas, scene, theme) => {
  const { M } = LQ3, kits = scene.kits.map((n) => LQ3.kit[n]);
  const canFloat = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), bg = hex(theme.bg || "#004fff"), ink = hex(theme.ink || "#020818");

  // ---------- shaders ----------
  const HEAD = "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n";
  // lines at whole values of v, w px wide at any zoom; they fade out before they would crowd together
  const LINES = `float iso(float v, float w){ float f = fwidth(v), d = abs(fract(v - .5) - .5)/max(f, 1e-6); return (1. - smoothstep(w*.5 - .5, w*.5 + .5, d))*(1. - smoothstep(.3, .6, f)); }
float at0(float d, float w){ float f = max(fwidth(d), 1e-6); return 1. - smoothstep(w*.5 - .5, w*.5 + .5, abs(d)/f); }\n`;
  // everything solid is drawn three times: a clean margin, a bold outline, then the surface with its contour lines.
  // side(): the part of a direction that lies across the line of sight; grow(): moves a vertex uW pixels that way and uZ pixels' worth towards the eye
  const GROW = `uniform mat4 uVP; uniform vec2 uR; uniform float uW, uZ, uF; uniform vec3 uEye;
vec3 side(vec3 w, vec3 d){ vec3 r = normalize(w - uEye); d -= r*dot(d, r); float l = length(d); return l > 1e-5 ? d/l : vec3(0.); }
vec4 growz(vec3 w, vec3 o, float z){ float c = (uVP*vec4(w, 1.)).w, k = 2.*max(c, .05)/(uF*uR.y); return uVP*vec4(w + o*uW*k + normalize(uEye - w)*z*k, 1.); }
vec4 grow(vec3 w, vec3 o){ return growz(w, o, uZ); }\n`;
  const SRC = Object.assign({}, ...kits.map((q) => q.src({ LINES, GROW })));
  const FULL = `void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p*2. - 1., 0., 1.); }`;
  // ripples: a jump flood finds the distance to the nearest silhouette, which is then rounded off with distance
  Object.assign(SRC, {
    seed: [FULL, `uniform sampler2D uT; uniform float uS; out vec4 o; float A(vec2 p){ float s = 0.; vec2 z = vec2(textureSize(uT, 0)); for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) s += texture(uT, (p + vec2(i, j)*uS/3.)/z).g; return s/9.; }
void main(){ vec2 c = gl_FragCoord.xy*uS; float a = A(c); if (a < .004) { o = vec4(9e3, 9e3, 0., 1.); return; } vec2 g = vec2(A(c + vec2(uS, 0.)) - A(c - vec2(uS, 0.)), A(c + vec2(0., uS)) - A(c - vec2(0., uS))); float l = length(g); o = vec4(a > .996 || l < 1e-4 ? vec2(0.) : g/l*(.5 - a), 0., 1.); }`],
    jump: [FULL, `uniform sampler2D uT; uniform int uS; out vec4 o; void main(){ ivec2 c = ivec2(gl_FragCoord.xy), z = textureSize(uT, 0); vec2 b = vec2(9e3); float m = 1e9; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { ivec2 d = ivec2(i, j)*uS, q = c + d; if (q.x < 0 || q.y < 0 || q.x >= z.x || q.y >= z.y) continue; vec2 s = texelFetch(uT, q, 0).xy; if (s.x > 8e3) continue; s += vec2(d); float l = dot(s, s); if (l < m) { m = l; b = s; } } o = vec4(b, 0., 1.); }`],
    dist: [FULL, `uniform sampler2D uT; out vec4 o; void main(){ vec2 s = texelFetch(uT, ivec2(gl_FragCoord.xy), 0).xy; o = vec4(s.x > 8e3 ? 2e3 : length(s), 0., 0., 1.); }`],
    soft: [FULL, `uniform sampler2D uT; uniform float uA; out vec4 o; void main(){ vec2 z = vec2(textureSize(uT, 0)), c = gl_FragCoord.xy/z; float d = texture(uT, c).r, r = min(d*.34, 60.), s = d; for (int i = 1; i < 20; i++) { float a = float(i)*2.39996 + uA, l = sqrt(float(i)/19.)*r; s += texture(uT, c + vec2(cos(a), sin(a))*l/z).r; } o = vec4(s/20., 0., 0., 1.); }`],
    comp: [FULL, LINES + `uniform sampler2D uT, uD; uniform vec3 uBg, uInk; uniform vec2 uR; uniform float uS, uDpr, uRip, uHill, uPh, uTime; uniform vec4 uHit[4]; uniform mat3 uCam; uniform vec3 uLens; out vec4 o;
vec3 h3(vec3 p){ p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return -1. + 2.*fract(sin(p)*43758.5453); }
float ns(vec3 p){ vec3 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6. - 15.) + 10.); vec2 e = vec2(0., 1.);
  #define Q(a) dot(h3(i + a), f - a)
  return mix(mix(mix(Q(e.xxx), Q(e.yxx), u.x), mix(Q(e.xyx), Q(e.yyx), u.x), u.y), mix(mix(Q(e.xxy), Q(e.yxy), u.x), mix(Q(e.xyy), Q(e.yyy), u.x), u.y), u.z); }
float bic(vec2 p){ vec2 z = vec2(textureSize(uD, 0)); p = p - .5; vec2 i = floor(p), f = p - i, w0 = (1. - f)*(1. - f)*(1. - f)/6., w1 = (4. - 6.*f*f + 3.*f*f*f)/6., w3 = f*f*f/6., w2 = 1. - w0 - w1 - w3, g0 = w0 + w1, g1 = w2 + w3, a = (i - .5 + w1/g0)/z, b = (i + 1.5 + w3/g1)/z; return g0.y*(g0.x*texture(uD, vec2(a.x, a.y)).r + g1.x*texture(uD, vec2(b.x, a.y)).r) + g1.y*(g0.x*texture(uD, vec2(a.x, b.y)).r + g1.x*texture(uD, b).r); }
void main(){ vec2 c = gl_FragCoord.xy; vec4 t = texelFetch(uT, ivec2(c), 0); float k = t.r;
  if (uRip > 0. && t.g < .999) { float d = bic(c/uS)*uS/uDpr; vec2 s = (c - .5*uR)/uR.y*2.; vec3 ray = normalize(uCam*vec3((s.x*uR.y/uR.x - uLens.y)*uR.x/uR.y, s.y - uLens.z, -uLens.x));
    float far = smoothstep(30., 260., d), n = ns(ray*3.1 + vec3(0., uTime*.05, 0.)) + .45*ns(ray*6.7 + vec3(uTime*.08, 0., 3.));
    float hit = 0.; for (int i = 0; i < 4; i++) { float hr = length((c - uHit[i].xy)/uDpr) - uHit[i].z; hit += uHit[i].w*exp(-hr*hr/900.); }
    float v = (sqrt(1. + d*.0125) - 1.)*12.3 + uHill*n*far + hit - uPh; float fade = uRip*smoothstep(7., 12., d)*mix(1., .42, smoothstep(20., 420., d));
    k = max(k, iso(v, 1.05*uDpr)*fade*(1. - t.g)); }
  o = vec4(mix(uBg, uInk, clamp(k, 0., 1.)), 1.); }`],
  });
  // all programs compile side by side; ready() tells, without blocking, when they can be used
  const P = {}, par = gl.getExtension("KHR_parallel_shader_compile"); let linked = false;
  for (const [k, [vs, fs, tf]] of Object.entries(SRC)) {
    const p = gl.createProgram(), sh = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs || "out vec4 o; void main(){ o = vec4(0.); }"]].map(([ty, src]) => { const s = gl.createShader(ty); gl.shaderSource(s, HEAD + src); gl.compileShader(s); gl.attachShader(p, s); return s; });
    if (tf) gl.transformFeedbackVaryings(p, tf, gl.INTERLEAVED_ATTRIBS); gl.linkProgram(p); P[k] = { p, sh, u: {} };
  }
  const link = () => {
    if (linked) return; linked = true;
    for (const [k, q] of Object.entries(P)) {
      if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) { if (gl.isContextLost()) return; throw new Error(`${k}: ${gl.getProgramInfoLog(q.p)} ${q.sh.map((s) => gl.getShaderInfoLog(s)).join(" ")}`); }
      const n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(q.p, i); q.u[a.name.replace("[0]", "")] = gl.getUniformLocation(q.p, a.name); }
    }
  };
  const ready = () => { if (linked) return true; if (par && !Object.values(P).every((q) => gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR))) return false; link(); return true; };

  // ---------- geometry ----------
  const buf = (data, target = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, use); return b; };
  const vao = (setup) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); setup(); gl.bindVertexArray(null); return v; };
  const attr = (l, n, stride, off, div = 0) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride, off); if (div) gl.vertexAttribDivisor(l, div); };
  const draw = kits.map((q) => q.make({ gl, P, buf, vao, attr }));

  // ---------- targets ----------
  let W = 0, H = 0, RT = null;
  const texture = (w, h, f, filt) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, b, w, h }; };
  function size(w, h, dpr) {
    if (w === W && h === H) return; W = w; H = h;
    if (RT) { for (const k of ["full", "a", "b", "c", "d"]) if (RT[k]) { gl.deleteTexture(RT[k].t); gl.deleteFramebuffer(RT[k].b); } gl.deleteRenderbuffer(RT.col); gl.deleteRenderbuffer(RT.dep); gl.deleteFramebuffer(RT.ms); }
    const S = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)), rb = (f) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, S, f, w, h); return r; };
    RT = { scale: 3 * dpr, col: rb(gl.RGBA8), dep: rb(gl.DEPTH_COMPONENT24), ms: gl.createFramebuffer() }; gl.bindFramebuffer(gl.FRAMEBUFFER, RT.ms); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, RT.col); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, RT.dep);
    RT.full = texture(w, h, gl.RGBA8, gl.LINEAR);
    if (canFloat) { const lw = Math.ceil(w / RT.scale), lh = Math.ceil(h / RT.scale); RT.a = texture(lw, lh, gl.RGBA16F, gl.NEAREST); RT.b = texture(lw, lh, gl.RGBA16F, gl.NEAREST); RT.c = texture(lw, lh, gl.RGBA16F, gl.LINEAR); RT.d = texture(lw, lh, gl.RGBA16F, gl.LINEAR); }
  }
  const pass = (q, src, dst, set) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.b : null); gl.viewport(0, 0, dst ? dst.w : W, dst ? dst.h : H); gl.useProgram(q.p); src.forEach((s, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, s[1].t); gl.uniform1i(q.u[s[0]], i); }); set && set(q.u); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  let q = 1, last = 0, avg = 16;
  function render(t) {
    link(); const now = performance.now(), dt = now - last; last = now; if (dt > 4 && dt < 200) { avg += (dt - avg) * .04; if (avg > 42 && q > .5) { q *= .8; avg = 16; } }      // sharpness gives way before smoothness does
    const cw = canvas.clientWidth || 1600, ch = canvas.clientHeight || 900, dpr = Math.max(.75, Math.min(2, devicePixelRatio || 1, Math.sqrt(4.6e6 / (cw * ch))) * q), w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    size(w, h, dpr);
    const sx = theme.shift ? theme.shift(cw, ch) : 0, st = scene.frame(t, cw / ch, sx), c = st.cam, look = M.look(c.eye, c.at, c.roll || 0), VP = new Float32Array(M.mul(M.persp(c.f, w / h, .2, 600, -sx, 0), look)), k = st.style || {};
    gl.bindFramebuffer(gl.FRAMEBUFFER, RT.ms); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const common = (u) => { gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform2f(u.uR, w, h); gl.uniform1f(u.uF, c.f); gl.uniform3fv(u.uEye, c.eye); };
    const big = Math.min(1.5, Math.max(.8, Math.min(ch, cw * 1.6) / 800)), lw = (k.outline ?? 3) * big * dpr, halo = lw + (k.halo ?? 6) * dpr;      // silhouettes grow with the frame, contour lines stay fine
    const env = { w, h, dpr, c, VP, k, big, lw, halo, common }; for (const d of draw) d(st, env);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, RT.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, RT.full.b); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null);
    // ripples
    const rip = canFloat ? (k.ripples ?? 1) : 0;
    if (rip > 0) {
      pass(P.seed, [["uT", RT.full]], RT.a, (u) => gl.uniform1f(u.uS, RT.scale)); let a = RT.a, b = RT.b, s = 1; while (s * 2 < Math.max(a.w, a.h)) s *= 2;
      for (; ; s >>= 1) { pass(P.jump, [["uT", a]], b, (u) => gl.uniform1i(u.uS, s)); [a, b] = [b, a]; if (s === 1) break; }
      pass(P.jump, [["uT", a]], b, (u) => gl.uniform1i(u.uS, 1)); [a, b] = [b, a];
      pass(P.dist, [["uT", a]], RT.c); pass(P.soft, [["uT", RT.c]], RT.d, (u) => gl.uniform1f(u.uA, 0)); pass(P.soft, [["uT", RT.d]], RT.c, (u) => gl.uniform1f(u.uA, 1.3));
    }
    const hits = new Float32Array(16); (k.hits || (k.hit ? [k.hit] : [])).slice(-4).forEach((q, i) => hits.set([w / 2 + q[0] * h / 2, h / 2 + q[1] * h / 2, q[2] * ch / 2, q[3]], i * 4));      // shock rings: [x, y, radius, strength]
    pass(P.comp, [["uT", RT.full], ["uD", rip > 0 ? RT.c : RT.full]], null, (u) => { gl.uniform3fv(u.uBg, bg); gl.uniform3fv(u.uInk, ink); gl.uniform2f(u.uR, w, h); gl.uniform1f(u.uS, RT.scale); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uRip, rip); gl.uniform1f(u.uHill, k.hills ?? 1.6); gl.uniform1f(u.uPh, k.flow ?? 0); gl.uniform1f(u.uTime, k.time ?? 0); gl.uniform4fv(u.uHit, hits); gl.uniform3f(u.uLens, c.f, sx, 0); const L = look; gl.uniformMatrix3fv(u.uCam, false, [L[0], L[4], L[8], L[1], L[5], L[9], L[2], L[6], L[10]]); });
  }
  gl.disable(gl.DITHER); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(...bg, 1); gl.clear(gl.COLOR_BUFFER_BIT);      // plain colour until the first frame
  return { render, ready };
};

// the 3D stories, by the same keys as the flat ones
const STORIES3 = {};
