/* Salary advance: "The catch". You don't wait for the money to land, you take it out of the air.
   Notes whip past the lens. A hand springs up through the whirl, grabs left and misses, grabs right and misses, crouches
   and leaps; time slows down while the camera swings round the open hand and a note drops into it. Snap. A tug, a flick,
   and one note is a fan of five under a rain of money. The camera dives into a rosette, and it all starts again. */
const STORIES3 = {};
STORIES3.advance = (() => {
  const { M, V, RAD, FING, TH } = LQ3, { sin, cos, exp, PI, max, min, sqrt, abs, log, hypot } = Math;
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

  // ---------- time: the whole world slows to a crawl while the fingers close ----------
  const DUR = 10.4, B0 = 4.34, B1 = 6.3, SLOW = .075, N = 2080, TAU = new Float32Array(N + 1);
  const speed = (t) => 1 - (1 - SLOW) * ss(B0, B0 + .16, t) * (1 - ss(B1 - .05, B1 + .04, t));
  for (let i = 0; i < N; i++) TAU[i + 1] = TAU[i] + speed((i + .5) / N * DUR) * DUR / N;
  const tau = (t) => { const x = cl(t / DUR) * N, i = min(N - 1, Math.floor(x)); return mix(TAU[i], TAU[i + 1], x - i); };
  const wall = (s) => { let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (TAU[m] < s) a = m; else b = m; } return (a + (s - TAU[a]) / (TAU[b] - TAU[a])) / N * DUR; };
  const CLOSE = tau(B0 + .1), SNAP = tau(B1), OPEN = SNAP + .85, END = tau(DUR);

  // ---------- the hand ----------
  const POSE = {
    curl:  { f: [[30, 52, 30, 2], [32, 56, 32, 0], [36, 58, 32, -2], [42, 58, 32, -5]], t: [8, 2, -20, 18, 26] },
    reach: { f: [[-6, 14, 8, 10], [-10, 12, 8, 2], [-8, 14, 8, -7], [-4, 18, 10, -14]], t: [-12, 10, 24, -4, -8] },
    wide:  { f: [[-12, 10, 6, 13], [-15, 8, 6, 3], [-13, 10, 6, -9], [-10, 13, 8, -19]], t: [-18, 16, 26, -8, -10] },
    fist:  { f: [[80, 96, 58, -2], [84, 100, 60, 0], [86, 100, 60, 2], [88, 98, 58, 6]], t: [44, -18, -60, 30, 46] },
    ready: { f: [[18, 40, 24, 8], [16, 42, 26, 2], [20, 44, 26, -6], [26, 44, 26, -12]], t: [-2, 8, 6, 8, 14] },
    gape:  { f: [[2, 10, 6, 10], [2, 10, 6, 2], [6, 14, 8, -6], [13, 19, 12, -13]], t: [42.6, -1.5, -102, 27, 0] },      // thumb opposite the fingers, wide enough for a note to drop in
    hold:  { f: [[12, 12, 6, 8], [14, 12, 6, 1], [18, 16, 8, -5], [25, 21, 12, -11]], t: [27.6, -14.8, -95, 34, 4] },
  };
  const POSES = [[0, "curl"], [1.28, "wide", 15, .55, .035], [1.62, "reach", 8, .8, .02], [2.22, "wide", 14, .8, .01], [2.47, "fist", 24, .8, .012], [2.74, "ready", 15, .7, .02], [2.9, "wide", 16, .8, .01], [3.09, "fist", 24, .8, .012], [3.36, "ready", 12, .7, .025], [3.62, "curl", 9, .9, .02], [4.02, "wide", 17, .62, .012], [CLOSE, "gape", 30, .85, -.006], [SNAP - .012, "hold", 55, .7, .004]];
  // and once it has them all, it fans itself
  const fanning = (s) => { const u = s - OPEN - .5; return u <= 0 || u >= 1.4 ? 0 : sin(u / 1.4 * 3 * 2 * PI) * ss(0, .25, u) * (1 - ss(1.05, 1.4, u)); };
  const pose = (s) => {
    const get = (dl, pick) => { let v = pick(POSE[POSES[0][1]]).slice(), prev = v.slice(); for (let i = 1; i < POSES.length; i++) { const [t0, name, w, z, lag] = POSES[i], q = pick(POSE[name]), k = step(s - t0 - lag * dl, w, z); if (k) v = v.map((x, c) => x + (q[c] - prev[c]) * k); prev = q; } return v; };
    const f = [0, 1, 2, 3].map((k) => { const v = get(k, (p) => p.f[k]), w = exp(-(((s - 1.86 - (3 - k) * .075) / .1) ** 2)); v[0] += 26 * w; v[1] += 30 * w; v[2] += 14 * w; v[0] += 1.6 * sin(s * 2.1 + k * .8); return v; });
    const t = get(4, (p) => p.t); t[0] += 1.4 * sin(s * 1.7); t[4] += 5 * sin(max(0, s - OPEN) * 5) * ss(OPEN + .5, OPEN + .9, s) * (1 - ss(OPEN + 1.5, OPEN + 2, s));
    const w = [ch(s, [[0, 46], [1.3, -16, 11, .5], [1.75, -4, 7, .8], [2.44, 22, 20, .7], [2.72, -8, 12, .7], [3.07, 24, 20, .7], [3.34, -14, 9, .7], [3.62, 34, 8, .9], [4.02, -20, 16, .6], [SNAP - .01, 7, 20, .5], [SNAP + .3, -5, 9, .7], [OPEN - .24, 20, 12, .85], [OPEN - .02, -11, 20, .5], [OPEN + .5, -6, 7, .8]]) + 11 * fanning(s),
      ch(s, [[0, 0], [2.4, 10, 14, .7], [2.95, -12, 14, .7], [3.4, 0, 9, .8], [OPEN - .24, -14, 12, .8], [OPEN - .02, 10, 18, .5], [OPEN + .4, 4, 7, .8]]) + 1.5 * sin(s * 1.6), 0];
    return { f, t, w };
  };
  const arm = (s, p) => {                                                           // the forearm swings from an elbow far below
    const y = ch(s, [[0, -50], [1.12, 0, 9.5, .56], [2.36, 2.5, 13, .6], [2.66, 0, 9, .8], [2.96, 3.5, 13, .6], [3.3, 0, 9, .8], [3.54, -15, 7.5, .95], [4, 9, 13.5, .62], [SNAP + .02, -1.5, 8.5, .6], [SNAP + .5, 0, 7, .8], [OPEN - .24, -3, 11, .9], [OPEN - .02, 0, 13, .55]]) + .35 * sin(s * 1.9);
    const lean = ch(s, [[0, 9], [1.3, 0, 8, .5], [2.2, 7, 10, .9], [2.38, -25, 14, .62], [2.8, -14, 9, .9], [2.95, 25, 14, .62], [3.34, 4, 8, .7], [3.62, -5, 8, .9], [4, 2, 12, .6], [SNAP + .02, -5, 11, .5], [OPEN - .22, 8, 10, .9], [OPEN - .02, -3, 14, .5], [OPEN + .4, 0, 6, .8]]) + .9 * sin(s * 1.15);
    const tilt = ch(s, [[0, 10], [1.2, -4, 8, .5], [1.7, 0, 7, .8], [2.4, 9, 13, .6], [2.7, 0, 9, .8], [2.96, 9, 13, .6], [3.3, -3, 9, .8], [3.6, 10, 8, .9], [4, -3, 13, .6], [SNAP, 5, 14, .5], [OPEN, 0, 8, .7]]);
    const twist = ch(s, [[0, -50], [1.18, 10, 8, .5], [1.6, 0, 7, .8], [2.24, -14, 11, .9], [2.38, 42, 15, .65], [2.8, 10, 9, .9], [2.95, -46, 15, .65], [3.34, 0, 8, .7], [SNAP + .02, -16, 10, .5], [OPEN - .24, 30, 11, .9], [OPEN - .02, -8, 17, .5], [OPEN + .4, 0, 6, .8]]);
    const A = M.chain(M.t(0, y - 26, 0), M.rz(lean * RAD), M.rx(tilt * RAD), M.ry(twist * RAD), M.t(0, 26, 0)); return M.mul(A, M.inv(LQ3.bones(p)[16]));
  };
  const HAIRS = (() => { const h = []; let q = 11; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (const [y, a] of [[-1.7, -1.32], [-2.6, -1.42], [-3.7, -1.36], [-4.6, -1.44], [-5.9, -1.38], [-7.2, -1.42], [-2.1, 1.4], [-3.1, 1.36], [-4.3, 1.42], [-5.4, 1.38], [-6.7, 1.42], [-8.1, 1.4]]) { const R = 2.5 - y * .075; h.push({ b: 16, p: [R * sin(a), y, -R * .8 * cos(a)], d: V.norm([sin(a), .5 + .3 * r(), -.35]), L: .95 + .45 * r(), c: .55, x: 0 }); }
    return h; })();
  const hairs = (B, H, s) => { const p0 = pose(s - .05), H0 = arm(s - .05, p0), B0 = LQ3.bones(p0); return HAIRS.map((h) => { const X = M.mul(H, B[h.b]), X0 = M.mul(H0, B0[h.b]), a = M.p(X, h.p), v = V.sub(M.p(X0, h.p), a), l = hypot(...v), lag = V.mul(v, min(1, h.L * .8 / (l + 1e-6)) * .7), d = M.d(X, h.d), dn = M.d(X, [h.x, h.c, 0]); return [0, .25, .5, .75, 1].map((u) => V.add(a, V.add(V.mul(d, h.L * u), V.add(V.mul(dn, u * u * h.L * .5), V.mul(lag, u * u))))); }); };

  // ---------- the notes ----------
  // where the other notes fly: [radius, angle, height, spin rate, entrance, …]; chosen so none ever hides the hand
  const WHIRL = [[37.3,1.44,2.9,0.43,0.12,4.11,2.47,0.35,-0.02,-0.38,0],[41.8,5.74,-11.2,0.72,0.76,2.03,5.97,0.74,0.26,0.23,1.82],[35.2,1.76,38.1,0.34,0.55,0.04,1.47,-0.25,-0.49,-0.39,0],[36,1.43,40.3,0.33,0.34,2.59,3.8,-0.66,-0.57,-0.11,0],[30.3,5.49,10.2,0.71,0.14,4.44,2.91,-0.23,-0.35,-0.05,1.29],[23.1,2.2,-6.1,0.34,0.78,2.17,1.02,-0.1,-0.46,-0.45,0],[26.8,1.66,1.7,0.65,0.57,2.65,4.28,0.62,0.58,-0.13,1.25],[27.3,0.73,-12.6,0.57,0.36,5.71,3.16,-0.3,-0.17,-0.47,0],[33.7,1.33,19,0.57,0.15,3.74,4.59,0.29,0.19,-0.64,0],[54.8,0.31,33.6,0.7,0.79,4.86,2.96,0.32,0.64,0.53,0],[32,2.47,-5.3,0.39,0.59,6,3.03,-0.27,-0.69,0.08,0],[60.7,0.46,43.2,0.74,0.38,1.42,5.82,0.09,0.13,-0.1,0],[25.9,0.13,-9.6,0.5,0.17,0.65,2.16,-0.49,-0.62,0.2,1.18],[38.1,1.62,12.7,0.33,0.81,0.78,4.93,0.72,0.05,0.22,0],[25.8,1.96,31.7,0.66,0.6,5.85,2.61,-0.72,-0.26,-0.63,0],[23.7,2.25,44.5,0.41,0.39,1.66,0.28,0.71,0.34,-0.54,0],[33.2,5.6,1.7,0.77,0.19,3.62,3.09,-0.59,0.3,0.37,0],[39.4,5.83,31.1,0.69,0.83,2.69,2.63,0.37,-0.69,-0.25,0],[36.1,4.97,-4.4,0.79,0.62,3.14,1.8,-0.33,0.39,0.22,0],[39.4,5.19,31.7,0.78,0.41,2.95,5.55,0.19,0.62,-0.34,0]]
    .map((v) => Object.fromEntries(["r", "a", "h", "w", "t", "p", "q", "z", "x", "y", "sp"].map((k, i) => [k, v[i]])));
  const flutter = (s, p, k = 1) => ({ wave: [.62 * k, .5, p - 5.2 * s, .22], bend: [(.16 * sin(1.3 * s + p)) * k, .42 * sin(.95 * s + p * 1.7) * k, 0, 0] });
  const whirl = (n, s) => {
    const rise = step(s - n.t, 5.2, .74), out = s > SNAP ? 1 - exp(-3.1 * (s - SNAP)) : 0, a = n.a + n.w * s + (1 - rise) * 1.5, r = n.r * (1 + .07 * sin(.9 * s + n.p));
    let p = [r * cos(a), n.h + 1.8 * sin(1.1 * s + n.q) - (1 - rise) * 95, r * sin(a)];
    if (out) { const d = V.sub(p, [0, 20, 3]); p = V.add(p, V.mul(V.norm([d[0] + (d[0] < 0 ? -14 : 14), d[1] * .8 + 3, d[2] * .3]), 135 * out)); }      // the catch blows the rest out of the frame
    const sp = n.sp * s + out * 5 * (n.x > 0 ? 1 : -1);
    return { M: M.chain(M.t(...p), M.ry(PI / 2 - a + n.y + .3 * sin(.7 * s + n.q)), M.rz(n.z + .3 * sin(1.15 * s + n.p)), M.rx(n.x + .45 * sin(1.5 * s + n.q) + sp)), ...flutter(s, n.p), look: [n.p, 1, 0, 0] };
  };
  // once the fan is open, money rains down all around it, evenly across whatever frame it plays in (w × h: half its size)
  const RAIN = [...Array(26)].map((_, i) => { const f = (k) => { const v = sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }; return { x: (.5 + i * .7548777) % 1 * 2 - 1, d: (.5 + i * .5698403) % 1, z: f(1), v: .9 + .2 * f(2), a: 6.28 * f(3), b: 1.7 * (f(4) - .5), c: 6.28 * f(5), e: f(6) - .5 }; });
  const rain = (s, w, h, shift) => { const u = s - OPEN + .3; if (u <= 0) return []; const span = 2 * h + 16, fall = (13 * u + 32 * (1 - exp(-1.8 * u))) * h / 18.6; return RAIN.map((n) => {
    const q = fall * n.v / span - n.d; if (q < 0) return null; const X = n.x * w * 1.08 - shift * w, z = abs(X) > 21 ? 4 - 46 * n.z : -26 - 30 * n.z, k = (43 - z) / 43;
    return { M: M.chain(M.t((X + 2.4 * sin(1.7 * s + n.a)) * k, 15.5 + (h + 8 - span * (q % 1)) * k, z + 2 * sin(1.3 * s + n.c)), M.ry(.5 * sin(1.2 * s + n.c)), M.rz(n.b + .35 * sin(1.7 * s + n.a + 1.3)), M.rx(-.3 + .75 * sin(1.6 * s + n.c) + n.e * u)), ...flutter(s, n.a), look: [n.a, 1, 0, 0] }; }).filter(Boolean); };
  // the first three whip straight past the lens, up from below the frame
  const OPEN3 = [[.08, .5, -.75, .7, 15, -.5, .5, 1], [.2, .5, .95, -.55, 24, .45, -.7, -1], [.36, .55, -.2, .35, 34, -.2, .9, 1]];
  const openers = (t, eye, at, roll, f, asp) => { if (t > 1) return []; const C = M.inv(M.look(eye, at, roll)); return OPEN3.map(([t0, d, x0, x1, z, r0, r1, sg], i) => { const u = (t - t0) / d; if (u <= 0 || u >= 1) return null; const h = z / f, m = 1 + 9 / h, e = u * (1.5 - .5 * u);
    return { M: M.chain(C, M.t(mix(x0, x1, e) * h * min(1.3, asp), mix(-m, m, e) * h, -z), M.rz(r0 + r1 * e * 1.6), M.rx(sg * (-1 + 1.9 * e)), M.ry(sg * (.7 - 1.2 * e))), ...flutter(t * 1.4, i * 2), look: [i, 1, 0, 0] }; }).filter(Boolean); };
  // the one the hand is after: it slips away twice
  const hero = (s) => {
    const x = ch(s, [[0, 30], [.62, 12.5, 4.2, .8], [2.41, -9, 7, .62], [3.05, 3.4, 6.5, .6], [3.6, 1.2, 5, .8]]), y = ch(s, [[0, -80], [.5, 19.5, 4.6, .72], [2.41, 25, 9, .5], [2.75, 20.5, 6, .7], [3.05, 33, 8.5, .55], [3.7, 27.5, 4.6, .8]]) + .9 * sin(2.1 * s), z = ch(s, [[0, -30], [.62, 3, 4.2, .8], [2.41, -4, 8, .6], [2.8, 3, 6, .8], [3.05, 6, 7, .7], [3.7, 5.6, 5, .8]]);
    return M.chain(M.t(x, y, z), M.ry(ch(s, [[0, 2.5], [.6, .35, 4, .7], [2.41, -.5, 7, .5], [3.05, .2, 6, .6], [3.8, .15, 5, .9]]) + .25 * sin(1.3 * s)), M.rx(ch(s, [[0, 2], [.6, -.25, 4, .7], [2.41, PI - .2, 6, .7], [3.05, 2 * PI - .15, 6, .7], [3.8, 2 * PI + .3, 5, .9]]) + .18 * sin(1.9 * s)), M.rz(ch(s, [[0, 1.2], [.6, .32, 4, .7], [2.41, -.55, 7, .55], [3.05, .35, 6, .6], [3.7, 1.15, 4, .9]]) + .16 * sin(1.6 * s)));
  };
  const GRIP = [1, 10, 2.3], TILT = 26 * RAD, PIV = -6.9;
  const held = (H, i, s) => { const k = i - 2, o = step(s - OPEN - .012 * i, 13.5, .46), a = -k * 21 * RAD * o + .02 * sin(1.7 * s + i); return M.chain(H, M.t(GRIP[0], GRIP[1], GRIP[2] + i * .13), M.rx(TILT), M.rz(PI / 2 + a), M.t(-PIV, 0, 0)); };
  const notes = (s, H) => {
    const L = s < SNAP + 1.1 ? WHIRL.map((n) => whirl(n, s)) : [], u = (s - CLOSE) / (SNAP - CLOSE), k = s5(-.1, .6, u), j = s5(.5, 1, u), HM = hero(s), F = flutter(s, 1.3), drop = 5.5 * (1 - s5(.3, .97, u)), near = ss(CLOSE - .35, CLOSE, s);      // it ripples down like cloth into the open hand
    const whip = ch(s, [[0, 0], [SNAP, .16, 12, .4], [SNAP + .4, .04, 9, .5], [OPEN - .22, .34, 11, .8], [OPEN, .02, 13, .7], [OPEN + .35, .06, 8, .5]]);
    for (let i = 4; i >= 0; i--) { if (i < 4 && s < SNAP) break; L.push({ M: blend(HM, M.mul(held(H, i, s), M.t(i === 4 ? drop : 0, 0, 0)), i === 4 ? k : 1), wave: [mix(F.wave[0] * (1 + .5 * near), .1 + .1 * sin(s * 1.9), j), .5, F.wave[2] * (1 - k) - 1.6 * s * k, .22], bend: [mix(F.bend[0], .06 + max(0, whip) * .8 + .13 * fanning(s - .055), j), mix(F.bend[1], .7, near) * (1 - j), 0, j], look: [i * 1.3, 1, i === 4 ? .45 * (1 - k) : 0, 0] }); }
    return L;
  };

  // ---------- the camera: target, yaw, pitch, frame half-height (log), frame half-width it must show, roll ----------
  const S0 = wall(SNAP), ZIP = DUR - 1.35, K = [
    [0, 0, 11, 0, 62, -16, 3.2, 0, 17], [.55, 0, 12, 0, 112, -9, 11.5, 6, 9], [1.35, 0, 11, 0, 171, 3, 22.5, 13, -3], [2.2, 1.5, 11, 0, 188, 4, 18.5, 12, 1],
    [2.52, 7.5, 12.5, 0, 203, 2, 14.2, 11.6, 7], [2.78, 3, 12, 0, 192, 3, 16.5, 12, 1], [3.12, -8, 13, 0, 160, 2, 14.2, 11.6, -8], [3.5, 0, 15, 1, 176, -5, 20.5, 12, 0],
    [3.95, 0, 6.5, 1, 184, -15, 18, 11, 4], [4.32, .6, 21.4, 2, 168, -7, 13.4, 11.8, -3], [4.75, .8, 23.4, 3, 138, 2, 13.8, 10.6, -7], [5.45, .8, 23.8, 3, 74, 12, 14.2, 10, -5], [S0 - .02, .6, 22, 3, 17, 5, 13, 9.5, 0],
    [S0 + .1, .4, 20.5, 3, 12, 4, 11.4, 9, 3], [S0 + .34, 0, 14.6, 2.5, 7, 6, 15, 11, 1], [S0 + .75, 0, 13, 2, 1, 6, 16.4, 12, -2], [S0 + 1.25, 0, 15.5, 2, -12, 7, 19, 15.8, 2.5], [ZIP - .2, 0, 15.8, 2, 13, 3, 16.6, 15, -2], [DUR, 0, 15.8, 2, 16, 3, 16.4, 15, -2]];
  const cam = track(K.map((k) => [...k.slice(0, 6), log(k[6]), log(max(.5, k[7])), k[8]]));

  function frame(t, asp, shift = 0) {
    t = cl(t, 0, DUR - 1e-4); const s = tau(t), p = pose(s), H = arm(s, p), B = LQ3.bones(p), f = 2.6;
    let [tx, ty, tz, yaw, pitch, lh, lw, roll] = cam(t), at = [tx, ty, tz], hh = max(exp(lh), exp(lw) / (asp * (1 - min(.5, abs(shift)))));
    const HH = max(18.6, 15.5 / (asp * (1 - min(.5, abs(shift)))));                    // the frame while the fan is held
    // the last move: a crash zoom into the rosette of the front note
    const z = cl((t - ZIP) / (DUR - ZIP)), zs = z * z * (1.9 - .9 * z), hh0 = hh; hh = exp(mix(log(hh0), log(.3 / hypot(1, asp * (1 + abs(shift)))), zs));
    const N4 = held(H, 4, s), R = M.p(N4, [0, 0, .25]);
    if (z > 0) { const k = hh / hh0; at = V.add(R, V.mul(V.sub(at, R), k * k)); const n = V.norm(M.d(N4, [0, 0, 1])), a = ss(0, .8, z); yaw = mix(yaw, Math.atan2(n[0], n[2]) / RAD, a); pitch = mix(pitch, Math.asin(n[1]) / RAD, a); roll += -60 * ss(0, 1, z); }
    // a kick when it is caught
    const h = t - S0, kick = h > 0 ? exp(-7 * h) : 0; roll += kick * 3 * sin(h * 46); at = V.add(at, [kick * .5 * sin(h * 53), kick * .7 * cos(h * 41), 0]);
    const cy = yaw * RAD, cp = pitch * RAD, d = f * hh, eye = V.add(at, [d * sin(cy) * cos(cp), d * sin(cp), d * cos(cy) * cos(cp)]);
    const C = M.p(H, [1, 12, 2]), VP = M.mul(M.persp(f, asp, .2, 600, -shift, 0), M.look(eye, at, roll * RAD)), w = VP[3] * C[0] + VP[7] * C[1] + VP[11] * C[2] + VP[15], hx = (VP[0] * C[0] + VP[4] * C[1] + VP[8] * C[2] + VP[12]) / w * asp, hy = (VP[1] * C[0] + VP[5] * C[1] + VP[9] * C[2] + VP[13]) / w;
    return { cam: { eye, at, f, roll: roll * RAD }, hand: s > .9 ? { M: H, pose: p, hairs: hairs(B, H, s) } : null, notes: [...notes(s, H), ...rain(s, HH * asp, HH, shift), ...openers(t, eye, at, roll * RAD, f, asp)],
      style: { flow: 1.5 * s + .22 * t, time: s * .9 + t * .1, ripples: ss(.02, .5, t) * (1 - ss(.72, .94, z)), hills: 1.7, phase: -.45 * s, hit: h > 0 && h < 2.2 ? [hx, hy, 3.6 * (1 - exp(-2 * h)), 4.6 * exp(-1.6 * h)] : [0, 0, 0, 0] } };
  }
  return { dur: DUR, poster: S0 + 1.9, frame, marks: { SNAP: S0, OPEN: wall(OPEN), ZIP } };
})();
