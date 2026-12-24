/* The hand and the banknotes, for scenes that name the "hand" kit.
     state.hand { M, pose, hairs }   state.notes [{ M, wave, bend, look }] */
(() => {
  const { M, V, RAD } = LQ3, { sub, mul: mulS, dot, cross, norm } = V;
  // ---------- the hand: a right hand in cm, wrist at the origin, x → thumb side, y → fingertips, z → palm side ----------
  const FING = [
    { r: [2.72, 8.6, .05], l: [4.15, 2.6, 1.7], a: 4, s: 1 },        // index
    { r: [.74, 9.05, -.22], l: [4.6, 2.95, 1.8], a: 0, s: 1.04 },    // middle
    { r: [-1.24, 8.6, -.08], l: [4.2, 2.75, 1.75], a: -5, s: .99 },  // ring
    { r: [-3.02, 7.6, .3], l: [3.3, 2.1, 1.5], a: -12, s: .87 },     // little
  ];
  const TH = { o: [2.05, 1.9, 1.05], dir: [.6, .74, .32], pad: [-.62, .22, .75], l: [4.05, 3.05, 1.95] };
  // bones: 0 palm, 1–12 fingers (proximal, middle, distal), 13–15 thumb (metacarpal, proximal, distal), 16 forearm
  function bones(pose) {
    const B = [M.id()];
    FING.forEach((F, k) => {
      const [m, p, d, s] = pose.f[k];
      let A = M.chain(M.t(...F.r), M.rz(-(F.a + s) * RAD), M.rx(m * RAD)); B.push(A);
      A = M.chain(A, M.t(0, F.l[0], 0), M.rx(p * RAD)); B.push(A);
      A = M.chain(A, M.t(0, F.l[1], 0), M.rx(d * RAD)); B.push(A);
    });
    const y = norm(TH.dir), z = norm(sub(TH.pad, mulS(y, dot(TH.pad, y)))), x = cross(y, z), [fl, ab, tw, m, ip] = pose.t;
    let A = M.chain(M.basis(x, y, z, TH.o), M.rz(-ab * RAD), M.rx(fl * RAD), M.ry(tw * RAD)); B.push(A);
    A = M.chain(A, M.t(0, TH.l[0], 0), M.rx(m * RAD)); B.push(A);
    A = M.chain(A, M.t(0, TH.l[1], 0), M.rx(ip * RAD)); B.push(A);
    const [wf, wd, wt] = pose.w || [0, 0, 0];                                      // the wrist: the forearm turns the other way
    B.push(M.chain(M.ry(-wt * RAD), M.rz(wd * RAD), M.rx(-wf * RAD)));
    return B;
  }
  // the flesh: round cones [bone a, point a, radius a, bone b, point b, radius b, blend]
  const PALM = [
    [0, [1.25, 1.9, .05], 1.5, 0, [2.55, 8.2, .05], 1.2, 0], [0, [.45, 1.9, -.12], 1.5, 0, [.72, 8.65, -.18], 1.24, 1],
    [0, [-.42, 1.9, -.08], 1.45, 0, [-1.2, 8.2, -.05], 1.17, 1], [0, [-1.15, 2, .1], 1.4, 0, [-2.88, 7.2, .3], 1.05, 1],
    [0, [-1.7, 2.3, .85], 1.3, 0, [-2.6, 5.8, .95], 1.1, 1.2],                      // heel of the hand
    [13, [0, .1, 0], 1.6, 13, [0, 3.9, 0], 1.22, 1.3],                              // ball of the thumb
    [13, [-.1, 2.9, -.1], .8, 0, [2.2, 6.2, .1], .95, 1.5],                         // web of the thumb
    [0, [.95, .9, 0], 1.72, 16, [1.25, -14, 0], 2.55, 1.5], [0, [-.95, .9, 0], 1.65, 16, [-1.25, -14, 0], 2.5, 1.2],
    [16, [-1.75, -1.1, -.85], .82, 16, [-1.7, -1.7, -.85], .8, 1.1],                // wrist bone
  ];
  const DIG = [];
  FING.forEach((F, k) => { const b = 1 + 3 * k, s = F.s, L = F.l; DIG.push([[b, [0, 0, 0], 1.12 * s, b, [0, L[0], 0], 1 * s, .75], [b + 1, [0, 0, 0], 1 * s, b + 1, [0, L[1], 0], .89 * s, .16], [b + 2, [0, 0, 0], .89 * s, b + 2, [0, L[2], 0], .78 * s, .14], [b + 2, [0, L[2] * .3, .16], .74 * s, b + 2, [0, L[2] * .92, .16], .73 * s, .3]]); });
  { const L = TH.l; DIG.push([[14, [0, 0, 0], 1.2, 14, [0, L[1], 0], 1.03, .8], [15, [0, 0, 0], 1.05, 15, [0, L[2], 0], .9, .2], [15, [0, L[2] * .2, .18], .92, 15, [0, L[2] * .9, .2], .84, .35], [15, [0, L[2] * .2, .18], .92, 15, [0, L[2] * .9, .2], .84, .35]]); }
  for (let k = 0; k < 3; k++) PALM.push([1 + 3 * k, [0, 1.2, .05], .66, 4 + 3 * k, [0, k === 2 ? .95 : 1.2, .05], .62, .95]);
  const PN = PALM.length, PRIMS = [...PALM, ...DIG.flat()], NP = PRIMS.length;
  const posed = (B) => PRIMS.map((q) => [...M.p(B[q[0]], q[1]), q[2], ...M.p(B[q[3]], q[4]), q[5], q[6]]);
  const cone = (x, y, z, q) => {
    const bx = q[4] - q[0], by = q[5] - q[1], bz = q[6] - q[2], l2 = bx * bx + by * by + bz * bz, rr = q[3] - q[7], a2 = l2 - rr * rr, il = 1 / l2, px = x - q[0], py = y - q[1], pz = z - q[2];
    const Y = px * bx + py * by + pz * bz, Z = Y - l2, ex = px * l2 - bx * Y, ey = py * l2 - by * Y, ez = pz * l2 - bz * Y, x2 = ex * ex + ey * ey + ez * ez, y2 = Y * Y * l2, z2 = Z * Z * l2, k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(Z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il - q[7];
    if (Math.sign(Y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il - q[3];
    return (Math.sqrt(x2 * a2 * il) + Y * rr) * il - q[3];
  };
  const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
  const REST = { f: [[4, 6, 4, 11], [4, 6, 4, 2.5], [4, 6, 4, -7], [4, 6, 4, -15]], t: [-4, 8, 0, 4, 4], w: [0, 0, 0] };

  // mesh the resting hand with surface nets; each vertex remembers its two bones, its weight, which flesh it belongs to
  // and how far along the arm and finger it sits (the contour coordinate)
  function buildHand() {
    const B0 = bones(REST), P = posed(B0), IB = B0.map(M.inv), C = .3, lo = [9, 9, 9], hi = [-9, -9, -9], n = [0, 0, 0];
    for (const q of P) for (const [o, r] of [[0, 3], [4, 7]]) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], q[o + c] - q[r]); hi[c] = Math.max(hi[c], q[o + c] + q[r]); }
    lo[1] = -13; for (let c = 0; c < 3; c++) { lo[c] -= 2 * C; n[c] = Math.ceil((hi[c] - lo[c]) / C) + 3; }
    const all = P.map((_, i) => i), at = (x, y, z, i) => cone(x, y, z, P[i]);
    const palmF = (x, y, z, on = all) => { let d = 1e9; for (const i of on) if (i < PN) d = smin(d, at(x, y, z, i), P[i][8]); return d; };
    const digF = (x, y, z, k, on) => { let d = 1e9; const o = PN + 4 * k; if (!on) { for (let i = o; i < o + 4; i++) d = smin(d, at(x, y, z, i), P[i][8]); return d; } for (const i of on) if (i >= o && i < o + 4) d = smin(d, at(x, y, z, i), P[i][8]); return d; };
    const field = (x, y, z, on) => { let f = 1e9; for (let k = 0; k < 4; k++) f = smin(f, digF(x, y, z, k, on), .9); return smin(smin(palmF(x, y, z, on), f, .75), digF(x, y, z, 4, on), .8); };
    const nx = n[0], ny = n[1], nz = n[2], G = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => i + nx * (j + ny * k), BL = 6, R = BL * C * .9;
    for (let k = 0; k < nz; k += BL) for (let j = 0; j < ny; j += BL) for (let i = 0; i < nx; i += BL) {      // skip blocks the surface can't reach, and flesh that can't matter
      const x = lo[0] + (i + BL / 2) * C, y = lo[1] + (j + BL / 2) * C, z = lo[2] + (k + BL / 2) * C, ds = all.map((q) => at(x, y, z, q)), m = Math.min(...ds), far = m > R + 1, on = all.filter((q) => ds[q] < m + 2 * R + 1.6);
      if (far) continue; const deep = m < -R - .2;
      for (let c = k; c < Math.min(nz, k + BL); c++) for (let b = j; b < Math.min(ny, j + BL); b++) for (let a = i; a < Math.min(nx, i + BL); a++) G[id(a, b, c)] = deep ? -9 : field(lo[0] + a * C, lo[1] + b * C, lo[2] + c * C, on);
    }
    const vi = new Int32Array(nx * ny * nz).fill(-1), V = [], I = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const g = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => G[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]); let s = 0; for (const v of g) if (v < 0) s++;
      if (s === 0 || s === 8) continue;
      let x = 0, y = 0, z = 0, m = 0; for (const [a, b] of E) if ((g[a] < 0) !== (g[b] < 0)) { const t = g[a] / (g[a] - g[b]); x += (a & 1) + t * ((b & 1) - (a & 1)); y += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); z += (a >> 2) + t * ((b >> 2) - (a >> 2)); m++; }
      vi[id(i, j, k)] = V.length; V.push([lo[0] + (i + x / m) * C, lo[1] + (j + y / m) * C, lo[2] + (k + z / m) * C]);
    }
    const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (f) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const g = G[id(i, j, k)] < 0;
      if (g !== G[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], g);
      if (g !== G[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], g);
      if (g !== G[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], g);
    }
    // even the triangles out, then subdivide once (the shader puts every vertex back on the flesh)
    for (let it = 0; it < 4; it++) { const Q = V.map(() => [0, 0, 0, 0]); for (let i = 0; i < I.length; i += 3) for (let e = 0; e < 3; e++) { const q = Q[I[i + e]]; for (const o of [V[I[i + (e + 1) % 3]], V[I[i + (e + 2) % 3]]]) { q[0] += o[0]; q[1] += o[1]; q[2] += o[2]; q[3]++; } } V.forEach((v, i) => { const q = Q[i]; if (q[3] > 7) for (let c = 0; c < 3; c++) v[c] += .6 * (q[c] / q[3] - v[c]); }); }
    const mid = new Map(), J = [], mp = (a, b) => { const k = a < b ? a * 65536 + b : b * 65536 + a; let m = mid.get(k); if (m === undefined) { m = V.length; const p = V[a], q = V[b]; V.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]); mid.set(k, m); } return m; };
    for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], x = mp(a, b), y = mp(b, c), z = mp(c, a); J.push(a, x, z, b, y, x, c, z, y, x, y, z); }
    const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    const NV = V.length, ST = 12, data = new Float32Array(NV * ST);
    V.forEach((v, i) => {
      const [x, y, z] = v, dp = palmF(x, y, z), T = [], D = []; let best = -1, un = 1, us = 0, ud = 0;
      for (let k = 0; k < 5; k++) {
        const t = T[k] = M.p(IB[k < 4 ? 1 + 3 * k : 14], v)[1], d = D[k] = digF(x, y, z, k), e = Math.max(0, d) / (k < 4 ? .8 : 1.7), u = (k < 4 ? ss(-2.2, 1.6, t) : ss(-3.6, .9, t)) * Math.exp(-e * e);
        un *= 1 - u; us += u; ud += u * ((k < 4 ? FING[k].r[1] : 6.1) + t - y); if (t > -1.4 && (best < 0 || d < D[best])) best = k;
      }
      // the contour coordinate: height up the arm, turning smoothly to run along each finger
      const s = y + (us > 1e-9 ? (1 - un) * ud / us : 0), dT = Math.min(cone(x, y, z, P[5]), D[4]), mT = 1 - ss(.05, 1.5, dT);
      let B = [0, 0, 0], w1 = 0, w2 = 0, c = 1, dig = 5;
      if (best >= 0 && best < 4 && D[best] < dp + 1.3 && T[best] > -1.3) {
        const k = best, b = 1 + 3 * k, L = FING[k].l, rj = .95 * FING[k].s, t = T[k], d2 = Math.min(...D.filter((_, j) => j !== k)); dig = k;
        if (t < L[0] / 2) { B = [0, b, 0]; w1 = ss(-.8, .9, t) * (t < .9 ? 1 - ss(.3, 1.3, D[k] - dp) : 1) * (1 - (1 - ss(0, .9, d2 - D[k])) * (1 - ss(.7, 2, t))); }      // the webs stay with the palm
        else if (t < L[0] + L[1] / 2) { B = [b, b + 1, 0]; w1 = ss(L[0] - rj, L[0] + rj, t); } else { B = [b + 1, b + 2, 0]; w1 = ss(L[0] + L[1] - rj * .85, L[0] + L[1] + rj * .85, t); }
        c = 1 - ss(2.5 * (k === 3 ? .8 : 1), 3.7 * (k === 3 ? .8 : 1), t);
      } else if (best === 4 && T[4] > TH.l[1] / 2) { B = [14, 15, 0]; w1 = ss(TH.l[1] - 1.05, TH.l[1] + 1.05, T[4]); dig = 4; c = 1 - ss(.8, 2, T[4]); }
      else {                                                                        // palm, ball of the thumb, wrist
        const f = 1 - ss(-1.8, 1.2, y), wt = ss(-.8, .9, T[4]); if (T[4] > .4) { dig = 4; c = 1 - ss(.8, 2, T[4]); }
        if (f > 0) { B = [0, 16, 13]; w1 = f; w2 = (1 - f) * mT; } else { B = [0, 13, 14]; w1 = mT * (1 - wt); w2 = mT * wt; }
      }
      // the pen lifts in the webs: how much a contour line has thinned out here
      const near = [0, 1, 2, 3].sort((a, b) => D[a] - D[b]), web = Math.max((1 - ss(.25, .95, D[near[1]])) * ss(.1, 1.1, Math.min(T[near[0]], T[near[1]])), (1 - ss(.1, .75, cone(x, y, z, P[6]))) * ss(-.7, .3, T[4]));
      data.set([x, y, z, ...B, dig, w1, w2, c, s, web], i * ST);
    });
    return { data, stride: ST * 4, index: new Uint32Array(J), count: NV };
  }
  let mesh = null; const hand = () => (mesh = mesh || buildHand());
  Object.assign(LQ3, { FING, TH, bones, posed, hand });

