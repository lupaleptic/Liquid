/* Liquid 3D engine: solid forms drawn only with contour lines (WebGL2).
   A sculpted hand, banknotes and a perspective camera. Every surface carries its own contour lines, every edge a bold
   outline with a clean margin around it, and ripples spread from the silhouettes across the whole frame.
   Like the 2D engine, everything is a pure function of time.
     LQ3.mount(canvas, scene, theme) → { render(t), ready(), dur, poster }, or null where WebGL2 is missing
     scene: { dur, poster, frame(t, aspect, shift) → { cam, hand, notes, style } }   theme: { bg, ink, shift(W, H) } */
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

  // ---------- the hand: a right hand in cm, wrist at the origin, x → thumb side, y → fingertips, z → palm side ----------
  const RAD = Math.PI / 180;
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
  return { M, V: { sub, add, mul: mulS, dot, cross, norm }, RAD, FING, TH, bones, posed, PN, NP, REST, hand };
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
  const { M, V, NP, PN, FING, TH } = LQ3;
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
vec4 grow(vec3 w, vec3 o){ float c = (uVP*vec4(w, 1.)).w, k = 2.*max(c, .05)/(uF*uR.y); return uVP*vec4(w + o*uW*k + normalize(uEye - w)*uZ*k, 1.); }\n`;
  const SRC = {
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
  };
  const FULL = `void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p*2. - 1., 0., 1.); }`;
  // ripples: a jump flood finds the distance to the nearest silhouette, which is then rounded off with distance
  Object.assign(SRC, {
    seed: [FULL, `uniform sampler2D uT; uniform float uS; out vec4 o; float A(vec2 p){ float s = 0.; vec2 z = vec2(textureSize(uT, 0)); for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) s += texture(uT, (p + vec2(i, j)*uS/3.)/z).g; return s/9.; }
void main(){ vec2 c = gl_FragCoord.xy*uS; float a = A(c); if (a < .004) { o = vec4(9e3, 9e3, 0., 1.); return; } vec2 g = vec2(A(c + vec2(uS, 0.)) - A(c - vec2(uS, 0.)), A(c + vec2(0., uS)) - A(c - vec2(0., uS))); float l = length(g); o = vec4(a > .996 || l < 1e-4 ? vec2(0.) : g/l*(.5 - a), 0., 1.); }`],
    jump: [FULL, `uniform sampler2D uT; uniform int uS; out vec4 o; void main(){ ivec2 c = ivec2(gl_FragCoord.xy), z = textureSize(uT, 0); vec2 b = vec2(9e3); float m = 1e9; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { ivec2 d = ivec2(i, j)*uS, q = c + d; if (q.x < 0 || q.y < 0 || q.x >= z.x || q.y >= z.y) continue; vec2 s = texelFetch(uT, q, 0).xy; if (s.x > 8e3) continue; s += vec2(d); float l = dot(s, s); if (l < m) { m = l; b = s; } } o = vec4(b, 0., 1.); }`],
    dist: [FULL, `uniform sampler2D uT; out vec4 o; void main(){ vec2 s = texelFetch(uT, ivec2(gl_FragCoord.xy), 0).xy; o = vec4(s.x > 8e3 ? 2e3 : length(s), 0., 0., 1.); }`],
    soft: [FULL, `uniform sampler2D uT; uniform float uA; out vec4 o; void main(){ vec2 z = vec2(textureSize(uT, 0)), c = gl_FragCoord.xy/z; float d = texture(uT, c).r, r = min(d*.34, 60.), s = d; for (int i = 1; i < 20; i++) { float a = float(i)*2.39996 + uA, l = sqrt(float(i)/19.)*r; s += texture(uT, c + vec2(cos(a), sin(a))*l/z).r; } o = vec4(s/20., 0., 0., 1.); }`],
    comp: [FULL, LINES + `uniform sampler2D uT, uD; uniform vec3 uBg, uInk; uniform vec2 uR; uniform float uS, uDpr, uRip, uHill, uPh, uTime; uniform vec4 uHit; uniform mat3 uCam; uniform vec3 uLens; out vec4 o;
