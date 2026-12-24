/* Limits: "The city of coins". It grows as high as the line you set, and not one coin higher.
   A coin lands in the dark, another lands on it, and the stack takes off. A whole city of stacks shoots up; we race through its
   streets and straight up the side of a tower, over the top, and there is the line: every stack slams into it and stops dead.
   One tries to sneak past, stretches the line and is thrown back. The line clicks up, twice, and the city jumps after it. We skim
   the rooftops, perfectly flat; then the line comes all the way down and folds the city into the one coin it began with. */
STORIES3.limits = (() => {
  const { M, V, RAD } = LQ3, { cl, mix, ss, s5, step, track, blend } = LQ3.T, { sin, cos, exp, PI, max, min, abs, log, hypot, pow, sqrt, floor, ceil, atan2 } = Math, TH = LQ3.kit.city.T;
  const rnd = (i, k) => { const v = sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - floor(v); };
  const kick = (u, w, z) => (u <= 0 ? 0 : exp(-z * u) * sin(w * u));
  const GO = 2.05, BANG = 5.6, SNEAK = 6.45, SNAP = 7.18, CLICK = [7.95, 8.65], JUMP = .34, OVER = 9.12, DOWN = 10.34, LAND = 11.27, FOLD = 11.85, DUR = 12.52;
  const L = [12, 15.5, 19], HOOP = 17;

  // ---------- the plan of the city: an S-shaped street that ends at one tower ----------
  const lane = (z) => 1.9 * cos(z * .36), END = [.9, -15], EDGE = 157 * RAD;
  const SPOTS = (() => {
    const o = [{ x: 0, z: 0 }, { x: END[0], z: END[1] }, { x: 17 * sin(EDGE), z: 17 * cos(EDGE), r: .98 }]; let n = 0;
    for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) {
      n++; const x = (i + (j & 1) * .5) * 2.62 + (rnd(n, 1) - .5) * .42, z = j * 2.27 + (rnd(n, 2) - .5) * .42, r = .92 + .18 * rnd(n, 3); if (hypot(x, z) > 15.4) continue;
      let far = 9; for (let q = -13.6; q < 18; q += .25) far = min(far, hypot(x - lane(q), z - q)); if (far < 1 + r || o.some((s) => hypot(s.x - x, s.z - z) < 2.12)) continue; o.push({ x, z, r });
    }
    return o.map((s, i) => ({ r: 1, ...s, i, d: hypot(s.x, s.z), seed: i ? 1 + 40 * rnd(i, 4) : 1.62494 }));      // the very first coin lies dead centre
  })();
  const SLY = SPOTS[2]; SLY.seed = 7.8016;      // the one that tries to sneak past: its top coin stays under the line while the rest are shaken loose
  [...SPOTS].sort((a, b) => a.d - b.d).forEach((s, k) => { s.rank = k; });
  let ground = null;

  // ---------- the flight down the street: where the camera is along it, and when ----------
  const RUN = [2.2, 4.22], along = (t) => { const u = cl((t - RUN[0]) / (RUN[1] - RUN[0])); return mix(6.6, -12.5, mix(u, u * u * (3 - 2 * u), .55)); }, when = (z) => { let a = RUN[0], b = RUN[1]; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (along(m) > z) a = m; else b = m; } return a; };
  // every stack shoots up just before we get there
  for (const s of SPOTS) { s.t0 = s.i === 0 ? 0 : max(GO + .1 + .045 * s.d, (s.z < 5 ? when(s.z) : GO + .2) - .74 + .035 * abs(s.x - lane(s.z)) + .16 * rnd(s.i, 5)); s.a = s.i === 1 ? 7.4 : 4.6 + 3.6 * rnd(s.i, 6); s.hit = BANG + (s.i === SLY.i ? 0 : .05 * (rnd(s.i, 7) - .4)); }

  // ---------- the first stack, coin by coin, faster and faster ----------
  const DROPS = (() => { const o = []; let t = .62, g = .42; while (t < 2.7) { o.push(t); t += g; g = max(.021, g * .72); } return o; })();

  // ---------- the line ----------
  const line = (t) => {
    let y = L[0]; CLICK.forEach((T, i) => { y += (L[i + 1] - L[i]) * step(t - T, 34, .62); });
    if (t > DOWN) { const u = cl((t - DOWN) / (LAND - DOWN)); y = mix(L[2], TH, u * u * (1.7 - .7 * u)); } return y;
  };
  const strain = (t) => (t < SNEAK || t >= SNAP ? 0 : 2.75 * (1 - pow(1 - (t - SNEAK) / (SNAP - SNEAK), 2.2)) + .06 * sin(t * 95) * ss(SNEAK + .3, SNAP, t));
  const recoil = (a) => 2.76 * exp(-5 * a - 199 * a * a);      // where the line is above that stack once it lets go
  const RINGS = [[BANG, 0, 0, 1], [SNAP, SLY.x, SLY.z, 1], [CLICK[0] + JUMP, 0, 0, 1], [CLICK[1] + JUMP, 0, 0, 1]], SPEED = 25;

  const height = (s, t, y) => {
    if (s.i === 0 && t < 2.68) { let n = 0; while (n < DROPS.length && DROPS[n] <= t) n++; return n * TH; }
    if (t < s.t0) return 0;
    const first = s.i === 0 ? DROPS.length * TH : 0, up = first ? first + 1.2 * ss(2.68, 4.1, t) : s.a * step(t - s.t0, 8.5, .72) + .5 * max(0, t - s.t0), T0 = 4.25;
    let h = up; if (t > T0) { const from = first ? first + 1.2 * ss(2.68, 4.1, t) : up, u = cl((t - T0) / (s.hit - T0)); h = s.i === 1 ? mix(from, L[0], .66 * ss(0, .5, u) + .34 * pow(u, 3)) : mix(min(from, L[0] - 1.5), L[0], pow(u, 3.1)); }
    if (t >= s.hit) h = L[0] - .5 * abs(kick(t - s.hit, 24, 9));
    // the line moves: the city waits a blink, then jumps after it
    CLICK.forEach((T, i) => { const a = T + .07 + .004 * s.d, b = T + JUMP; if (t > a) h = t < b ? mix(L[i], L[i + 1], pow((t - a) / (b - a), 1.8)) : L[i + 1] - .5 * abs(kick(t - b, 24, 9)); });
    // rings run over the roofs and every stack ducks as they pass
    for (const [T, x, z] of RINGS) { const a = t - T; if (a > 0 && a < 1.3) { const q = (hypot(s.x - x, s.z - z) - SPEED * a) / 1.5; h -= .6 * exp(-q * q - 1.5 * a); } }
    if (s.i === SLY.i) { if (t > SNEAK && t < SNAP) h = L[0] + strain(t) - .03; else if (t >= SNAP && t < CLICK[0] + .05) { const b = t - SNAP, a = cl(b / .62); h = L[0] + recoil(b) - .03 - 3.4 * sin(PI * pow(a, .62)) * ss(0, .12, b); } }
    return t > DOWN ? y : min(h, y + (s.i !== SLY.i ? 0 : t < SNAP ? strain(t) : recoil(t - SNAP)));
  };

  // ---------- cameras: each one gives a place, a view and a lens; neighbours melt into each other ----------
  const pose = (eye, fwd, up) => { const z = V.norm(V.mul(fwd, -1)), x = V.norm(V.cross(up, z)); return M.basis(x, V.cross(z, x), z, eye); };
  const key = (t, p, yaw, pitch, hh, hw, roll, f) => [t, ...p, yaw, pitch, log(hh), log(hw), roll, log(f)];
  const orbit = (tr, rise = () => 0) => (t, wide) => {
    let [x, y, z, yaw, pitch, lh, lw, roll, lf] = tr(t), hh = pow(exp(8 * lh) + pow(exp(lw) / wide, 8), 1 / 8), d = max(.45, exp(lf) * hh), a = yaw * RAD, p = pitch * RAD, r = roll * RAD, n = [sin(a) * cos(p), sin(p), cos(a) * cos(p)], u = [-sin(a) * sin(p), cos(p), -cos(a) * sin(p)], w = [cos(a), 0, -sin(a)];
    y += rise(t); return { C: pose(V.add([x, y, z], V.mul(n, d)), V.mul(n, -1), V.add(V.mul(u, cos(r)), V.mul(w, sin(r)))), f: d / hh };
  };
  // the first coin: we fall with it, then stay close to the ground
  const FALL = .58, falls = (v) => 11 * (1 - .4 * v - .6 * v * v);
  const first = orbit(track([key(0, [0, .55, 0], 52, -8, 2.9, 2.2, 9, 1.4), key(.3, [0, .55, 0], 41, 2, 2.6, 2, 5, 1.45), key(.62, [0, .55, 0], 29, 14, 2.35, 1.9, 0, 1.5), key(1.04, [0, .55, 0], 17, 18, 2.3, 1.8, -2, 1.5), key(1.42, [0, .8, 0], 4, 14, 2.6, 2, 2, 1.45), key(1.8, [0, 1.3, 0], -12, 5, 3, 2.2, -3, 1.3), key(2.08, [0, 2.3, 0], -20, -9, 3.6, 2.4, -5, 1.15), key(2.5, [0, 4.2, 0], -14, -20, 4.4, 2.6, -2, 1.05)]), (t) => (t < .62 ? .88 * falls(cl((t - .62 + FALL) / FALL)) - 5 * pow(1 - cl(t / .2), 2) : 0));
  // down the street, banking through the bends
  const street = (t) => { const z = along(t), a = z - 3.4, x = lane(z), y = 1.9 + 1.1 * ss(RUN[0], RUN[1], t) + .25 * sin(t * 5), bend = lane(z) - 2 * lane(z - 2.2) + lane(z - 4.4), up = ss(3.75, 4.3, t); return { C: pose([x, y, z], [lane(a) - x, .5 + 2 * up, a - z], V.norm([.34 * bend, 1, 0])), f: 1.02 }; };
  // up the side of the last tower: a half loop with a half roll, over the top and back to look at the city
  const climb = (t) => {
    const u = cl((t - 4.05) / 1.1), y = mix(2.8, L[0] + .02, mix(pow(u, 1.5), u * u * (3 - 2 * u), .5)), a = ss(-.05, .3, u) * 64 + s5(.5, .98, u) * 116, r = s5(.52, .96, u) * 180, z = mix(mix(-12.4, -12.75, ss(0, .3, u)), -19.6, s5(.66, 1, u)), x = mix(mix(lane(-12.5), END[0] - .25, ss(0, .4, u)), -1.4, s5(.55, .96, u)), A = a * RAD, R = r * RAD;
    const f = [0, sin(A), -cos(A)], v = [0, cos(A), sin(A)]; return { C: pose([x, y, z], f, V.add(V.mul(v, cos(R)), [sin(R), 0, 0])), f: mix(1.02, 1.35, s5(.5, 1, u)) };
  };
  // level with the line, then over the roofs and in on the one that won't stop
  const K = [SLY.x, 0, SLY.z], roof = orbit(track([key(4.9, [-1.4, L[0] + .02, -13], 180, 0, 4.9, 5.6, 0, 1.35), key(BANG, [-1.2, L[0] + .02, -12.6], 180, 0, 4.7, 5.4, 0, 1.35), key(BANG + .16, [-1.1, L[0] + .1, -12.4], 179, 1.5, 5, 5.7, 0, 1.35), key(6.24, [0, L[0] - 1.6, -3.4], 166, 25, 10, 11.5, -4, 1.45),
    key(6.6, [K[0], L[0] - .1, K[2]], 140, 15, 4.9, 4.8, 3, 1.6), key(SNAP - .04, [K[0], L[0] + .75, K[2]], 164, 9, 3.9, 4.1, 7, 1.5), key(SNAP + .1, [K[0], L[0] - .8, K[2]], 166, 8, 4.8, 4.8, -4, 1.55), key(SNAP + .46, [K[0] * .9, L[0] - 1.4, K[2] * .9], 150, 8, 6.2, 6, 1, 1.7), key(8.1, [0, 9, 0], 112, 10, 13, 18, 0, 2.4)]));
  // the whole city from outside, level with the line, while it clicks up
  const outside = orbit(track([key(7.5, [0, 10.6, 0], 136, 7, 11.5, 18.2, 0, 2.4), key(CLICK[0], [0, 11, 0], 110, 4.5, 13, 18.4, 0, 3.4), key(CLICK[0] + JUMP, [0, 11.4, 0], 99, 3, 13.4, 18.4, 0, 3.4), key(CLICK[1], [0, 11.8, 0], 86, 2.2, 13.2, 18.4, 0, 3.4), key(CLICK[1] + JUMP, [0, 12.6, 0], 75, 1.5, 13.6, 18.4, 0, 3.4), key(9.5, [0, 13, 0], 60, 3, 13, 18, 0, 3)]));
  // across the rooftops
  const WAY = 60 * RAD, D = [-sin(WAY), 0, -cos(WAY)], RUNWAY = track([[OVER - .14, 46], [OVER + .16, 18.5], [OVER + .24, 14.6], [OVER + 1.08, -13], [OVER + 1.48, -31]]);
  const skim = (t) => { const [s] = RUNWAY(t), y = L[2] + 1.3 - 5 * ss(16, 44, s) + 8 * ss(-13, -31, s), a = -.2 + .14 * ss(13, 36, s), b = -.24 * sin(3.4 - s * .13); return { C: pose([-D[0] * s, y, -D[2] * s], V.add(V.mul(D, cos(a)), [0, sin(a), 0]), V.norm([b * cos(WAY), 1, -b * sin(WAY)])), f: 1.1 }; };
  // the line comes down, the city folds up, and into the coin
  const fold = orbit(track([key(OVER + .6, [0, 11, 0], 252, 24, 14, 18, 0, 1.8), key(DOWN + .1, [0, 9.6, 0], 268, 29, 14.6, 18.6, 0, 1.9), key(LAND, [0, .4, 0], 312, 54, 12.4, 17.8, 0, 1.8), key(LAND + .28, [0, .2, 0], 334, 72, 8.6, 9.6, 0, 1.8), key(FOLD, [0, TH, 0], 352, 86, 2.5, 2.1, 0, 1.8), key(FOLD + .2, [0, TH, 0], 360, 88.5, 1.5, 1.2, 0, 1.8), key(DUR - .1, [0, TH, 0], 372, 89, .012, .01, 0, 1.8), key(DUR, [0, TH, 0], 372, 89, .012, .01, 0, 1.8)]));
  const CUTS = [[first, 0], [street, 2.22, 2.6], [climb, 4.05, 4.3], [roof, 5.04, 5.2], [outside, 7.54, 7.94], [skim, OVER - .1, OVER + .2], [fold, OVER + .62, OVER + 1.3, .66]];
  const camera = (t, wide) => { let q = null; for (const [f, a, b, turn] of CUTS) { if (t < a) break; const p = f(t, wide), k = q ? s5(a, b, t) : 1; if (k >= 1) { q = p; continue; } const C = blend(q.C, p.C, turn ? s5(a, a + turn * (b - a), t) : k); if (turn) { const m = s5(a + .3 * (b - a), b, t); for (let i = 12; i < 15; i++) C[i] = mix(q.C[i], p.C[i], m); } q = { C, f: exp(mix(log(q.f), log(p.f), k)) }; } return q; };

  function frame(t, asp, shift = 0) {
    t = cl(t, 0, DUR - 1e-4); const wide = asp * (1 - min(.5, abs(shift))), y = line(t); ground ||= LQ3.kit.city.map(SPOTS);
    const cam = camera(t, wide), C = cam.C; let eye = [C[12], C[13], C[14]], fwd = [-C[8], -C[9], -C[10]], up = [C[4], C[5], C[6]];
    // every impact knocks the camera
    let shake = 0; DROPS.slice(0, 9).forEach((T, i) => { shake += (.05 + .05 * exp(-i)) * kick(t - T, 42, 11) * (i % 2 ? 1 : -1); }); shake += .5 * kick(t - BANG, 38, 7) - .3 * kick(t - SNAP, 34, 8) + .9 * kick(t - CLICK[0] - JUMP, 36, 8) - .9 * kick(t - CLICK[1] - JUMP, 36, 8) + .7 * kick(t - LAND, 34, 9);
    eye = V.add(eye, V.mul(up, .3 * shake)); up = V.add(up, V.mul([C[0], C[1], C[2]], .05 * shake));
    const at = V.add(eye, V.mul(fwd, 10)), z = V.norm(V.mul(fwd, -1)), x0 = V.norm(V.cross([0, 1, 0], z)), y0 = V.cross(z, x0), roll = atan2(-V.dot(up, x0), V.dot(up, y0)), f = cam.f;
    const VP = M.mul(M.persp(f, asp, .2, 600, -shift, 0), M.look(eye, at, roll)), see = (p) => { const w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; return [(VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12]) / w * asp, (VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13]) / w, w]; };

    const stacks = [], coins = [], taps = [], rings = [], hits = [];
    // the line closes in until it is the edge of one coin; the coins are drawn into it like water into a drain
    const u = cl((t - LAND - .04) / (FOLD - LAND - .04)), hoop = mix(HOOP, 1, u * u * (3 - 2 * u)), rim = hoop - 1.02;
    for (const s of SPOTS) {
      let h = height(s, t, y); if (h <= 0) continue; let { x, z } = s, sway = [0, 0], rattle = 0;
      if (u > 0) { const k = 1.1, q = cl(.5 + .5 * (rim - s.d) / k), r = max(0, mix(rim, s.d, q) - k * q * (1 - q)), a = atan2(x, z) + 1.6 * u * u, e = mix(s.d, r, ss(0, .14, u)); x = e * sin(a); z = e * cos(a); h = TH - .0017 * s.rank * ss(0, .1, u); if (u >= 1 && s.i) continue; }
      if (s.i === SLY.i && t > SNAP && t < SNAP + 1.6) { const a = t - SNAP; sway = [.95 * kick(a, 17, 2.6), .5 * kick(a, 21, 2.8)]; rattle = .3 * exp(-3.4 * a) * sin(a * 38); }
      if (s.i === SLY.i && t < SNAP) rattle += .3 * ss(SNEAK, SNAP, t) * (1 + .3 * sin(t * 60)); rattle += .1 * kick(t - s.hit, 50, 9); for (const T of CLICK) rattle += .1 * kick(t - T - JUMP, 50, 9);
      stacks.push({ x, z, h, r: s.i ? mix(s.r, 1, u) : 1, seed: s.seed, lift: s.i > 1, sway, rattle });
      const a = t - s.t0; if (s.i && a > 0 && a < 1.4 && t < 4.5) taps.push([s.x, s.z, a, 1.1]);
      // coins thrown up by the climb drop back on top
      if (s.i && t < BANG) for (let j = 0; j < 3; j++) { const T = s.t0 + .2 + .42 * j + .1 * rnd(s.i, 20 + j), len = .5 + .16 * rnd(s.i, 24 + j), v = (t - T) / len; if (v <= 0 || v >= 1) continue; const b = 2 * PI * rnd(s.i, 28 + j), o = .5 * sin(PI * v), top = h + (3 + 2.2 * rnd(s.i, 32 + j)) * 4 * v * (1 - v) * .5 + .02; if (t > 4.3 && top > y - TH) continue;
        coins.push({ M: M.chain(M.t(s.x + o * sin(b), top + TH / 2, s.z + o * cos(b)), M.ry(b), M.rx(2 * PI * (1 + (j & 1)) * v), M.t(0, -TH / 2, 0)), seed: s.seed + j, ink: ss(0, .08, v) }); }
    }
    // the first coins fall out of the dark
    DROPS.forEach((T, k) => {
      const len = k ? max(.3, .44 - .02 * k) : FALL, v = (t - T + len) / len; if (t > T && t < T + .9) taps.push([0, 0, t - T, k ? .5 : 1.3]); if (v <= 0 || v >= 1) return; const n = k ? 1 + (k % 2) : 1.5, b = 2.1 * k + .6, side = (1 - v) * (k ? .5 : 1.1), [ox, oz] = LQ3.kit.city.jig(k, SPOTS[0].seed);
      coins.push({ M: M.chain(M.t(side * sin(b) + .06 * ox, k * TH + falls(v) + TH / 2, side * cos(b) + .06 * oz), M.ry(b), M.rx(2 * PI * n * (1 - v) * (k ? 1 : .8)), M.t(0, -TH / 2, 0)), seed: SPOTS[0].seed, ink: 1 });
    });
    for (const [T, x, z] of RINGS) for (let j = 0; j < 3; j++) { const a = t - T - .085 * j; if (a > 0 && a < 1.1 && t < DOWN) rings.push([x, z, SPEED * a, (1 - ss(.7, 1.1, a)) * (1 - .22 * j)]); }
    const pulse = (T, p, r, push) => { const a = t - T; if (a <= 0 || a > .9) return; const q = see(p); if (q[2] > 1) hits.push([q[0], q[1], r + 2.3 * a, push * exp(-3.6 * a)]); };
    pulse(BANG, [0, L[0], 0], .1, 3.2); pulse(SNAP + .1, [SLY.x, L[0] + .5, SLY.z], .12, 3); CLICK.forEach((T, i) => pulse(T + JUMP, [0, L[i + 1], 0], .4, 3.4));
    let tw = 0; for (const [T, , , a] of RINGS) if (t > T && T !== SNAP) tw += .36 * a * exp(-3.2 * (t - T)) * cos(38 * (t - T)) * (t < DOWN ? 1 : 0);
    const st = strain(t), draw = s5(4.22, 4.82, t), off = t - SNAP;
    return { cam: { eye, at, f, roll }, stacks, coins,
      ground: { map: ground, ink: t > .62 ? 1 : 0, reveal: 1 + 42 * (t - .62) + 60 * pow(max(0, t - .62), 2), city: t < LAND ? 30 * ss(GO, 3.5, t) : 30 * (1 - ss(LAND, FOLD, t)), flow: 1.5 * t, taps: taps.sort((a, b) => b[2] - a[2]) },
      lid: draw > 0 ? { y, r: hoop, w: mix(2.5, 1, ss(.75, 1, u)), ink: 1, draw, from: PI * 1.2, twang: [tw, 13, .6], push: st > .02 ? [SLY.x, SLY.z, st, 4.2] : null, pulse: off >= 0 && off < .7 ? [EDGE, 2.6 * off, .034, 1.38 * exp(-5 * off) * (1 - ss(.4, .7, off))] : null, rings } : null,
      style: { flow: 1.35 * t, time: t, ripples: ss(.06, .36, t), hills: 1.7, hits } };
  }
  return { kits: ["city"], dur: DUR, poster: 10.3, frame };
})();