LQ3.kit.hand = {
  src: ({ LINES, GROW }) => ({
    // poses the hand: rough skinning first, then every vertex is pulled onto the exact flesh of the posed hand
    pose: [`layout(location=0) in vec3 aP; layout(location=1) in vec4 aB; layout(location=2) in vec3 aC;
uniform mat4 uB[17]; uniform vec4 uA[${NP}], uE[${NP}]; uniform float uK[${NP}], uWeb; out vec3 tP; out vec3 tN; out vec3 tM;
float cone(vec3 p, int i){ vec4 A = uA[i], E = uE[i]; vec3 ba = E.xyz - A.xyz; float l2 = dot(ba,ba), rr = A.w - E.w, a2 = l2 - rr*rr, il = 1./l2; vec3 pa = p - A.xyz; float y = dot(pa,ba), z = y - l2; vec3 q = pa*l2 - ba*y; float x2 = dot(q,q), y2 = y*y*l2, z2 = z*z*l2, k = sign(rr)*rr*rr*x2;
  if (sign(z)*a2*z2 > k) return sqrt(x2 + z2)*il - E.w; if (sign(y)*a2*y2 < k) return sqrt(x2 + y2)*il - A.w; return (sqrt(x2*a2*il) + y*rr)*il - A.w; }
float smn(float a, float b, float k){ float h = max(k - abs(a - b), 0.)/k; return min(a,b) - h*h*k*.25; }
float chain(vec3 p, int k){ int o = ${PN} + 4*k; float d = 1e9; for (int i = o; i < o + 4; i++) d = smn(d, cone(p, i), uK[i]); return d; }
float flesh(vec3 p){ float d = 1e9, f = 1e9; for (int i = 0; i < ${PN}; i++) d = smn(d, cone(p, i), uK[i]); for (int i = ${PN}; i < ${PN + 16}; i += 4) f = smn(f, cone(p, i), uWeb); return smn(smn(d, f, .75), cone(p, ${PN + 16}), .8); }
float F(vec3 p){ float c = aB.w > 4.5 ? 1. : aC.z, a = 0., b = 0.; if (c < 1.) a = chain(p, int(aB.w)); if (c > 0.) b = flesh(p); return mix(a, b, c); }
const vec3 D[10] = vec3[10](vec3(1,-1,-1), vec3(-1,-1,1), vec3(-1,1,-1), vec3(1,1,1), vec3(1,0,0), vec3(-1,0,0), vec3(0,1,0), vec3(0,-1,0), vec3(0,0,1), vec3(0,0,-1));
void main(){ vec4 q = vec4(aP, 1.); vec3 p = (uB[int(aB.x)]*q).xyz*(1. - aC.x - aC.y) + (uB[int(aB.y)]*q).xyz*aC.x + (uB[int(aB.z)]*q).xyz*aC.y, n = vec3(0., 0., 1.), m = n;
  // three steps onto the surface, then a wider look around for a smoothed normal that the contour lines bend with
  for (int it = 0; it < 4; it++) { bool wide = it == 3; if (wide && aC.z <= 0.) break; vec3 g = vec3(0.); float d = 0.;
    for (int j = 0; j < 6; j++) { if (!wide && j > 3) break; vec3 e = D[wide ? j + 4 : j]; float f = F(p + e*(wide ? .8 : .02)); g += e*f; d += f; }
    g = normalize(g); if (wide) m = normalize(mix(n, g, aC.z)); else { n = m = g; p -= g*clamp(d*.25, -.7, .7); } }
  tP = p; tN = n; tM = m; gl_Position = vec4(0.); }`, null, ["tP", "tN", "tM"]],
    hand: [GROW + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aS; layout(location=3) in vec3 aM; uniform mat4 uM; uniform vec3 uArm; out vec3 vN, vV, vM; out vec2 vS;
void main(){ vec3 w = (uM*vec4(aP,1.)).xyz, n = normalize(mat3(uM)*aN); float ext = min(0., aS.x + 13.)*90.; w += uArm*ext; vN = n; vM = mat3(uM)*aM; vV = uEye - w; vS = vec2(aS.x + ext, aS.y); gl_Position = uW > 0. ? grow(w, side(w, n)) : uVP*vec4(w, 1.); }`,
      LINES + `in vec3 vN, vV, vM; in vec2 vS; layout(location=0) out vec4 o; uniform vec4 uC; uniform float uMode, uFreq, uPh, uLw, uArc;
void main(){ float nv = dot(normalize(vN), normalize(vV)); if (uMode > .5) { if (nv > .3 || nv < -.8) discard; o = uC; return; } float lw = uLw*(1. - vS.y); o = vec4(iso((vS.x + uArc*dot(normalize(vM), normalize(vV)))*uFreq + uPh, lw)*smoothstep(0., .7, lw), 1., 0., 1.); }`],
    nail: [`layout(location=0) in vec3 aP; layout(location=1) in vec3 aQ; uniform mat4 uM, uVP, uB[17]; uniform vec3 uEye; out vec2 vQ; void main(){ vQ = aQ.xy; vec3 w = (uM*uB[int(aQ.z)]*vec4(aP, 1.)).xyz; gl_Position = uVP*vec4(w + normalize(uEye - w)*.12, 1.); }`,
      LINES + `in vec2 vQ; layout(location=0) out vec4 o; uniform float uLw; void main(){ float d = max(abs(vQ.x), abs(vQ.y)); vec2 f = fwidth(vQ); float e = min((1. - abs(vQ.x))/max(f.x, 1e-6), (1. - abs(vQ.y))/max(f.y, 1e-6)); o = vec4(1. - smoothstep(uLw - .5, uLw + .5, e), 1., 0., 1.); }`],
    hair: [`layout(location=0) in vec3 aP; layout(location=1) in vec4 aT; uniform mat4 uVP; uniform vec2 uR; uniform vec3 uEye; void main(){ vec3 w = aP + normalize(uEye - aP)*.4; vec4 c = uVP*vec4(w, 1.), e = uVP*vec4(w + aT.xyz, 1.); vec2 d = (e.xy/e.w - c.xy/c.w)*uR; d = normalize(d + 1e-6); c.xy += vec2(-d.y, d.x)*aT.w/uR*c.w; gl_Position = c; }`, `layout(location=0) out vec4 o; void main(){ o = vec4(1., 0., 0., 1.); }`],
    // a banknote: 15.6 × 6.8 cm, waving, bending and twisting; held notes only move at the free end
    note: [GROW + `layout(location=0) in vec4 aQ; layout(location=1) in float aS; layout(location=2) in vec4 i0; layout(location=3) in vec4 i1; layout(location=4) in vec4 i2; layout(location=5) in vec4 iW; layout(location=6) in vec4 iX; layout(location=7) in vec4 iY;
out vec2 vQ; out float vP; flat out vec4 vY; flat out float vS;
vec3 S(vec2 q){ float r = length(vec2(q.x + 6.9, q.y)), x = mix(q.x, r - 6.9, iX.w), g = clamp((x + 7.8)/15.6, 0., 1.), e = mix(1., g*sqrt(g), iX.w), b = mix(q.x/7.8, 2.*r/15.6, iX.w);      // held notes share one curved surface around the grip, so a fan never cuts into itself
  float z = e*iW.x*sin(iW.y*x + iW.z + iW.w*q.y*(1. - iX.w)) + iX.x*b*b*3.9, a = iX.y*b*e*(1. - iX.w); return vec3(q.x*(1. - .25*iW.x*iW.x*iW.y*iW.y*e), q.y*cos(a), z + q.y*sin(a)); }
void main(){ vec3 p = S(aQ.xy), du = S(aQ.xy + vec2(.02, 0.)) - p, dv = S(aQ.xy + vec2(0., .02)) - p, n = normalize(cross(du, dv)); mat4x3 T = transpose(mat3x4(i0, i1, i2)); mat3 R = mat3(T); vec3 w = T*vec4(p, 1.);
  vQ = aQ.xy; vY = iY; vS = aS; vec4 c = uVP*vec4(w, 1.); vP = uR.y/max(.1, c.w)*length(T[0]);
  if (uW > 0.) { vec3 o = vec3(0.); if (aQ.z != 0. || aQ.w != 0.) { if (aQ.z != 0.) o += side(w, normalize(R*du)*aQ.z); if (aQ.w != 0.) o += side(w, normalize(R*dv)*aQ.w); } else o = side(w, normalize(R*n)*aS); c = grow(w, o*(1. + iY.z)); }
  gl_Position = c; }`,
      LINES + `in vec2 vQ; in float vP; flat in vec4 vY; flat in float vS; layout(location=0) out vec4 o; uniform vec4 uC; uniform float uMode, uLw;
void main(){ if (uMode > .5) { if (gl_FrontFacing == (vS > 0.)) discard; o = uC; return; } vec2 q = gl_FrontFacing ? vQ : vec2(-vQ.x, vQ.y); vec2 a = abs(q); float lw = uLw*clamp(vP*.024, .62, 1.25);
  // frame with scooped corners, a rosette of rings, and water running through the middle
  vec2 b = vec2(7.1, 2.7), c = a - b; float f = max(max(c.x, c.y), .95 - length(c)); float k = at0(f, lw);
  float r = length(q), th = atan(q.y, q.x); k = max(k, at0(r - 2.05 - .07*cos(18.*th), lw)); if (r < 1.8) k = max(k, iso(r/.42 - .04, lw)*step(.3, r));
  float gap = smoothstep(2.35, 2.7, r)*smoothstep(6.55, 6.1, a.x); if (gap > 0. && a.y < 1.62) k = max(k, iso((q.y + .16*sin(q.x*1.9 + vY.x))/.54 + .5, lw*.8)*gap*smoothstep(1.6, 1.5, a.y));
  o = vec4(k*vY.y, 1., 0., 1.); }`],
  }),
  make({ gl, P, buf, vao, attr }) {
  const hm = LQ3.hand(), hv = buf(hm.data), hp = buf(hm.count * 36, gl.ARRAY_BUFFER, gl.DYNAMIC_COPY), tfo = gl.createTransformFeedback();
  const vaPose = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, hv); attr(0, 3, hm.stride, 0); attr(1, 4, hm.stride, 12); attr(2, 3, hm.stride, 28); });
  const vaHand = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, hp); attr(0, 3, 36, 0); attr(1, 3, 36, 12); attr(3, 3, 36, 24); gl.bindBuffer(gl.ARRAY_BUFFER, hv); attr(2, 2, hm.stride, 40); buf(hm.index, gl.ELEMENT_ARRAY_BUFFER); });
  // nails: curved plates on the back of the last bones
  const nv = [], ni = [];
  [...FING.map((F, k) => [3 + 3 * k, F.l[2], .89 * F.s, .78 * F.s]), [15, TH.l[2], 1.05, .9]].forEach(([b, L, r0, r1], f) => {
    const o = nv.length / 6, y0 = L * .4, y1 = L + r1 * .5, N = 10, HALF = f === 4 ? .86 : .8;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, v = j / N, a = u * HALF, yb = y0 + .72 * r1 * (1 - Math.sqrt(1 - .94 * u * u)), yt = y1 - .3 * r1 * u * u * u * u, y = yb + (yt - yb) * v, r = (r0 + (r1 - r0) * Math.min(1, y / L)) + .05 - .16 * r1 * Math.pow(Math.max(0, (y - L * .8) / (y1 - L * .8)), 2); nv.push(r * Math.sin(a), y, -r * Math.cos(a), u, v * 2 - 1, b); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = o + j * (N + 1) + i; ni.push(a, a + 1, a + N + 2, a, a + N + 2, a + N + 1); }
  });
  const vaNail = vao(() => { buf(new Float32Array(nv)); attr(0, 3, 24, 0); attr(1, 3, 24, 12); buf(new Uint16Array(ni), gl.ELEMENT_ARRAY_BUFFER); });
  // notes: a sheet with two sides, so outlines also follow its folds
  const nq = [], qi = [], NU = 34, NVv = 12;
  for (const s of [1, -1]) {
    const o = nq.length / 5, U = NU + 2, K = NVv + 2; for (let j = 0; j <= K; j++) for (let i = 0; i <= U; i++) nq.push((Math.min(NU, Math.max(0, i - 1)) / NU * 2 - 1) * 7.8, (Math.min(NVv, Math.max(0, j - 1)) / NVv * 2 - 1) * 3.4, i === 0 ? -1 : i === U ? 1 : 0, j === 0 ? -1 : j === K ? 1 : 0, s);
    for (let j = 0; j < K; j++) for (let i = 0; i < U; i++) { const a = o + j * (U + 1) + i; qi.push(a, a + 1, a + U + 2, a, a + U + 2, a + U + 1); }
  }
  const inst = gl.createBuffer(), vaNote = vao(() => { buf(new Float32Array(nq)); attr(0, 4, 20, 0); attr(1, 1, 20, 16); gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (let k = 0; k < 6; k++) attr(2 + k, 4, 96, k * 16, 1); buf(new Uint16Array(qi), gl.ELEMENT_ARRAY_BUFFER); });
  const hb = gl.createBuffer(), vaHair = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, hb); attr(0, 3, 28, 0); attr(1, 4, 28, 12); });
    const IB = bones(REST).map(M.inv);
    return (st, { w, h, dpr, c, VP, k, big, lw, halo, common }) => {
    if (st.hand) {
      // pose the hand once
      const B = LQ3.bones(st.hand.pose), BM = new Float32Array(B.map((b, i) => M.mul(b, IB[i])).flat()), A = new Float32Array(NP * 4), E = new Float32Array(NP * 4), K = new Float32Array(NP), U = P.pose.u;
      LQ3.posed(B).forEach((q, i) => { A.set([q[0], q[1], q[2], q[3]], i * 4); E.set([q[4], q[5], q[6], q[7]], i * 4); K[i] = q[8] || .01; });
      gl.useProgram(P.pose.p); gl.uniformMatrix4fv(U.uB, false, BM); gl.uniform4fv(U.uA, A); gl.uniform4fv(U.uE, E); gl.uniform1fv(U.uK, K); const fold = st.hand.pose.f.reduce((a, f) => a + f[0] / 4, 0); gl.uniform1f(U.uWeb, .9 - .65 * Math.min(1, Math.max(0, (fold - 25) / 40)));      // skin stretches between open fingers; in a fist every knuckle stands out
      gl.bindVertexArray(vaPose); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.enable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tfo); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, hp);
      gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, hm.count); gl.endTransformFeedback(); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD);
      const u = P.hand.u, draw = () => gl.drawElements(gl.TRIANGLES, hm.index.length, gl.UNSIGNED_INT, 0), HM = new Float32Array(st.hand.M);
      gl.useProgram(P.hand.p); common(u); gl.uniformMatrix4fv(u.uM, false, HM); gl.uniform3fv(u.uArm, M.d(st.hand.M, B[16].slice(4, 7))); gl.bindVertexArray(vaHand); gl.uniform1f(u.uFreq, k.freq ?? 1.45); gl.uniform1f(u.uPh, k.phase ?? 0); gl.uniform1f(u.uLw, (k.line ?? 1.3) * dpr); gl.uniform1f(u.uArc, k.arc ?? .7);
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.uniform1f(u.uMode, 1);
      gl.uniform1f(u.uW, halo); gl.uniform1f(u.uZ, 2 * dpr); gl.uniform4f(u.uC, 0, 1, 0, 1); draw(); gl.uniform1f(u.uW, lw); gl.uniform1f(u.uZ, 5 * dpr); gl.uniform4f(u.uC, 1, 1, 0, 1); draw();
      gl.disable(gl.CULL_FACE); gl.uniform1f(u.uMode, 0); gl.uniform1f(u.uW, 0); draw();
      const un = P.nail.u; gl.useProgram(P.nail.p); gl.uniformMatrix4fv(un.uVP, false, VP); gl.uniform3fv(un.uEye, c.eye); gl.uniformMatrix4fv(un.uM, false, HM); gl.uniformMatrix4fv(un.uB, false, new Float32Array(B.flat())); gl.uniform1f(un.uLw, 1.7 * big * dpr); gl.bindVertexArray(vaNail); gl.drawElements(gl.TRIANGLES, ni.length, gl.UNSIGNED_SHORT, 0);
      if (st.hand.hairs) {                                                          // hairs: thin tapered ribbons, in world space
        const d = []; for (const q of st.hand.hairs) { const n = q.length; for (let i = 0; i < n; i++) { const a = q[Math.max(0, i - 1)], b = q[Math.min(n - 1, i + 1)], T = V.sub(b, a), wd = (k.hair ?? 1.5) * dpr * (1 - .55 * i / (n - 1)), v = [...q[i], ...T]; if (i === 0) d.push(...v, -wd); d.push(...v, -wd, ...v, wd); if (i === n - 1) d.push(...v, wd); } }
        gl.useProgram(P.hair.p); gl.uniformMatrix4fv(P.hair.u.uVP, false, VP); gl.uniform2f(P.hair.u.uR, w, h); gl.uniform3fv(P.hair.u.uEye, c.eye); gl.bindVertexArray(vaHair); gl.bindBuffer(gl.ARRAY_BUFFER, hb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.DYNAMIC_DRAW); gl.colorMask(true, false, false, false); gl.drawArrays(gl.TRIANGLE_STRIP, 0, d.length / 7); gl.colorMask(true, true, true, true);
      }
    }
    if (st.notes && st.notes.length) {
      const d = new Float32Array(st.notes.length * 24); st.notes.forEach((n, i) => { const m = n.M; d.set([m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14], ...n.wave, ...n.bend, ...(n.look || [0, 1, 0, 0])], i * 24); });
      const u = P.note.u, draw = (n) => gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0, st.notes.length); gl.useProgram(P.note.p); common(u); gl.bindVertexArray(vaNote); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
      gl.uniform1f(u.uLw, (k.noteLine ?? 1.3) * dpr); gl.uniform1f(u.uMode, 1); gl.uniform1f(u.uZ, -1.2 * dpr); gl.uniform1f(u.uW, halo); gl.uniform4f(u.uC, 0, 1, 0, 1); draw(qi.length); gl.uniform1f(u.uZ, -.5 * dpr); gl.uniform1f(u.uW, (k.noteOutline ?? 2.4) * big * dpr); gl.uniform4f(u.uC, 1, 1, 0, 1); draw(qi.length);
      gl.uniform1f(u.uMode, 0); gl.uniform1f(u.uW, 0); draw(qi.length / 2);
    }
    };
  },
};
})();