vec3 h3(vec3 p){ p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return -1. + 2.*fract(sin(p)*43758.5453); }
float ns(vec3 p){ vec3 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6. - 15.) + 10.); vec2 e = vec2(0., 1.);
  #define Q(a) dot(h3(i + a), f - a)
  return mix(mix(mix(Q(e.xxx), Q(e.yxx), u.x), mix(Q(e.xyx), Q(e.yyx), u.x), u.y), mix(mix(Q(e.xxy), Q(e.yxy), u.x), mix(Q(e.xyy), Q(e.yyy), u.x), u.y), u.z); }
float bic(vec2 p){ vec2 z = vec2(textureSize(uD, 0)); p = p - .5; vec2 i = floor(p), f = p - i, w0 = (1. - f)*(1. - f)*(1. - f)/6., w1 = (4. - 6.*f*f + 3.*f*f*f)/6., w3 = f*f*f/6., w2 = 1. - w0 - w1 - w3, g0 = w0 + w1, g1 = w2 + w3, a = (i - .5 + w1/g0)/z, b = (i + 1.5 + w3/g1)/z; return g0.y*(g0.x*texture(uD, vec2(a.x, a.y)).r + g1.x*texture(uD, vec2(b.x, a.y)).r) + g1.y*(g0.x*texture(uD, vec2(a.x, b.y)).r + g1.x*texture(uD, b).r); }
void main(){ vec2 c = gl_FragCoord.xy; vec4 t = texelFetch(uT, ivec2(c), 0); float k = t.r;
  if (uRip > 0. && t.g < .999) { float d = bic(c/uS)*uS/uDpr; vec2 s = (c - .5*uR)/uR.y*2.; vec3 ray = normalize(uCam*vec3((s.x*uR.y/uR.x - uLens.y)*uR.x/uR.y, s.y - uLens.z, -uLens.x));
    float far = smoothstep(30., 260., d), n = ns(ray*3.1 + vec3(0., uTime*.05, 0.)) + .45*ns(ray*6.7 + vec3(uTime*.08, 0., 3.));
    vec2 hp = (c - uHit.xy)/uDpr; float hr = length(hp) - uHit.z, hit = uHit.w*exp(-hr*hr/900.);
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
  const IB = LQ3.bones(LQ3.REST).map(M.inv);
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
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, RT.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, RT.full.b); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null);
    // ripples
    const rip = canFloat ? (k.ripples ?? 1) : 0;
    if (rip > 0) {
      pass(P.seed, [["uT", RT.full]], RT.a, (u) => gl.uniform1f(u.uS, RT.scale)); let a = RT.a, b = RT.b, s = 1; while (s * 2 < Math.max(a.w, a.h)) s *= 2;
      for (; ; s >>= 1) { pass(P.jump, [["uT", a]], b, (u) => gl.uniform1i(u.uS, s)); [a, b] = [b, a]; if (s === 1) break; }
      pass(P.jump, [["uT", a]], b, (u) => gl.uniform1i(u.uS, 1)); [a, b] = [b, a];
      pass(P.dist, [["uT", a]], RT.c); pass(P.soft, [["uT", RT.c]], RT.d, (u) => gl.uniform1f(u.uA, 0)); pass(P.soft, [["uT", RT.d]], RT.c, (u) => gl.uniform1f(u.uA, 1.3));
    }
    const hit = k.hit || [0, 0, 0, 0];
    pass(P.comp, [["uT", RT.full], ["uD", rip > 0 ? RT.c : RT.full]], null, (u) => { gl.uniform3fv(u.uBg, bg); gl.uniform3fv(u.uInk, ink); gl.uniform2f(u.uR, w, h); gl.uniform1f(u.uS, RT.scale); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uRip, rip); gl.uniform1f(u.uHill, k.hills ?? 1.6); gl.uniform1f(u.uPh, k.flow ?? 0); gl.uniform1f(u.uTime, k.time ?? 0); gl.uniform4f(u.uHit, w / 2 + hit[0] * h / 2, h / 2 + hit[1] * h / 2, hit[2] * ch / 2, hit[3]); gl.uniform3f(u.uLens, c.f, sx, 0); const L = look; gl.uniformMatrix3fv(u.uCam, false, [L[0], L[4], L[8], L[1], L[5], L[9], L[2], L[6], L[10]]); });
  }
  gl.disable(gl.DITHER); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(...bg, 1); gl.clear(gl.COLOR_BUFFER_BIT);      // plain colour until the first frame
  return { render, ready };
};
