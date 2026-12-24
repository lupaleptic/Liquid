/* Coins and a line that gives like a string, for scenes that name the "coins" kit.
     state.stacks [{ M, n, id, seed, sunk, ink }]     n coins on top of each other (thickness LQ3.kit.coins.T), each a little off centre: radius 1, axis along y, standing on their
                                                      lower face. A loose coin is a stack of one; id says which coin of a stack it will be, so nothing jumps when it lands.
                                                      sunk: whatever is below y = 0 has gone into the surface (upright stacks only)
     state.line   { y, w, ink, span, gap, near, bend: (x) => rise }      a bold line right across the frame, open in the middle as far as gap on either side;
                                                      near: in front of whatever is that much closer to the eye */
LQ3.kit.coins = (() => {
  const T = .23, KNOTS = 65, { sin, cos, PI, max } = Math;

  const src = ({ LINES, GROW }) => {
    // coins on coins; the top one comes first, so that a loose coin is just the start of the same mesh
    const PIECE = GROW + `layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in float aC; layout(location=3) in vec4 i0; layout(location=4) in vec4 i1; layout(location=5) in vec4 i2; layout(location=6) in vec4 iX; layout(location=7) in float iD;
const float T = ${T}; out vec3 vN, vV; out vec4 vP; flat out vec3 fX; flat out float fC;
vec2 jig(float k, float s){ return vec2(sin(k*2.1 + s), cos(k*3.7 + s*1.7))*(.5 + .5*sin(k*5.3 + s*2.9)); }
void main(){ float top = iX.x - 1., k = aB.y < 0. ? top : min(aB.y, top), y = (aB.y < 0. ? top + aB.z : min(aB.y + aB.z, top))*T, id = iX.z + (iD > .5 ? clamp(floor(-i1.w/T), k, top) : k); vec2 j = jig(id, iX.y)*.06;
  mat4x3 M = transpose(mat3x4(i0, i1, i2)); vec3 w = M*vec4(aB.x*aA.x + j.x, y, aB.x*aA.y + j.y, 1.); if (iD > .5 && w.y < 0.) { y -= w.y; w.y = 0.; } vN = normalize(mat3(M)*vec3(aA.z*aA.x, aA.w, aA.z*aA.y));
  vV = uEye - w; vP = vec4(aB.x*aA.xy, y, aB.w); fX = vec3(iX.x*T, iX.y + id*1.7, iX.w); fC = aC; gl_Position = uW > 0. ? grow(w, side(w, vN)) : uVP*vec4(w, 1.); }`;
    return {
      rim: [PIECE, `in vec3 vN, vV; flat in vec3 fX; layout(location=0) out vec4 o; uniform vec4 uC; void main(){ float nv = dot(normalize(vN), normalize(vV)); if (nv > max(0., 3.*fwidth(nv))) discard; o = vec4(uC.x*fX.z, uC.yzw); }`],
      coin: [PIECE, LINES + `in vec3 vN, vV; in vec4 vP; flat in vec3 fX; flat in float fC; layout(location=0) out vec4 o; uniform float uLw, uDpr; const float T = ${T};
void main(){ float k = 0., e = 2.2*uDpr;
  if (fC > .5) {      // the face: waves inside two rings
    float s = fX.y*2.4, r = length(vP.xy), f = fwidth(r); vec2 q = vec2(cos(s)*vP.x - sin(s)*vP.y, sin(s)*vP.x + cos(s)*vP.y);
    k = iso((q.y + .035*sin(q.x*9. + 1.))/.155 + .5, uLw)*smoothstep(.65, .6, r); k = max(k, max(at0(r - .84, uLw*1.2)*smoothstep(3., 6., .14/f), at0(r - .7, uLw)*smoothstep(5., 9., .14/f))); k = max(k, at0(r - 1., e));
  } else {            // the side: a line where two coins meet and a milled edge; none on the ledges between coins
    float v = vP.z/T, u = fract(v); k = max(iso(v, uLw*1.25), iso(vP.w*52., uLw)*smoothstep(.2, .28, u)*smoothstep(.8, .72, u)*smoothstep(.09, .05, fwidth(v)));
    k *= step(abs(normalize(cross(dFdx(vV), dFdy(vV))).y), .8); k = max(k, at0(vP.z - fX.x, e)); }
  o = vec4(k*fX.z, 1., 0., 1.); }`],
      // one half and its mirror image; aQ.x runs along it, below 0 is the round end
      line: [GROW + `layout(location=0) in vec2 aQ; uniform float uY[${KNOTS}], uX, uH, uUp, uGap, uNear;
float at(float u){ u = clamp(u, 0., 1.)*${KNOTS - 1}.; int i = min(int(u), ${KNOTS - 2}); float f = u - float(i), a = uY[max(i - 1, 0)], b = uY[i], c = uY[i + 1], d = uY[min(i + 2, ${KNOTS - 1})]; return b + .5*f*(c - a + f*(2.*a - 5.*b + 4.*c - d + f*(3.*(b - c) + d - a))); }
void main(){ float s = gl_InstanceID == 0 ? 1. : -1., x = s*mix(uGap, uX, max(aQ.x, 0.)), u = x/uX*.5 + .5, e = .002, b = aQ.y*6.2831853, c = max(-aQ.x, 0.)*1.5707963;
  vec3 n = normalize(vec3((at(u - e) - at(u + e))/(4.*e*uX), 1., 0.)); vec3 w = vec3(x, uH + at(u), 0.); gl_Position = grow(w + normalize(uEye - w)*uNear, n*uUp + (n*cos(b) + vec3(0., 0., sin(b)))*cos(c) + s*vec3(-n.y, n.x, 0.)*sin(c)); }`,
        `layout(location=0) out vec4 o; uniform vec4 uC; void main(){ o = uC; }`],
    };
  };

  const make = ({ gl, P, buf, vao, attr }) => {
    const ROW = 68, K = 12, S = 96, inst = gl.createBuffer();
    // rings of points: the top coin, then the lower face and coin after coin up the side. [radius, coin, end, out, up, face]
    const R = [[1, -1, 0, 1, 0, 0], [1, -1, 1, 1, 0, 0], [1, -1, 1, .7, .7, 0], [1, -1, 1, 0, 1, 1], [0, -1, 1, 0, 1, 1], [0, 0, 0, 0, -1, 1], [1, 0, 0, 0, -1, 1], [1, 0, 0, .7, -.7, 0], [1, 0, 0, 1, 0, 0]], V = [], I = [];
    for (let k = 0; k < K; k++) { if (k) R.push([1, k, 0, 1, 0, 0]); R.push([1, k, 1, 1, 0, 0]); }
    for (const [r, k, e, o, u, f] of R) for (let i = 0; i <= S; i++) { const a = i / S * 2 * PI; V.push(cos(a), sin(a), o, u, r, k, e, i / S, f); }
    // two lists: every strip for the surface; the outlines leave out the ledges between coins
    const strips = R.length - 1, strip = (j) => { for (let i = 0; i < S; i++) { const a = j * (S + 1) + i; I.push(a, a + S + 2, a + 1, a, a + S + 1, a + S + 2); } };
    for (let j = 0; j < strips; j++) strip(j); for (let j = 0; j < strips; j++) if (j < 9 || j % 2 === 0) strip(j);
    const body = vao(() => { buf(new Float32Array(V)); attr(0, 4, 36, 0); attr(1, 4, 36, 16); attr(2, 1, 36, 32); gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (let k = 0; k < 4; k++) attr(3 + k, 4, ROW, k * 16, 1); attr(7, 1, ROW, 64, 1); buf(new Uint16Array(I), gl.ELEMENT_ARRAY_BUFFER); });
    const NC = 6, NX = 200, NB = 10, q = [], ix = []; for (let j = 0; j <= NB; j++) for (let i = 0; i <= NX; i++) q.push(i < NC ? i / NC - 1 : (i - NC) / (NX - NC), j / NB); for (let j = 0; j < NB; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i; ix.push(a, a + 1, a + NX + 2, a, a + NX + 2, a + NX + 1); }
    const wire = vao(() => { buf(new Float32Array(q)); attr(0, 2, 8, 0); buf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER); }), Y = new Float32Array(KNOTS);

    return (st, { dpr, k, lw, halo, common }) => {
      const thin = (k.line ?? 1.3) * dpr, L = (st.stacks || []).filter((s) => s.n > 0); let u;
      if (L.length) {
        const d = new Float32Array(L.length * ROW / 4), n = max(...L.map((s) => s.n)); L.forEach(({ M: m, n, id = 0, seed = 0, sunk, ink = 1 }, i) => d.set([m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14], n, seed, id, ink, sunk ? 1 : 0], i * ROW / 4));
        const draw = (rim) => gl.drawElementsInstanced(gl.TRIANGLES, (8 + n * (rim ? 1 : 2)) * S * 6, gl.UNSIGNED_SHORT, rim ? strips * S * 12 : 0, L.length);
        gl.bindVertexArray(body); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
        u = P.rim.u; gl.useProgram(P.rim.p); common(u); gl.uniform1f(u.uZ, -1.2 * dpr); gl.uniform1f(u.uW, halo); gl.uniform4f(u.uC, 0, 1, 0, 1); draw(true); gl.uniform1f(u.uZ, .8 * dpr); gl.uniform1f(u.uW, lw); gl.uniform4f(u.uC, 1, 1, 0, 1); draw(true);
        u = P.coin.u; gl.useProgram(P.coin.p); common(u); gl.uniform1f(u.uW, 0); gl.uniform1f(u.uLw, thin); gl.uniform1f(u.uDpr, dpr); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); draw(); gl.disable(gl.CULL_FACE);
      }
      const l = st.line; if (l && l.ink > 0) {
        const w = lw * l.w / 2, gap = w + (k.gap ?? 8) * dpr; for (let i = 0; i < KNOTS; i++) Y[i] = l.bend ? l.bend((i / (KNOTS - 1) * 2 - 1) * l.span) : 0;
        u = P.line.u; gl.useProgram(P.line.p); common(u); gl.uniform1fv(u.uY, Y); gl.uniform1f(u.uX, l.span); gl.uniform1f(u.uH, l.y); gl.uniform1f(u.uGap, l.gap || 0); gl.bindVertexArray(wire); const draw = () => gl.drawElementsInstanced(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0, 2);
        gl.depthMask(false); gl.uniform1f(u.uZ, 0); gl.uniform1f(u.uNear, -1.2); gl.uniform1f(u.uW, gap); gl.uniform1f(u.uUp, w / gap); gl.uniform4f(u.uC, 0, 1, 0, 1); draw(); gl.depthMask(true); gl.uniform1f(u.uNear, l.near || 0); gl.uniform1f(u.uW, w); gl.uniform1f(u.uUp, 1); gl.uniform4f(u.uC, l.ink, 1, 0, 1); draw();
      }
    };
  };
  return { T, src, make };
})();
