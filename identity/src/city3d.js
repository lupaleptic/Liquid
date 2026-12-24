/* Stacks of coins, the ground between them and the line above them, for scenes that name the "city" kit.
     state.stacks [{ x, z, h, r, seed, lift, sway: [x, z], rattle, ink }]     upright stacks, h high (a coin is LQ3.kit.city.T thick); lift: they rise out of the ground instead of growing on top
     state.coins  [{ M, ink }]                                                loose coins: radius 1, axis along y, standing on their lower face
     state.ground { map, city, reveal, flow, ink, taps: [[x, z, age, strength], …] }     map: what LQ3.kit.city.map(spots) made
     state.lid    { y, r, w, ink, draw, from, twang: [height, waves, phase], push: [x, z, height, slope], pulse: [angle, travelled, width², height], rings: [[x, z, radius, ink], …] }
                  the line: a hoop round the city that rings like a string, carries a bump away in both directions, and has a skin that gives where something pushes */
LQ3.kit.city = (() => {
  const T = .21, { sin, cos, PI, min, max, hypot } = Math;
  // how far a coin sits off centre; the same sum in the shader
  const jig = (k, s) => { const m = .5 + .5 * sin(k * 5.3 + s * 2.9); return [sin(k * 2.1 + s) * m, cos(k * 3.7 + s * 1.7) * m]; };

  // the ground's contour lines: how far every point is from the nearest stack, worked out once
  const map = (spots, n = 200, size = 25) => {
    const d = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = ((i + .5) / n * 2 - 1) * size, z = ((j + .5) / n * 2 - 1) * size; let f = 99; for (const s of spots) { const ex = x - s.x, ez = z - s.z, q = ex * ex + ez * ez; if (q > (f + 4) * (f + 4)) continue; const g = Math.sqrt(q) - s.r, h = max(1.5 - Math.abs(f - g), 0) / 1.5; f = min(f, g) - h * h * .375; } d[j * n + i] = f; }
    return { d, n, size };
  };

  const src = ({ LINES }) => {
    const GROW = `uniform mat4 uVP; uniform vec2 uR; uniform float uF; uniform vec3 uEye;
vec3 side(vec3 w, vec3 d){ vec3 r = normalize(w - uEye); d -= r*dot(d, r); float l = length(d); return l > 1e-5 ? d/l : vec3(0.); }
vec4 grow(vec3 w, vec3 o, float px, float z){ float c = (uVP*vec4(w, 1.)).w, k = 2.*max(c, .05)/(uF*uR.y); return uVP*vec4(w + o*px*k + normalize(uEye - w)*z*k, 1.); }\n`;
    // lines at whole values of v; far away every second one goes, then every second one of those (gap: pixels between two)
    const LOD = `float ln(float v, float f, float w){ return (1. - smoothstep(w*.5 - .5, w*.5 + .5, abs(fract(v - .5) - .5)/max(f, 1e-6)))*(1. - smoothstep(.3, .6, f)); }
float lines(float v, float w, float gap){ float f = fwidth(v), L = max(0., log2(max(f*gap, 1e-5))), l = floor(L), s = exp2(-l); return max(ln(v*s*.5, f*s*.5, w), ln(v*s, f*s, w)*(1. - (L - l))); }\n`;
    // a stack: coins on coins, each a little off centre; the top one is always whole, however high the stack is
    const PIECE = GROW + `layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in float aC; layout(location=3) in vec4 i0; layout(location=4) in vec4 i1; layout(location=5) in vec4 i2; layout(location=6) in vec4 iX; layout(location=7) in vec4 iY;
uniform float uW, uZ, uFrom, uLast; uniform bool uFine; const float T = ${T}; out vec3 vN, vV; out vec4 vP; flat out vec4 fX, fY; flat out float fC;
vec2 jig(float k, float s){ return vec2(sin(k*2.1 + s), cos(k*3.7 + s*1.7))*(.5 + .5*sin(k*5.3 + s*2.9)); }
void main(){ bool up = iX.w >= 1.; float h = iX.x, hb = max(h - T, 0.), n = floor(h/T + 1e-3), fr = up ? h - n*T : 0., l = aB.y + uFrom - (up ? 1. : 0.);
  float y = aB.y < 0. ? mix(hb, h, aB.z) : aB.y + aB.z < .5 ? 0. : aB.y >= uLast && aB.z > .5 ? hb : clamp((l + aB.z)*T + fr, 0., hb), id = aB.y < 0. || (l + .5)*T + fr > hb ? (up ? 0. : floor(h/T + .5) - 1.) : up ? n - 1. - l : l;
  vec2 j = !uFine && aB.y >= 0. && hb > 0. ? vec2(0.) : jig(id, iX.y)*.06*fract(iX.w) + jig(id + 31., iX.y)*iX.z; j = iX.y < 0. ? vec2(0.) : j; float b = pow(clamp(y/max(h, 1.), 0., 1.), 1.7);
  vec3 p = vec3(aB.x*aA.x + j.x + iY.x*b, y, aB.x*aA.y + j.y + iY.y*b); mat4x3 M = transpose(mat3x4(i0, i1, i2)); vec3 w = M*vec4(p, 1.), n3 = normalize(mat3(M)*vec3(aA.z*aA.x, aA.w, aA.z*aA.y));
  vN = n3; vV = uEye - w; vP = vec4(aB.x*aA.xy, y, aB.w); fX = vec4(h, iX.y, fr, 0.); fY = iY; fC = aC; gl_Position = uW > 0. ? grow(w, side(w, n3), uW*iY.w, uZ) : uVP*vec4(w, 1.); }`;
    // the line: a hoop that keeps its thickness on screen, rings like a string and lifts where the skin is pushed
    const SKIN = `uniform vec4 uPush, uPulse; uniform vec3 uTwang; float skin(vec2 p){ float d = distance(p, uPush.xy), q = max(1. - max(d - 1.06, 0.)/uPush.w, 0.), e = min(.26, uPush.z*.5); return (uPush.z - e)*q*q*(.35 + .65*q) + e*smoothstep(1.1, 1.05, d); }\n`;
    return {
      rim: [PIECE, `in vec3 vN, vV; flat in vec4 fY; layout(location=0) out vec4 o; uniform vec4 uC; void main(){ float nv = dot(normalize(vN), normalize(vV)); if (nv > max(0., 3.*fwidth(nv))) discard; o = vec4(uC.x*fY.z, uC.yzw); }`],
      stack: [PIECE, LINES + LOD + `in vec3 vN, vV; in vec4 vP; flat in vec4 fX, fY; flat in float fC; layout(location=0) out vec4 o; uniform float uLw, uDpr; uniform vec3 uSun; const float T = ${T};
void main(){ float k, G = 5.*uDpr, h = fX.x, e = (.7 + 1.5*fY.w)*uDpr;
  if (fC > .5) {      // the face of a coin: waves inside two rings
    float s = fX.y*2.4, r = length(vP.xy), f = fwidth(r); vec2 q = vec2(cos(s)*vP.x - sin(s)*vP.y, sin(s)*vP.x + cos(s)*vP.y);
    k = lines((q.y + .035*sin(q.x*9. + 1.))/.155 + .5, uLw, G)*smoothstep(.65, .6, r); k = max(k, max(at0(r - .84, uLw*1.2)*smoothstep(3., 6., .14*uDpr/f/uDpr), at0(r - .7, uLw)*smoothstep(5., 9., .14/f))); k = max(k, at0(r - 1., e));
  } else {            // the side: a line where two coins meet, a milled edge up close
    float v = (vP.z - fX.z)/T, u = fract(v), lw = uLw*(1.05 - .4*dot(normalize(vN), uSun)); k = max(lines(v, lw, G), at0(vP.z - h + T, uLw))*step(abs(normalize(cross(dFdx(vV), dFdy(vV))).y), .8);      // none on the ledges
    k = max(k, iso(vP.w*56., uLw*.9)*smoothstep(.2, .3, u)*smoothstep(.8, .7, u)*smoothstep(.09, .05, fwidth(v))); k = max(k, at0(vP.z - h, e)); }
  o = vec4(k*fY.z, 1., 0., 1.); }`],
      ground: [`uniform mat4 uVP; uniform vec3 uEye; out vec2 vW; void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1)*2. - 1.; vW = uEye.xz + q*590.; gl_Position = uVP*vec4(vW.x, 0., vW.y, 1.); }`,
        LINES + LOD + `in vec2 vW; layout(location=0) out vec4 o; uniform sampler2D uMap; uniform vec3 uEye; uniform float uSize, uCity, uRev, uFlow, uInk, uLw, uDpr; uniform vec4 uTap[8];
float bic(vec2 p){ vec2 z = vec2(textureSize(uMap, 0)); p = p*z - .5; vec2 i = floor(p), f = p - i, w0 = (1. - f)*(1. - f)*(1. - f)/6., w1 = (4. - 6.*f*f + 3.*f*f*f)/6., w3 = f*f*f/6., w2 = 1. - w0 - w1 - w3, g0 = w0 + w1, g1 = w2 + w3, a = (i - .5 + w1/g0)/z, b = (i + 1.5 + w3/g1)/z; return g0.y*(g0.x*texture(uMap, vec2(a.x, a.y)).r + g1.x*texture(uMap, vec2(b.x, a.y)).r) + g1.y*(g0.x*texture(uMap, vec2(a.x, b.y)).r + g1.x*texture(uMap, b).r); }
void main(){ vec2 p = vW; float r = length(p), D = distance(p, uEye.xz), land = sin(p.x*.53 + 1.3)*cos(p.y*.47 - .6)*.85 + sin(p.x*.21 - p.y*.33 + 2.)*.8, F = mix(bic(clamp(p/uSize*.5 + .5, 0., 1.)), r - 16.6, smoothstep(uSize*.8, uSize*.98, max(abs(p.x), abs(p.y)))) + land*smoothstep(17., 27., r), v = mix(r - 1. + land*smoothstep(.9, 5., r), F, smoothstep(uCity, uCity - 6., r))*2.6 - uFlow;
  for (int i = 0; i < 8; i++) { vec4 q = uTap[i]; if (q.w == 0.) continue; float x = distance(p, q.xy) - 1. - 15.*q.z; v += q.w*exp(-2.2*q.z)*exp(-x*x*.7); }
  o = vec4(lines(v, uLw, 7.*uDpr)*smoothstep(uRev, uRev*.6, r)*exp(-max(D - 10., 0.)*.02)*uInk, 1., 0., 1.); }`],
      hoop: [GROW + SKIN + `layout(location=0) in vec2 aQ; uniform vec4 uHoop; uniform float uW, uZ; out float vA; out vec2 vQ;
float hump(float x){ return uPulse.w*exp(-x*x/uPulse.z); }
void main(){ float a = aQ.x*6.2831853, b = aQ.y*6.2831853, g = abs(mod(a - uPulse.x + 3.14159265, 6.2831853) - 3.14159265); vec2 d = vec2(sin(a), cos(a)), p = uHoop.xz + uHoop.w*d; vec3 w = vec3(p.x, uHoop.y + skin(p) + uTwang.x*sin(uTwang.y*a + uTwang.z) + (uPulse.w > 0. ? hump(g - uPulse.y) + hump(g + uPulse.y) : 0.), p.y); vA = a; vQ = p; gl_Position = grow(w, vec3(d.x, 0., d.y)*cos(b) + vec3(0., 1., 0.)*sin(b), uW*.5, uZ); }`,
        `in float vA; in vec2 vQ; layout(location=0) out vec4 o; uniform vec4 uC; uniform float uDraw, uFrom, uIn; void main(){ float a = abs(mod(vA - uFrom + 3.14159265, 6.2831853) - 3.14159265); if (a > uDraw*3.1416 || length(vQ) > uIn) discard; o = uC; }`],
      hill: [GROW + SKIN + `layout(location=0) in vec2 aQ; uniform vec4 uHoop; uniform float uW, uZ; out vec3 vW, vN, vV; void main(){ float a = aQ.x*6.2831853, r = aQ.y < .1 ? aQ.y*10.4 : aQ.y < .2 ? 1.04 + (aQ.y - .1)*.8 : 1.12 + (aQ.y - .2)/.8*uPush.w; vec2 n = vec2(sin(a), cos(a)), p = uPush.xy + n*r; float s = r > 1.045 ? (skin(p - n*.005) - skin(p + n*.005))/.01 : 0.; vW = vec3(p.x, uHoop.y + skin(p), p.y); vN = normalize(vec3(n.x*s, 1., n.y*s)); vV = uEye - vW; gl_Position = uW > 0. ? grow(vW, side(vW, vN), uW, uZ) : uVP*vec4(vW, 1.); }`,
        LINES + LOD + `in vec3 vW, vN, vV; layout(location=0) out vec4 o; uniform vec4 uC, uPush, uHoop; uniform float uLw, uDpr, uInk, uW; void main(){ float h = vW.y - uHoop.y, nv = dot(normalize(vN), normalize(vV)); if (h < .11 || length(vW.xz) > uHoop.w || (uW > 0. && nv > max(0., 3.*fwidth(nv)))) discard; if (uW > 0.) { o = uC; return; }
  float d = distance(vW.xz, uPush.xy); o = vec4(max(lines(sqrt(h)*5.6, uLw*1.1, 4.*uDpr)*step(1.09, d), max(at0(d - 1.05, uLw*1.7), max(at0(d - .86, uLw*1.2), at0(d - .72, uLw))*step(d, 1.)))*uInk, 1., 0., 1.); }`],
    };
  };

  const make = ({ gl, P, buf, vao, attr }) => {
    const inst = gl.createBuffer(), ST = 80;
    // a sleeve of rings: the top coin first, then the lower face and coin after coin up the side, so that a low stack needs only the first part. [radius, coin, end, out, up, face]
    const sleeve = (K, S) => {
      const R = [[1, -1, 0, 1, 0, 0], [1, -1, 1, 1, 0, 0], [1, -1, 1, .7, .7, 0], [1, -1, 1, 0, 1, 1], [0, -1, 1, 0, 1, 1], [0, 0, 0, 0, -1, 1], [1, 0, 0, 0, -1, 1], [1, 0, 0, .7, -.7, 0], [1, 0, 0, 1, 0, 0]], V = [], I = [];
      for (let k = 0; k < K; k++) { if (k) R.push([1, k, 0, 1, 0, 0]); R.push([1, k, 1, 1, 0, 0]); }
      for (const [r, k, e, o, u, f] of R) for (let i = 0; i <= S; i++) { const a = i / S * 2 * PI; V.push(cos(a), sin(a), o, u, r, k, e, i / S, f); }
      // two lists: every strip for the surface; for the outlines the ledges between coins stay out
      const strip = (j) => { for (let i = 0; i < S; i++) { const a = j * (S + 1) + i; I.push(a, a + S + 2, a + 1, a, a + S + 1, a + S + 2); } }, n = R.length - 1; for (let j = 0; j < n; j++) strip(j); for (let j = 0; j < n; j++) if (j < 9 || j % 2 === 0) strip(j);
      const va = vao(() => { buf(new Float32Array(V)); attr(0, 4, 36, 0); attr(1, 4, 36, 16); attr(2, 1, 36, 32); gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (let k = 0; k < 5; k++) attr(3 + k, 4, ST, k * 16, 1); buf(new Uint16Array(I), gl.ELEMENT_ARRAY_BUFFER); });
      return { va, draw: (coins, many, rim) => gl.drawElementsInstanced(gl.TRIANGLES, (7 + min(K, coins) * (rim ? 1 : 2) + (rim ? 1 : 0)) * S * 6, gl.UNSIGNED_SHORT, rim ? n * S * 12 : 0, many) };
    };
    const fluted = sleeve(98, 44), plain = sleeve(1, 30);
    const sheet = (nx, ny) => { const v = [], ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(i / nx, j / ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); } return { va: vao(() => { buf(new Float32Array(v)); attr(0, 2, 8, 0); buf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER); }), n: ix.length }; };
    const tube = sheet(600, 6), thin = sheet(180, 4), cone = sheet(72, 56);
    let tex = null, held = null;
    const upload = (m) => { held = m; tex ||= gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, m.n, m.n, 0, gl.RED, gl.FLOAT, m.d); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
    return (st, { h, dpr, c, k, lw, halo, common }) => {
      const line = (k.line ?? 1.3) * dpr;
      // stacks and loose coins, nearest first; up close every coin is its own, further off a stack is a plain drum with lines
      const px = c.f * h / 2, near = [], wide = [], close = k.fine ?? 8.5; let top = 0;
      for (const q of st.stacks || []) {
        if (q.h <= 0) continue; const ex = q.x - c.eye[0], ey = min(q.h, max(0, c.eye[1])) - c.eye[1], ez = q.z - c.eye[2], flat = hypot(ex, ez), d = hypot(ex, ey, ez), s = q.sway || [0, 0];
        const row = [q.r, 0, 0, q.x, 0, 1, 0, 0, 0, 0, q.r, q.z, q.h, q.seed || 0, q.rattle || 0, (q.lift ? 1 : 0) + min(.999, max(0, (close - flat) / 2.5)), s[0], s[1], q.ink ?? 1, min(1, max(.3, q.r * px / max(d, 1) / 26))];
        if (flat < close) { near.push([flat, row]); top = max(top, q.h); } else wide.push([flat, row]);
      }
      for (const q of st.coins || []) { const m = q.M, d = hypot(m[12] - c.eye[0], m[13] - c.eye[1], m[14] - c.eye[2]); wide.push([d, [m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14], T, q.seed ?? -1, 0, .999, 0, 0, q.ink ?? 1, min(1, max(.3, px / max(d, 1) / 26))]]); }
      // coin by coin only near the height of the eye; the rest of a tower is one drum with lines
      const from = max(0, Math.floor((c.eye[1] - 7.5) / T)), last = max(1, Math.ceil(min(top, c.eye[1] + 12) / T) + 1 - from);
      for (const [L, g, fine] of [[near, fluted, true], [wide, plain, false]]) {
        if (!L.length) continue; L.sort((a, b) => a[0] - b[0]); const d = new Float32Array(L.length * 20), n = fine ? min(98, last) : 1; L.forEach(([, r], i) => d.set(r, i * 20));
        gl.bindVertexArray(g.va); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); const draw = (rim) => g.draw(n, L.length, rim), set = (u) => { common(u); gl.uniform1i(u.uFine, fine ? 1 : 0); gl.uniform1f(u.uFrom, fine ? from : 0); gl.uniform1f(u.uLast, n - 1); };
        let u = P.rim.u; gl.useProgram(P.rim.p); set(u); gl.uniform1f(u.uZ, -1.2 * dpr); gl.uniform1f(u.uW, halo); gl.uniform4f(u.uC, 0, 1, 0, 1); draw(true); gl.uniform1f(u.uZ, .8 * dpr); gl.uniform1f(u.uW, lw); gl.uniform4f(u.uC, 1, 1, 0, 1); draw(true);
        u = P.stack.u; gl.useProgram(P.stack.p); set(u); gl.uniform1f(u.uW, 0); gl.uniform1f(u.uLw, line); gl.uniform1f(u.uDpr, dpr); gl.uniform3fv(u.uSun, k.sun || [-.5, .7, .5]); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); draw(); gl.disable(gl.CULL_FACE);
      }
      if (st.ground && st.ground.ink > 0) {
        const u = P.ground.u, q = st.ground, taps = new Float32Array(32); (q.taps || []).slice(-8).forEach((v, i) => taps.set(v, i * 4)); gl.useProgram(P.ground.p); common(u); gl.activeTexture(gl.TEXTURE2); if (held !== q.map) upload(q.map); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uMap, 2); gl.uniform1f(u.uSize, q.map.size);
        gl.uniform1f(u.uCity, q.city ?? 1e4); gl.uniform1f(u.uRev, q.reveal ?? 1e4); gl.uniform1f(u.uFlow, q.flow ?? 0); gl.uniform1f(u.uInk, q.ink); gl.uniform1f(u.uLw, line); gl.uniform1f(u.uDpr, dpr); gl.uniform4fv(u.uTap, taps); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (st.lid && st.lid.ink > 0) {
        const q = st.lid, push = q.push && q.push[2] > .01 ? q.push : [0, 0, 0, 1], pulse = q.pulse || [0, 0, 1, 0], shape = (u, x, y, z, r) => { common(u); gl.uniform4f(u.uHoop, x, y, z, r); gl.uniform4f(u.uPush, push[0], push[1], push[2], push[3] || 4); };
        if (push[2] > .01) {
          const u = P.hill.u; gl.useProgram(P.hill.p); shape(u, 0, q.y, 0, q.r); gl.uniform1f(u.uLw, line); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uInk, q.ink); gl.bindVertexArray(cone.va); const draw = () => gl.drawElements(gl.TRIANGLES, cone.n, gl.UNSIGNED_SHORT, 0);
          gl.uniform1f(u.uZ, -1.2 * dpr); gl.uniform1f(u.uW, halo); gl.uniform4f(u.uC, 0, 1, 0, 1); draw(); gl.uniform1f(u.uZ, .8 * dpr); gl.uniform1f(u.uW, lw); gl.uniform4f(u.uC, q.ink, 1, 0, 1); draw(); gl.uniform1f(u.uW, 0); draw();
        }
        const u = P.hoop.u; gl.useProgram(P.hoop.p);
        const ring = (x, z, r, w, ink, y, tw, inside, part, from) => { shape(u, x, y, z, r); const own = inside > 1e3, g = own ? tube : thin; gl.bindVertexArray(g.va); if (!own || pulse[3] > 0) gl.uniform4f(u.uPush, 0, 0, 0, 1); gl.uniform4f(u.uPulse, ...(own ? pulse : [0, 0, 1, 0])); gl.uniform3f(u.uTwang, ...tw); gl.uniform1f(u.uIn, inside); gl.uniform1f(u.uDraw, part); gl.uniform1f(u.uFrom, from); const draw = () => gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0);
          gl.depthMask(false); gl.uniform1f(u.uZ, 5 * dpr); gl.uniform1f(u.uW, w + (k.gap ?? 9) * dpr); gl.uniform4f(u.uC, 0, 1, 0, 1); draw(); gl.depthMask(true); gl.uniform1f(u.uZ, 6 * dpr); gl.uniform1f(u.uW, w); gl.uniform4f(u.uC, ink, 1, 0, 1); draw(); };
        for (const [x, z, r, ink] of q.rings || []) if (ink > .02 && r > .05) ring(x, z, r, lw * 1.35 * ink, 1, q.y, [0, 0, 0], q.r, 1, 0);
        ring(0, 0, q.r, lw * (q.w ?? 2), q.ink, q.y, q.twang || [0, 0, 0], 1e4, q.draw ?? 1, q.from ?? 0);
      }
    };
  };
  return { T, jig, map, src, make };
})();
