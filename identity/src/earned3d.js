/* Earned wage access: "The moon". Every day you work adds a slice to it, and you don't have to wait for the full moon.
   A drop falls into still water and an empty moon rises out of the rings. One by one drops leap from the sea, swell into
   slices and lock into place. At half moon one slice slides out towards us: it falls, turns into a coin and skips across the
   water straight into the lens. Out of its face comes the moon again, filling up with the rest: payday is the full moon minus
   the slice you already took. Then it opens like a flower, every slice a coin, they rush past, and the water is still again. */
STORIES3.earned = (() => {
  const { M, V, RAD } = LQ3, { cl, mix, ss, s5, step, track, blend } = LQ3.T, { sin, cos, exp, PI, max, min, abs, log, hypot, pow, sqrt } = Math;
  const R = 10, G = 57, IN = .5, OUT = 4.05, FALL = 4.85, HIT = [5.6, 6.07, 6.49], CUT = 6.95, OPEN = 9.75, DUR = 11.85;
  const rnd = (i, k) => { const v = sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const kick = (u, w, z) => (u <= 0 ? 0 : exp(-z * u) * sin(w * u));

  // ---------- the slices, in the order they are earned: round the front from the right edge, then round the back to meet up again ----------
  const slot = (k) => (k < 6 ? 5 - k : k), lon = (k) => (slot(k) * 30 + 15) * RAD, dir = (k) => [sin(lon(k)), 0, cos(lon(k))], TAKEN = 5, OFF = dir(TAKEN);
  const LAND = [1.85, 2.34, 2.74, 3.07, 3.34, 3.56, 7.85, 8.14, 8.4, 8.62, 8.8, 8.95], FLY = .74;
  // the moon floats; every slice that lands pushes it a little, and it recoils when one leaves
  const middle = (t) => { let p = [0, 16 + .35 * sin(t * 1.3), 0]; for (let k = 0; k < 12; k++) if (t > LAND[k] && t < LAND[k] + 1.2) p = V.add(p, V.mul(dir(k), -.75 * kick(t - LAND[k], 19, 7))); return V.add(p, V.mul(OFF, -.9 * kick(t - OUT - .06, 8, 4))); };
  // a drop leaves the sea beside the moon as the camera sees it, left and right in turn, and flies up and round; it hangs for a
  // moment in front of its place, then slams in
  const HANG = .76, start = (k) => { const a = lon(k) + (k < 6 ? 24 : -22) * RAD + (k % 2 ? -1 : 1) * (56 + 20 * rnd(k, 1)) * RAD, r = 13.6 + 2 * rnd(k, 2); return [r * sin(a), -1.3, r * cos(a)]; };
  const bez = (a, b, c, d, u) => { const v = 1 - u; return [0, 1, 2].map((i) => v * v * v * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u * u * u * d[i]); };
  const path = (k, u, mid) => {
    const a = start(k), n = dir(k), e = V.add(mid, V.mul(n, 15.2));
    if (u >= HANG) { const w = (u - HANG) / (1 - HANG); return V.add(mid, V.mul(n, 15.2 - 9.7 * w * w * (2.1 * w - 1.1))); }
    const v = u / HANG, s = mix(1 - (1 - v) * (1 - v), v, .35); return bez(a, [a[0] * 1.3, 24, a[2] * 1.3], V.add(e, [n[0] * 7, 4, n[2] * 7]), e, 1 - (1 - s) * (1 - s) * (1 + .4 * s));
  };
  // a piece by the place of its middle, its turn and its size
  const piece = (q, rot, size, mid) => M.chain(M.t(...q), rot, M.s(size), M.t(0, 0, -mid));

  // ---------- the slice that is taken: out of the moon, over, down, and off across the water ----------
  const FAR = [26, 39.5, 52], CR = 3.3, shiver = (t) => .13 * sin(t * 75) * ss(OUT - .36, OUT - .02, t);
  const taken = (t, mid, eye) => {
    const L = M.ry(lon(TAKEN)), flat = (th, sp) => M.chain(L, M.rx(th), M.rz(PI / 2), M.rx(sp));
    if (t < HIT[0]) {
      const o = s5(OUT, FALL + .1, t), u = max(0, t - FALL) / (HIT[0] - FALL), r = 5.8 + shiver(t) * (1 - ss(OUT, OUT + .12, t)) + 14.6 * o + 5.6 * u, y = mix(mid[1] + 1.6 * o * (1 - u), .35, u * u), w = s5(OUT + .2, FALL + .15, t);
      // it shows its cut face, then tumbles twice and comes down flat
      const m = s5(.12, .72, u), rot = M.chain(L, M.rz(mix(-.32 * o, PI / 2, s5(.3, 1, u))), M.ry(1.15 * w + (4 * PI - 1.15) * pow(u, 1.9)));
      return { q: [OFF[0] * r, y, OFF[2] * r], rot, size: mix(R, CR, s5(0, .8, u)), coin: m, mid: .58 * (1 - m) };
    }
    const i = t < HIT[1] ? 0 : t < HIT[2] ? 1 : 2;
    if (i < 2) { const T = HIT[i + 1] - HIT[i], u = (t - HIT[i]) / T, r = mix(FAR[i], FAR[i + 1], u), y = .35 + G * .62 * T * T * 2 * u * (1 - u) * (i ? 1.25 : 1.35); return { q: [OFF[0] * r, y, OFF[2] * r], rot: flat(PI * (i + s5(-.1, 1.1, u)), PI / 4 * (i + u)), size: CR, coin: 1, mid: 0 }; }
    // the last hop goes for the lens
    const u = cl((t - HIT[2]) / (CUT - HIT[2])), a = [OFF[0] * FAR[2], .35, OFF[2] * FAR[2]], b = V.add(eye, V.mul(V.norm(V.sub(a, eye)), .3)), k = u * u * (1.5 - .5 * u), q = V.add(V.add(a, V.mul(V.sub(b, a), k)), [0, 22 * u * (1 - u) * (1 - u), 0]);
    const n = V.norm(V.sub(eye, q)), up = V.norm(V.sub([0, 1, 0], V.mul(n, n[1]))), face = M.basis(n, up, V.cross(n, up), [0, 0, 0]);
    return { q, rot: blend(flat(2 * PI + 1.9 * u, PI / 2), face, s5(.25, .85, u)), size: CR, coin: 1, mid: 0, ink: 1 - ss(.86, .97, u) };
  };

  // ---------- payday: the moon opens, every slice becomes a coin, they spread like seeds in a sunflower and rush past the lens ----------
  const SEED = [0, 8, 3, 6, 1, 9, 4, 7, 2, 10, 5];
  const bloom = (k, t, mid, eye) => {
    const u = t - OPEN, i = SEED[slot(k) - 1], g = cl((u - .7 - .05 * i) / .62); if (g >= 1) return null;
    const sq = -.5 * ss(-.16, -.04, u) * (1 - ss(-.04, .06, u)), o = u > 0 ? 1 - exp(-4.2 * u) * (1 + 1.2 * u) : 0; let to = (30 + 137.508 * i) * RAD; to += 2 * PI * Math.round((lon(k) - to) / (2 * PI));
    const a = mix(lon(k), to, s5(.12, .95, u)) + .9 * s5(.05, 1.8, u), r = mix(5.8 + sq + 12 * o, 6.6 * sqrt(i + .55), s5(.22, .95, u)), m = s5(.2, .64, u), rush = g * g * (.4 + .6 * g), n = [sin(a), 0, cos(a)];
    const lie = M.chain(M.ry(a), M.rx(.3 * sin(i * 2.3 + 5 * u) + 2 * PI * g * (i % 2 ? 1 : -1)), M.rz(PI / 2), M.rx(PI / 2 + .6 * sin(i)));
    return { q: [n[0] * mix(r, 6.2, rush), mix(mid[1] + 1.3 * o * sin(i * 1.9 + u * 3), eye[1] + 9, rush), n[2] * mix(r, 6.2, rush)], rot: blend(M.ry(a), lie, s5(.1, .7, u)), size: mix(R, 3.6, s5(.12, .7, u)), coin: m, mid: .58 * (1 - m) };
  };

  // ---------- water thrown up: drops that leave from a ring, and the ring itself ----------
  const spray = (out, t, T, o, n, up, wide, size, lean, seed, ring = 1.2) => { const u = t - T; if (u <= 0 || u > 1.3) return; for (let i = 0; i < n; i++) {
    const a = 2 * PI * (i + .7 * rnd(i, seed)) / n, w = wide * (.55 + .75 * rnd(i, seed + 1)), v = [cos(a) * w + lean[0], up * (.6 + .6 * rnd(i, seed + 2)), sin(a) * w + lean[2]], y = o[1] + v[1] * u - G * u * u / 2; if (y < -.3) continue;
    const vy = v[1] - G * u; out.push({ p: [o[0] + v[0] * u + cos(a) * ring, y, o[2] + v[2] * u + sin(a) * ring], v: [v[0], vy, v[2]], r: size * (.5 + .7 * rnd(i, seed + 3)) * ss(0, .05, u) * (1 - .35 * u), s: 1 + min(.9, hypot(v[0], vy, v[2]) * .02) }); } };
  const splash = (out, t, T, p, z) => { const u = (t - T) / (.42 + .06 * z); if (u > 0 && u < 1) out.push({ p: [p[0], -.06, p[2]], a: p[0] + T, r: z * (.5 + 2.4 * (1 - exp(-2.6 * u))), h: 1.05 * z * sin(PI * pow(u, .6)), w: z * (.42 + .4 * u) }); };

  // ---------- the camera: where it looks, yaw, pitch, frame half-height, frame half-width it must show, roll, lens ----------
  const far = (r, y) => [OFF[0] * r, y, OFF[2] * r], key = (t, p, yaw, pitch, hh, hw, roll, f) => [t, ...p, yaw, pitch, log(hh), log(hw), roll, f];
  // down on the drop, a swoop to the water, once around the growing moon, a dolly zoom, then backwards ahead of the coin
  const camA = track([
    key(0, [0, 8, 0], 262, 86, 15, 12, 0, 1.6), key(IN, [0, 1, 0], 246, 82, 8.5, 7, 6, 1.6), key(.92, [0, 5, 0], 222, 26, 15, 12.5, -9, 1.7), key(1.4, [0, 13, 0], 202, -4, 18, 14.6, -6, 1.7),
    key(LAND[0], [0, 13.6, 0], 188, -2, 17.4, 14.6, 4, 1.8), key(LAND[1], [0, 13.8, 0], 160, 6, 17, 14.6, -3, 2), key(LAND[2], [0, 14, 0], 128, 12, 16.8, 14.5, 3, 2.2), key(LAND[3], [0, 14.3, 0], 94, 12, 16.4, 14.3, 2, 2.3),
    key(LAND[4], [0, 14.6, 0], 62, 8, 16, 14, -1, 2.4), key(LAND[5], [0, 15, 0], 34, 5, 15.4, 13.6, 0, 2.5), key(3.8, [0, 15, 0], 14, 4, 15, 13.4, 0, 2.6),
    key(OUT, far(2.5, 15.5), 4, 2, 13.4, 12.5, 0, 1.05), key(OUT + .42, far(12, 15.5), -6, 3, 15.5, 14, 5, 1.4), key(FALL, far(17, 14.5), -20, 1, 15.5, 13.8, 9, 1.6), key(FALL + .4, far(21, 9), 6, 7, 13, 12, -6, 1.7),
    key(HIT[0], far(26, 5), 30, 6, 9.6, 9.4, -3, 1.7), key(HIT[1], far(38, 5), 37, 5, 9.2, 8.8, 4, 1.7), key(HIT[2], far(49, 5), 35, 4, 8.8, 8.2, -4, 1.7), key(CUT, far(56, 5), 31, 3, 8.2, 7.5, 0, 1.7)]);
  // out of a crater, the other way round the moon while it fills up, over the top as it opens
  const PIT = [75, -9], pit = [sin(PIT[0] * RAD) * cos(PIT[1] * RAD), sin(PIT[1] * RAD), cos(PIT[0] * RAD) * cos(PIT[1] * RAD)];
  const camB = track([
    key(CUT, V.add([0, 16, 0], V.mul(pit, R)), 75, -9, .3, .1, -75, 2.4), key(CUT + .2, V.add([0, 16, 0], V.mul(pit, 9.4)), 84, -5, 2.4, 2, -52, 2.4), key(CUT + .46, V.add([0, 16, 0], V.mul(pit, 5)), 114, 0, 9, 8, -20, 2.3),
    key(LAND[6], [0, 14.6, 0], 172, 6, 16.8, 14.5, -3, 2.1), key(LAND[7], [0, 14, 0], 205, 11, 17.4, 15, 3, 2.1), key(LAND[8], [0, 14, 0], 237, 11, 17.4, 15, -2, 2.1), key(LAND[9], [0, 14, 0], 266, 8, 17.2, 15, 2, 2.2), key(LAND[11], [0, 14, 0], 308, 4, 17, 14.8, -1, 2.2),
    key(9.3, [0, 14.4, 0], 334, 14, 15.8, 13.8, 0, 2.2), key(OPEN - .05, [0, 14.7, 0], 347, 20, 15.2, 13.4, 0, 2.2), key(OPEN + .08, [0, 14.8, 0], 350, 26, 15.8, 14, 0, 2),
    key(OPEN + .3, [0, 15, 0], 358, 48, 20, 18.6, 3, 1.85), key(OPEN + .64, [0, 15, 0], 372, 80, 24, 21, 8, 1.7), key(OPEN + 1.4, [0, 15, 0], 398, 86, 24, 21, 14, 1.6), key(DUR, [0, 15, 0], 414, 86, 24, 21, 16, 1.6)]);

  function frame(t, asp, shift = 0) {
    t = cl(t, 0, DUR - 1e-4); const wide = asp * (1 - min(.5, abs(shift))), mid = middle(t), late = t >= CUT;
    let [tx, ty, tz, yaw, pitch, lh, lw, roll, f] = (late ? camB : camA)(t);
    // narrow frames: lean towards the side the slices fly in from, and look more along the coin's path
    const tight = ss(1.5, .85, wide), lean = tight * (ss(7.3, 7.7, t) * (1 - ss(8.75, 9.25, t)) - ss(1.05, 1.5, t) * (1 - ss(3.45, 3.95, t)));
    if (!late) yaw += (15 - yaw) * cl(1.25 - wide, 0, .75) * .75 * ss(FALL + .2, HIT[0], t);
    const hh = max(exp(lh), exp(lw) * (1 + .16 * abs(lean)) / wide); let at = [tx + 3.4 * lean * cos(yaw * RAD), ty, tz - 3.4 * lean * sin(yaw * RAD)];
    // everything that lands gives the camera a knock
    let shake = 0; for (let k = 0; k < 12; k++) shake += kick(t - LAND[k], 34, 8) * (k % 2 ? 1 : -1); for (const T of HIT) shake += .8 * kick(t - T, 30, 7); roll += 1.5 * shake; at = V.add(at, [0, .3 * shake, 0]);
    const cy = yaw * RAD, cp = pitch * RAD, d = f * hh, eye = V.add(at, [d * sin(cy) * cos(cp), d * sin(cp), d * cos(cy) * cos(cp)]); eye[1] = max(1.6, eye[1]);
    const VP = M.mul(M.persp(f, asp, .2, 600, -shift, 0), M.look(eye, at, roll * RAD)), see = (p) => { const w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; return [(VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12]) / w * asp, (VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13]) / w, w]; };
    const pieces = [], drops = [], rings = [], taps = [], hits = [], lit = new Array(12).fill(0), home = (k) => t >= LAND[k] && t < (k === TAKEN ? OUT : OPEN - .04), here = new Array(12).fill(false); for (let k = 0; k < 12; k++) here[slot(k)] = home(k);
    const pulse = (T, len, speed, push, fade) => { const a = t - T; if (a <= 0 || a > len) return; const h = see(mid); if (h[2] > 1) hits.push([h[0], h[1], R * f / h[2] + speed * a, push * exp(-fade * a)]); };

    // the first drop falls away from us, and the empty moon rises where it went in
    let ghost = null;
    if (t < IN) { const u = t / IN, z = mix(1.5, eye[1] - .5, pow(u, 1.35)); ghost = { c: V.add(V.mul(V.norm(V.sub([0, 0, 0], eye)), z), V.add(eye, [.55 * (1 - u), 0, .4 * (1 - u)])), r: 1.6, ink: 1 }; }
    else if (t < OPEN - .1) ghost = { c: [mid[0], mix(-R - 1, mid[1], step(t - IN - .14, 5, .74)), mid[2]], r: R, ink: 1, solid: true };
    splash(rings, t, IN, [0, 0, 0], 4.3); spray(drops, t, IN + .02, [0, .4, 0], 9, 25, 17, .5, [0, 0, 0], 3, 3);

    let coin = null;
    for (let k = 0; k < 12; k++) {
      const T = LAND[k], T0 = T - FLY, u = (t - T0) / FLY, s0 = start(k), nx = slot(k), n = dir(k);
      if (k === TAKEN && t >= OUT) { if (!late) { const q = taken(t, mid, eye); coin = q; pieces.push({ M: piece(q.q, q.rot, q.size, q.mid), coin: q.coin, lon: lon(k), ink: q.ink ?? 1, home: 1 - ss(OUT, OUT + .16, t) }); } }
      else if (u > 0 && u < 1) {                                                    // on its way: a drop that swells into a slice, turning once like a propeller
        const q = path(k, u, mid), w = 1 - s5(.3, .52, u), seed = s5(.14, .38, u), sg = k % 2 ? 1 : -1, rot = M.chain(M.ry(lon(k)), M.rx(.55 * sin(PI * ss(.25, HANG, u))), M.rz(sg * 2 * PI * (1 - s5(.24, HANG + .02, u))));
        pieces.push({ M: piece(q, rot, R * mix(mix(.13, .8, s5(.14, .7, u)), 1, ss(HANG, 1, u)), .55 * seed), drop: w, seed, lon: lon(k), home: 0 });
        for (let i = 1; i < 5; i++) { const z = u - .05 * i; if (z > 0 && u < .75) { const a = path(k, z, mid), b = path(k, z + .01, mid), e = 1.5 * i * (rnd(k, 30 + i) - .5), g = 2 * PI * rnd(k, 40 + i); drops.push({ p: V.add(a, [e * cos(g), -.14 * i * i, e * sin(g)]), v: V.sub(b, a), r: (.6 - .1 * i) * ss(0, .1, z) * (1 - ss(.45, .75, u)), s: 1.4 }); } }
      } else if (u >= 1 && t < OPEN - .16) {                                        // in its place; neighbours share one thin seam, open edges are bold
        const e = .7 * abs(kick(t - T, 23, 10)) + (k === TAKEN ? shiver(t) : 0), loose = ss(OUT - .42, OUT - .2, t) * (t < OUT ? 1 : 0), leaves = k === TAKEN || nx + 1 === slot(TAKEN);
        pieces.push({ M: piece([mid[0] + n[0] * e, mid[1], mid[2] + n[2] * e], M.ry(lon(k)), R, 0), lon: lon(k), front: here[(nx + 1) % 12] ? .4 + .8 * (leaves ? loose : 0) : 1, back: here[(nx + 11) % 12] ? 0 : 1, home: 1 });
      } else if (t >= OPEN - .16) { const q = bloom(k, t, mid, eye), a = ss(-.1, .06, t - OPEN); if (q) pieces.push({ M: piece(q.q, q.rot, q.size, q.mid), coin: q.coin, lon: lon(k), front: mix(.4, 1, a), back: a, home: 1 - ss(0, .18, t - OPEN) }); }
      if (home(k)) lit[nx] = 1;
      splash(rings, t, T0, s0, 1.5); if (u > 0) { taps.push([s0[0], s0[2], t - T0, .42]); spray(drops, t, T0, [s0[0], .4, s0[2]], 4, 17, 9, .44, [0, 0, 0], k + 5, 1); }
      pulse(T, .9, 2.1, 3.4, 3.4);
    }
    HIT.forEach((T, i) => { const p = far(FAR[i], .3); splash(rings, t, T, p, 1.9 + .15 * i); if (t > T) { taps.push([p[0], p[2], t - T, .85]); spray(drops, t, T, p, 9, 19, 8, .46, V.mul(OFF, 8), i + 40, 2.2); } });
    // payday: the full moon rings like a bell
    for (const T of [9.02, 9.24, 9.46]) pulse(T, 1, 1.7, 2.6, 2.4);

    const tp = taps.filter((q) => q[2] > 0 && q[2] < 4.6).map((q) => [q[0], q[1], q[2], q[3] * (1 - ss(2.6, 4.6, q[2]))]).sort((a, b) => b[2] - a[2]), end = ss(OPEN + 1.2, OPEN + 2.1, t);
    return { cam: { eye, at, f, roll: roll * RAD }, pieces, drops, rings, ghost,
      sea: t > IN ? { t, ink: 1, swell: .4, flow: 3.2 * t, taps: tp, reveal: 3 * exp(9.5 * (t - IN)), clear: end > 0 ? end * 1.6 * eye[1] / f * hypot(1, asp * (1 + abs(shift))) : 0, horizon: ss(.7, 1, t), moon: [...mid, R], lit, coin: coin && t > FALL + .2 ? [...coin.q, CR * .8] : null } : null,
      style: { flow: 1.35 * t, time: t, ripples: ss(.02, .3, t) * (1 - ss(OPEN + 1.58, OPEN + 1.98, t)), hills: 1.7, hits } };
  }
  return { kits: ["moon"], dur: DUR, poster: 9.5, frame, marks: { IN, OUT, FALL, HIT, CUT, OPEN } };
})();
