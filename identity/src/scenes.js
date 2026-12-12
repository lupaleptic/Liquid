/* The eleven product stories, told in contour lines. Each: { dur, frame(t, X, Y) → { f, warp, gap, kin, kout, bg } } */
const STORIES = (() => {
  const { clamp, lerp, seg, ease, pour, easeIn, bump, presence, S } = LQ;
  const { circle, box, capsule, smin, ring } = S;
  const BIG = 60;
  const fillCircle = (x, y, cx, cy, r) => (r > .05 ? circle(x, y, cx, cy, r) : BIG);

  /* 15 · Salary advance. A fast seamless loop in constant motion: from clean blue, banknotes blow in tumbling; a hand
     swoops up, lunges and misses (the note flips away), lunges again and snatches the next one, crumpling it in its
     fist, and carries it out of frame, while random blobs swell up and dissolve around them. Drawn as a topographic
     map: the shapes are a height field with a few contour levels, and every shape sends contour ripples flowing
     outward until the whole frame is busy with lines. */
  const N = LQ.noise;
  const soft = (d, s) => 1 / (1 + Math.exp(d / s));
  // smooth motion through keyframes [t, ...values] (Catmull-Rom): passes through every key without stopping on it
  const path = (K, t) => {
    const n = K.length;
    if (t <= K[0][0]) return K[0].slice(1);
    if (t >= K[n - 1][0]) return K[n - 1].slice(1);
    let i = 1; while (t > K[i][0]) i++;
    const p0 = K[Math.max(0, i - 2)], p1 = K[i - 1], p2 = K[i], p3 = K[Math.min(n - 1, i + 1)];
    const h = p2[0] - p1[0], u = (t - p1[0]) / h, u2 = u * u, u3 = u2 * u, out = [];
    for (let j = 1; j < p1.length; j++) {
      const a = p1[j], b = p2[j];
      const m1 = p0 === p1 ? b - a : (b - p0[j]) / (p2[0] - p0[0]) * h;
      const m2 = p3 === p2 ? b - a : (p3[j] - a) / (p3[0] - p1[0]) * h;
      out.push((2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * b + (u3 - u2) * m2);
    }
    return out;
  };
  const rot = (x, y, a) => [Math.cos(a) * x + Math.sin(a) * y, -Math.sin(a) * x + Math.cos(a) * y];
  // the hand, wrist at the origin, pointing up: palm, four fingers (pinky → index) and forearm, then the thumb.
  // Finger and thumb segments depend only on the pose, so they are worked out once per frame.
  const FB = [-9, -3, 3, 9], FL = [12.5, 16.5, 18, 16], FS = [-.36, -.12, .1, .3];
  const handPose = (open, curl) => {
    const f = FB.map((b, k) => { const c = clamp(curl * 1.3 - (3 - k) * .1), a = FS[k] * open, l = FL[k] * (1 - .8 * c); return [b, -26, b + Math.sin(a) * l, -26 - Math.cos(a) * l]; });
    const a = lerp(lerp(.35, .72, open), -1.45, curl), by = lerp(-12, -18, curl);
    return { f, t: [11, by, 11 + Math.sin(a) * 13, by - Math.cos(a) * 13] };
  };
  const HS = 1.25, SP = 1.35, DUR = 7.6 / SP, RG = 2.6, RK = 50, RMAX = RG * RK;
  const flutter = (t, ph, k = 1) => [2.5 * k * Math.sin(t * 2.2 + ph), .42 * k * Math.sin(t * 1.6 + ph), 4 * k * Math.sin(t * 2.9 + ph)];
  // random shapes: irregular puddles (a radius that wanders with the angle, from noise, and slowly morphs) that swell
  // up out of nothing, drift, send out their own ripples and dissolve again, all within the loop. Each is a single
  // hill with scaled copies of its outline nested inside.
  //               x    y    R   vx  vy  from  to  morph
  const BLOBS = [[80, -30, 13, -8, 5, .08, .52, .5], [-58, 38, 10, 6, -4, .12, .6, -.6], [84, 28, 11, -6, -6, .3, .86, .4],
    [-18, 43, 8, 8, 0, .22, .7, -.8], [22, -41, 10, -6, 4, .44, .94, .7], [-64, -34, 12, 6, 6, .55, .97, -.5],
    [88, 4, 9, -6, 2, .64, .97, .6], [-44, -6, 7, 5, -5, .1, .42, .9]];
  const NT = 72;
  //               x     y    angle  len  curl  phase   (hand-local: wrist at the origin, fingers up)
  const HAIRS = [[-5.5, -11, -.42, 3.8, .95, 0], [-.5, -15.5, -.3, 4.2, 1.1, 1.7], [4.5, -10.5, -.22, 3.6, .85, 3.1],
    [-2.5, -1, -.38, 4, 1, 4.4], [3, 3.5, -.25, 3.6, .9, 5.6]];
  const advance = { dur: DUR, bounds: (W, H) => (W < H ? [-54, 58, -45, 45] : [-80, 80, -45, 45]), cell: 6, frame(tr, X, Y) {
    const t = tr * SP;                                                           // story time runs 1.35× real time
    const OX = X + 45, OY = Y + 85;                                              // just outside the visible frame
    //       t      x     y        angle  open  curl
    const HK = [[0.9, 64, OY + 12, -.04, .8, .3], [1.9, 38, 50, -.38, 1, 0], [2.45, 45, 60, -.22, 1.05, .1],
      [2.85, 32, 26, -.6, 1, .05], [3.05, 31, 24, -.62, .6, 1], [3.55, 40, 44, -.4, .85, .4], [4.05, 48, 58, -.18, 1, 0],
      [4.5, 8, 44, -.93, 1, .05], [4.72, 7, 43, -.95, .6, 1], [5.2, 30, 55, -.1, .6, 1], [5.6, 22, 48, -.32, .6, 1],
      [6.0, 26, 52, -.2, .6, 1], [7.0, 50, OY + 12, .22, .6, 1]];
    const [hx, hy, ha, op, cu] = path(HK, t), [px0, py0] = path(HK, t - .04);
    const open = clamp(op, 0, 1.1), curl = clamp(cu), pose = handPose(open, curl);
    const sq = 1 + .05 * bump(t, 3.02, 3.32) + .09 * bump(t, 4.7, 5.15);             // the fist squashes as it closes
    const hc = Math.cos(ha), hn = Math.sin(ha), ix = 1 / (HS * sq), iy = sq / HS;
    const toWorld = (lx, ly) => [hx + HS * (hc * lx - hn * ly), hy + HS * (hn * lx + hc * ly)];
    // nails on the fingertips and the thumb; they slip out of sight as the fingers curl into the fist
    const NL = [];
    const nail = (s, v, w, l, back) => { if (v < .04) return; const dx = s[2] - s[0], dy = s[3] - s[1], dl = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / dl, uy = dy / dl; NL.push([s[2] - ux * back, s[3] - uy * back, ux, uy, w * v, l * v, .7 * w * v]); };
    for (let k = 0; k < 4; k++) nail(pose.f[k], 1 - ease(seg(clamp(curl * 1.3 - (3 - k) * .1), .1, .45)), 1.75, 2.2, .3);
    nail(pose.t, 1 - ease(seg(curl, .1, .45)), 2.05, 2.5, 0);
    // a few hairs on the back of the hand and the wrist: they trail behind the hand's motion and settle when it stops
    const vx = (hx - px0) / .04, vy = (hy - py0) / .04, vlx = hc * vx + hn * vy, vly = hc * vy - hn * vx, hairs = [];
    for (const [rx, ry, th, len, k0, ph] of HAIRS) {
      const bend = k0 + clamp(-(vlx * Math.cos(th) + vly * Math.sin(th)) * .011, -1, 1) + .12 * Math.sin(t * 6 + ph), pts = [];
      let qx = rx, qy = ry;
      for (let i = 0; i <= 10; i++) {                                           // straight at the root, curling at the tip
        pts.push(hx - 8 + HS * (hc * qx * sq - hn * qy / sq), hy + HS * (hn * qx * sq + hc * qy / sq));
        const a = th + bend * Math.pow((i + .5) / 10, 1.6); qx += Math.sin(a) * len / 10; qy -= Math.cos(a) * len / 10;
      }
      hairs.push(pts);
    }
    // A: blows in high, drifts into reach face-on, and flips away just as the fist closes
    const esc = pour(seg(t, 2.95, 4.1)), [ay, aa, ab] = flutter(t, .3, 1 - esc);
    const [ax, ay0] = path([[0, -X - 30, -34], [1.1, -36, -28], [2.0, -18, -27], [2.85, -12, -32], [3.05, -6, -42], [3.4, 8, -58], [3.9, 24, -Y - 50]], t);
    const A1 = [ax, ay0 + ay, aa + 2.6 * esc, 1.7 * (t - 2.9) + 7 * esc, ab, .85];
    // B: drifts in low and slower, out of reach, until the second lunge snatches it; then it rides out in the fist
    const [bx, by0] = path([[0.3, -OX - 10, 34], [1.5, -55, 27], [3.0, -45, 22], [4.0, -36, 19], [4.72, -30, 17]], t), [byf, ba, bb] = flutter(t, 1.7, .9);
    const att = ease(seg(t, 4.46, 4.76)), [gx, gy] = toWorld(0, -36), tc = Math.max(0, t - 4.72);
    const B1 = [lerp(bx, gx, att), lerp(by0 + byf, gy, att), lerp(ba, ha + Math.PI / 2 + .25, att), lerp(1.25 * (t - 4.72), 0, att),
      lerp(bb, 9 + 3.5 * Math.sin(tc * 14) * Math.exp(-tc * 4), att), lerp(1.12, 1, att)];
    // C and D: smaller notes passing through behind the action
    const [cx, cy] = path([[1.5, -OX, -Y - 12], [4.6, -5, -32], [7.75, OX, -32]], t), [cyf, ca, cb] = flutter(t, 4, .8);
    const C1 = [cx, cy + cyf, ca + .5, 3 + 2.1 * t, cb, .62];
    const [dx, dy] = path([[5.0, -OX, 24], [6.3, -12, 6], [7.55, OX, -12]], t), [dyf, da, db] = flutter(t, 2.4, .9);
    const D1 = [dx, dy + dyf, da - .3, 2 + 2.4 * t, db, .74];
    // E–H: more notes riding the wind, some blown across the frame, some falling through it
    //   keys [t, x, y]                                                              flutter rot   flip rate  scale
    const MORE = [[[[0.2, 38, -Y - 26], [1.4, 56, -22], [2.6, 74, -4], [3.3, OX, 4]], .9, -.6, 1, 1.9, .8],
      [[[3.4, -OX, -12], [5.2, -22, -16], [6.9, OX, -6]], 3.3, .2, 0, 2.6, .5],
      [[[1.6, -64, -Y - 20], [3.0, -62, -6], [4.4, -66, 14], [5.6, -60, Y + 20]], 5.1, 1.1, .5, 2.2, .6],
      [[[4.0, 66, -Y - 24], [5.4, 72, -6], [6.6, 62, 22], [7.5, 70, Y + 24]], 2.2, -.9, 1.5, 2, .72]];
    const EH = MORE.map(([K, ph, rt, f0, fr, sc]) => { const [x, y] = path(K, t), [yf, a, b] = flutter(t, ph, .9); return [x, y + yf, a + rt, f0 + fr * t, b, sc]; });
    // each note: position, rotation, 1/scale, bend, how face-on it is (foreshortening of the tumble), scale
    const NQ = [A1, B1, C1, D1, ...EH].map((q) => ({ x: q[0], y: q[1], c: Math.cos(q[2]), s: Math.sin(q[2]), k: 1 / q[5], bend: q[4], f: Math.max(.1, Math.abs(Math.cos(q[3]))), sc: q[5] }));
    // ripples: contour rings at a fixed spacing that flow outward from every shape; they spread in from nothing at the
    // start of the loop and fade at its end, so the loop opens and closes on clean blue
    const phase = RG * ((tr / DUR * 16) % 1), reach = RMAX * pour(seg(tr, 0, 1.3)), fadeEnd = 1 - ease(seg(tr, DUR - .5, DUR));
    const u = tr / DUR, BL = [];
    for (const [x0, y0, R, vx, vy, a, b, sp] of BLOBS) {
      const life = pour(seg(u, a, a + .14)) * (1 - ease(seg(u, b - .14, b)));
      if (life < .02) continue;
      const tab = new Float32Array(NT + 1), zx = x0 * .37, zy = y0 * .41 + sp * tr * .5;
      for (let k = 0; k <= NT; k++) { const an = (k / NT) * Math.PI * 2; tab[k] = 1 + .24 * N(Math.cos(an) * .62 + zx, Math.sin(an) * .62 + zy) + .05 * N(Math.cos(an) * 1.4 - zy, Math.sin(an) * 1.4 + zx); }
      // while a blob is small its ripples are pushed far out, so they swell in from faint to full instead of popping
      // a blob rises out of the surface and sinks back: its height carries the rings, so they appear and drain one at a time
      BL.push({ cx: x0 + vx * (u - a), cy: y0 + vy * (u - a), R: 1.25 * R * (.55 + .45 * life), H: .92 * life, life, tab, inf: (1 - life) * 140 });
    }
    let gv = BIG;
    return {
      levels: [.16, .33, .48, .7, 1.3], lines: hairs, bg: 0, wfreq: .04, flow: .14, detail: 0, warp: 1.15,
      gstep: RG, gcount: RK, galpha: (L) => { const r = L + phase; return clamp((r - 2.4) / 2.4) * clamp((reach - r) / 10) * clamp((RMAX - r) / 28) * fadeEnd; },
      f: (x, y) => {
        x += 8;                                                                      // the action sits a little left of centre
        let ns = BIG, nd = BIG;
        for (let i = 0; i < NQ.length; i++) {
          const q = NQ[i], ex = x - q.x, ey = y - q.y, lx = (q.c * ex + q.s * ey) * q.k;
          const bx = lx > 29.9 ? 1.15 : lx < -29.9 ? -1.15 : lx / 26, ly = (q.c * ey - q.s * ex) * q.k - q.bend * (bx * bx - .3);
          const d = box(lx, ly, 0, 0, 26, 12 * q.f, 3 * q.f), sil = d * q.sc;
          ns = i ? smin(ns, sil, 6) : sil;
          if (d > 6) continue;
          // the relief is drawn face-on and squashed by the tumble, so a note seen edge-on keeps every ring, just thinner
          const sy = ly / q.f, dF = box(lx, sy, 0, 0, 26, 12, 3);
          const e = (dF < 2 && q.f > .4 ? Math.max(dF, -ring(circle(lx, sy, 0, 0, 6), .9)) : dF) * q.sc;
          if (e < nd) nd = e;
        }
        const ex = x - hx, ey = y - hy, lx = (hc * ex + hn * ey) * ix, ly = (hc * ey - hn * ex) * iy;
        let h = Math.min(box(lx, ly, 0, -15, 12, 13, 7), capsule(lx, ly, 0, -4, 0, 230, 10));
        for (let k = 0; k < 4; k++) { const s = pose.f[k]; h = smin(h, capsule(lx, ly, s[0], s[1], s[2], s[3], 3.7), 1.4); }   // soft valleys between fingers
        const tl = capsule(lx, ly, pose.t[0], pose.t[1], pose.t[2], pose.t[3], 4.2);
        let nl = BIG;                                                                // nails: little plates raised above the skin
        if (h < 1 || tl < 1) for (let k = 0; k < NL.length; k++) { const q = NL[k], px = lx - q[0], py = ly - q[1]; nl = Math.min(nl, box(px * q[3] - py * q[2], px * q[2] + py * q[3], 0, 0, q[4], q[5], q[6])); }
        h *= HS;
        const th = HS * tl;
        let bs = BIG, hb = 0;
        for (let i = 0; i < BL.length; i++) {
          const b = BL[i], ex = x - b.cx, ey = y - b.cy, r = Math.sqrt(ex * ex + ey * ey), wgt = 1 - (r - 1.5 * b.R) / 30;
          let rr = b.R;                                                            // far away the rings round off into circles
          if (wgt > 0) { const fk = (Math.atan2(ey, ex) / (Math.PI * 2) + .5) * NT, k = Math.min(NT - 1, fk | 0); rr = b.R * (1 + (lerp(b.tab[k], b.tab[k + 1], fk - k) - 1) * Math.min(1, wgt)); }
          if (r < rr) hb = Math.max(hb, b.H * (1 - r / rr));                       // each blob is a hill: rings nested inside
          const d = b.R * (r / rr - b.life) + b.inf;                                // scaled copies of the outline, never stars
          if (d < bs) bs = d;
        }
        gv = smin(smin(ns, Math.min(h, th), 5), bs, 5);
        return Math.max(nd < 14 ? .58 * soft(nd, 1.9) : 0, h < 14 ? soft(h, 1.7) : 0, th < 14 ? 1.16 * soft(th, 1.5) : 0, hb, nl < 3 ? 1.3 - .3 * HS * nl : 0);
      },
      g: () => gv - phase,
    };
  } };

  /* 16 · Earned wage access. Night after night the moon waxes, each night with a bounce and a pulse through the sky.
     Halfway to full, a piece cracks off, rounds into a coin and drops into the sea: the camera chases it down,
     crash-zooms into the splash, shakes, and pulls back out as the moon goes on to full, with a bite out of it.
     Payday is the full moon, minus what you already took. */
  const spring = (u) => (u <= 0 ? 0 : 1 - Math.exp(-5 * u) * Math.cos(7 * u));      // 0 → 1 with a little overshoot
  const EW = { HZ: 13, MX: -22, MY: -18, R: 12.5, BA: .5, RB: 6, CR: 3.6, IX: -2, IY: 25, DUR: 7.8 };
  // the splash crown: [angle around the crater, outward speed, upward speed, size]
  const CROWN = [[.05, 26, 19, .55], [.5, 31, 23, .7], [.92, 23, 16, .42], [1.36, 29, 22, .62], [1.8, 25, 18, .5], [2.2, 32, 24, .72],
    [2.65, 24, 15, .45], [3.1, 30, 21, .6], [3.5, 27, 17, .5], [3.95, 22, 23, .66], [4.4, 33, 18, .48], [4.85, 25, 22, .6],
    [5.3, 29, 16, .42], [5.75, 23, 20, .56]];
  const NIGHTS = [1.25, 1.55, 1.85, 2.15, 2.45, 2.75, 5, 5.3, 5.6, 5.9];
  const earned = { dur: EW.DUR, bounds: (W, H) => (W < H ? [-50, 50, -45, 45] : [-80, 80, -45, 45]), cell: 6, frame(t) {
    const { HZ, MX, MY, R, BA, RB, CR, IX, IY, DUR } = EW;
    // the moon's phase: six nights to the half moon, then (after the splash) four more to full; every night the sky pulses
    let ph = .14 * Math.PI, beat = 0, kick = 0;
    NIGHTS.forEach((n, k) => { ph += (k < 6 ? .06 : .125) * Math.PI * spring((t - n) / .3); beat += bump(t, n, n + .22); kick += .6 * RG * ease(seg(t, n, n + .3)); });
    const cph = Math.cos(ph), ea = Math.max(.02, Math.abs(cph) * R), life = pour(seg(t, .15, 1)) * (1 - ease(seg(t, 7, 7.7)));
    // the bite: where the piece comes from, on the lit limb; its two corners on the limb make the outline exact
    const D0 = R + 1.6, qx = Math.cos(BA) * D0, qy = Math.sin(BA) * D0, gap = 1.1 * ease(seg(t, 3.1, 3.3)), RBg = RB + gap;
    const ca = (R * R - RBg * RBg + D0 * D0) / (2 * D0), ch = Math.sqrt(Math.max(0, R * R - ca * ca)), ux = qx / D0, uy = qy / D0;
    const k1x = ux * ca - uy * ch, k1y = uy * ca + ux * ch, k2x = ux * ca + uy * ch, k2y = uy * ca - ux * ch;
    const bitten = t > 3.1, shv = .45 * bump(t, 3.0, 3.4) * Math.sin(t * 70);
    const bdist = (px, py) => {                                                  // distance to the moon with the bite taken out
      const rm = Math.sqrt(px * px + py * py), ex = px - qx, ey = py - qy, rb = Math.sqrt(ex * ex + ey * ey), din = Math.max(rm - R, RBg - rb);
      if (din <= 0) return din;
      const corner = Math.min(Math.hypot(px - k1x, py - k1y), Math.hypot(px - k2x, py - k2y));
      if (rb < RBg) { const sx = qx + ex / rb * RBg, sy = qy + ey / rb * RBg; return sx * sx + sy * sy <= R * R ? RBg - rb : corner; }
      const lx = px / rm * R - qx, ly = py / rm * R - qy; return lx * lx + ly * ly >= RBg * RBg ? rm - R : corner;
    };
    // the piece: a lens of moon that pops out, rounds into a coin, falls tumbling and sinks
    const cox = -ux * 3.4, coy = -uy * 3.4;                              // coin centre, from the bite centre
    const pu = pour(seg(t, 3.3, 3.55)), fu = seg(t, 3.55, 4.45), m = ease(seg(t, 3.3, 3.7));
    const k0x = MX + qx + cox + 3 * pu * ux, k0y = MY + qy + coy + 3 * pu * uy - 1.5 * pu, pcx = lerp(k0x, IX, fu), pcy = lerp(k0y, IY, fu * fu);
    const sink = 1 - ease(seg(t, 4.42, 4.54)), csq = lerp(1, Math.max(.3, Math.abs(Math.cos(9.5 * fu))), m), piece = bitten && sink > .02;
    // camera: tilts down after the piece, crash-zooms into the splash, shakes, holds, pulls back out
    const sT = t - 4.45, fall = ease(seg(t, 3.5, 4.4)), crash = easeIn(seg(t, 4.28, 4.47)), back = ease(seg(t, 4.85, 6.1));
    const op = seg(t, .3, 1.2), oz = spring(op * 1.6) , oe = ease(op);         // the opening: spinning close-up, crash out
    let z = lerp(lerp(lerp(2.8, 1, oz), 1.3, fall), 3.4, crash), ox = lerp(lerp(lerp(MX, 0, oe), IX * .5, fall), IX, crash), oy = lerp(lerp(lerp(MY, 0, oe), 12, fall), IY - 5, crash);
    z = lerp(z, 1, back) * (1 + .035 * beat); ox = lerp(ox, 0, back); oy = lerp(oy, 0, back);
    const rot = -1.7 * (1 - pour(op)) - .9 * (1 - pour(seg(t, 0, .3))), rc = Math.cos(rot), rs = Math.sin(rot);
    if (sT > 0) { const s = 1.4 * Math.exp(-sT * 6); ox += s * N(t * 34, 1.7) / z; oy += s * N(4.1, t * 34) / z; }
    // the splash: a crown of fine droplets thrown up and out, falling back into the rings
    const DR = [];
    if (sT > 0) for (const [a, v, w, r] of CROWN) { const up = 1.5 * w * sT - 40 * sT * sT; if (up > -.5) { const out = 1.6 + v * sT; DR.push([IX + Math.cos(a) * out, IY + Math.sin(a) * out / 2.4 - up, r * (1 - .3 * clamp(sT / .8))]); } }
    const sS = .32 + .68 * pour(clamp(sT / 1.1)), front = 6 + 150 * pour(seg(sT, 0, .55)), wash = sT > 0 ? 1 - ease(seg(sT, .55, 1.25)) : 0;
    const phase = (RG * (t / DUR * 18) + kick) % RG, reach = RMAX * pour(seg(t, 0, 1.2)), fadeEnd = 1 - ease(seg(t, DUR - .7, DUR));
    let gv = BIG;
    return {
      levels: [.16, .33, .48, .7], bg: 0, wfreq: .04, flow: .14, detail: 0, warp: 1,
      gstep: RG, gcount: RK, galpha: (L) => { const r = L + phase; return clamp((r - 2.4) / 2.4) * clamp((reach - r) / 10) * clamp((RMAX - r) / 28) * fadeEnd; },
      f: (sx, sy) => {
        const x = ox + (rc * sx - rs * sy) / z, y = oy + (rs * sx + rc * sy) / z;
        // the moon: the whole disk (its halo rings draw the dark side), the lit part as a raised plateau
        const px = x - MX - shv, py = y - MY, dDisk0 = Math.sqrt(px * px + py * py) - R;
        const bd = bitten ? bdist(px, py) : dDisk0, dDisk = t > 3.3 ? bd : dDisk0;
        let lit = dDisk0;
        if (dDisk0 < 18) {
          const q = Math.sqrt((px / ea) * (px / ea) + (py / R) * (py / R)), dE = (q - 1) * Math.min(ea, R);
          lit = Math.max(cph >= 0 ? Math.max(dDisk0, -px, -dE) : Math.max(dDisk0, Math.min(-px, dE)), bd);
        }
        // the piece
        let dc = BIG, ec = BIG, dRing = BIG;
        if (piece) {
          const lx = x - pcx, lyR = y - pcy, ly = lyR / csq, b = CR * csq;
          const lens = Math.max(Math.hypot(lx + cox, ly + coy) - RB, Math.hypot(lx + qx + cox, ly + qy + coy) - R);
          const k0 = Math.hypot(lx / CR, lyR / b), k1 = Math.hypot(lx / (CR * CR), lyR / (b * b));
          const coin = k1 > 1e-9 ? k0 * (k0 - 1) / k1 : -b;
          dc = lerp(lens * csq, coin, m) + (1 - sink) * 40;
          ec = dc;
          dRing = Math.hypot(x - pcx, y - pcy) - CR + (1 - sink) * 40;   // the rings stay round while the coin tumbles
        }
        let dd = BIG;
        for (let i = 0; i < DR.length; i++) { const d = DR[i]; dd = Math.min(dd, Math.hypot(x - d[0], y - d[1]) - d[2]); }
        // rings: sky bands above the horizon, sea swell below it (denser towards the horizon, wobbling more under the
        // moon), the moon's halo and the falling piece, and the splash
        const yy = y - HZ;
        let gy;
        if (yy <= 0) gy = -yy;
        else { const amp = .07 * yy * (1 + 1.3 * Math.exp(-((x - MX) * (x - MX)) / 70)); gy = 5.2 * Math.sqrt(yy + amp * Math.sin(x * .13 + t * 2.2 + yy * .3)); }
        let gm = dDisk; if (t > 3.3 && piece) gm = smin(gm, dRing, 4);
        let g = smin(gm, gy, 3);
        if (wash > 0 && yy > 0) { const ex = x - IX, ey = (y - IY) * 2.4, de = Math.sqrt(ex * ex + ey * ey), w = wash * clamp((front - de) / 14); if (w > 0) g = lerp(g, smin(de / sS + 2, 2.5 * gy, 4), w); }
        gv = g;
        return Math.max(lit < 14 ? life * soft(lit, 1.6) : 0, ec < 12 ? (t > 3.3 ? soft(ec, 1.3) : life * soft(ec, 1.6)) : 0, dd < 4 ? .3 * soft(dd, .45) : 0);
      },
      g: () => gv - phase,
    };
  } };

  /* 17 · Limits: the liquid pushes hard, the ring holds; you move the ring and the liquid obeys */
  const limits = { dur: 11, frame(t) {
    const P = presence(t, 11);
    const Rw = lerp(lerp(33, 20, ease(seg(t, 3.8, 5.0))), 28, ease(seg(t, 6.8, 8.0))), Rb = 70 * pour(seg(t, .5, 3.4));
    const ka = -Math.PI / 4, kx = Rw * Math.cos(ka), ky = Rw * Math.sin(ka), knob = 1.6 + 1.2 * (bump(t, 3.6, 5.2) + bump(t, 6.6, 8.2));
    return {
      warp: (x, y) => { const r = Math.hypot(x, y); return .15 + 2.6 * clamp((Rw - 1.5 - r) / 3) + (1 - P) * 3; },
      f: (x, y) => {
        const r = Math.hypot(x, y);
        const wall = ring(r - Rw, .8);
        const liq = Math.max(r - Rb, r - (Rw - 1.8));
        return Math.min(wall, liq, circle(x, y, kx, ky, knob)) + (1 - P) * 40;
      } };
  } };

  /* 18 · Repayment: drops flow back from you to the pool until the level is restored, then everything goes still */
  const repay = { dur: 11, frame(t) {
    const P = presence(t, 11), FULL = -12;
    let arrived = 0; const drops = [];
    for (let k = 0; k < 3; k++) {
      const s = 1.4 + k * 2.1, q = ease(seg(t, s, s + 1.3));
      arrived += ease(seg(t, s + 1.1, s + 1.7));
      if (q > 0 && q < 1) drops.push([lerp(19, -12, q), lerp(4, 18 - 10 * k, q) - 20 * Math.sin(Math.PI * q), 3.4]);
    }
    let left = 0; for (let k = 0; k < 3; k++) left += seg(t, 1.4 + k * 2.1, 1.7 + k * 2.1);
    const you = 8.6 * Math.sqrt(Math.max(0, 1 - left / 3)), lv = lerp(18, FULL, arrived / 3), calm = 1 - ease(seg(t, 8.0, 9.0));
    return {
      warp: .05 + .9 * calm + 1.6 * calm * bump(t, 1.3, 8) + (1 - P) * 3,
      f: (x, y) => {
        const wall = ring(box(x, y, -20, 4, 11, 24, 7), .45);
        let liq = Math.max(box(x, y, -20, 4, 9.4, 22.4, 5.4), lv + .8 * calm * Math.sin(x * .5 + t * 2.6) - y);
        for (const [px, py, r] of drops) liq = smin(liq, circle(x, y, px, py, r), 4.5);
        liq = smin(liq, fillCircle(x, y, 22, 5, you), 4);
        const youWall = ring(circle(x, y, 22, 5, 11), .45);
        const marks = Math.min(capsule(x, y, -36.5, FULL, -33, FULL, .35), capsule(x, y, -7, FULL, -3.5, FULL, .35));
        return Math.min(wall, youWall, marks, liq) + (1 - P) * 40;
      } };
  } };

  /* 19 · 24 hours: a clock made of contours; the hand sweeps once and the face fills behind it; at 24h it overflows */
  const day = { dur: 12, frame(t) {
    const P = presence(t, 12), p = seg(t, 1, 10), span = Math.PI * 2 * p, th = -Math.PI / 2 + span;
    const hx = 25 * Math.cos(th), hy = 25 * Math.sin(th), rip = t > 10 ? (t - 10) * 26 : -1;
    return {
      warp: .5 + 1.6 * bump(t, 9.8, 11.4) + (1 - P) * 3,
      f: (x, y) => {
        const r = Math.hypot(x, y);
        let d = Math.min(ring(r - 34, .7), capsule(x, y, 0, 0, hx, hy, .9), r - 2.2);
        if (r > 26 && r < 33) for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2 - Math.PI / 2, l = i % 6 === 0 ? 27 : 28.6; d = Math.min(d, capsule(x, y, l * Math.cos(a), l * Math.sin(a), 31 * Math.cos(a), 31 * Math.sin(a), .35)); }
        let sec = BIG;
        if (span > .01) {
          let rel = Math.atan2(y, x) + Math.PI / 2; rel = ((rel % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          if (rel <= span) { const e = Math.min(rel, span - rel); sec = Math.max(r - 26, span > Math.PI * 1.98 ? -BIG : -(e < Math.PI / 2 ? r * Math.sin(e) : r)); }
          else { const e = Math.min(rel - span, Math.PI * 2 - rel); sec = Math.max(r - 26, e < Math.PI / 2 ? r * Math.sin(e) : r); }
        }
        if (rip > 0) d = Math.min(d, ring(r - 26 - rip, .4) + seg(rip, 0, 40) * 8);
        return Math.min(d, sec) + (1 - P) * 40;
      } };
  } };

  /* 20 · Instant transfer: the walls part, a channel snaps open, the whole pool crosses in a blink, the walls close */
  const transfer = { dur: 8, frame(t) {
    const P = presence(t, 8, .7, .8);
    const rA = lerp(10.4, 2.2, ease(seg(t, 2.5, 3.3))), rB = lerp(2.2, 10.4, ease(seg(t, 2.7, 3.6)));
    const br = 2.6 * pour(seg(t, 2.1, 2.5)) * (1 - ease(seg(t, 3.4, 3.9))), sx = lerp(-16, 16, ease(seg(t, 2.45, 3.45)));
    const sr = 5.5 * bump(t, 2.4, 3.6), gate = br > .05 ? br + 1.8 : 0, rip = t > 3.5 ? (t - 3.5) * 22 : -1;
    return {
      warp: .4 + 2.2 * bump(t, 2.0, 4.2) + (1 - P) * 3,
      f: (x, y) => {
        let walls = Math.min(ring(circle(x, y, -24, 0, 13), .45), ring(circle(x, y, 24, 0, 13), .45));
        if (gate) walls = Math.max(walls, -(capsule(x, y, -14, 0, 14, 0, gate)));
        let liq = smin(circle(x, y, -24, 0, rA), circle(x, y, 24, 0, rB), 3);
        if (br > .05) liq = smin(liq, capsule(x, y, -22, 0, 22, 0, br), 4);
        if (sr > .05) liq = smin(liq, circle(x, y, sx, 0, sr), 4);
        let d = Math.min(walls, liq);
        if (rip > 0) d = Math.min(d, ring(circle(x, y, 24, 0, 13 + rip), .35) + seg(rip, 0, 30) * 7);
        return d + (1 - P) * 40;
      } };
  } };

  /* 21 · Employer and employees: one source, channels grow down to each person, pay pulses through and each pool fills */
  const EX = [-32, 0, 32];
  const employer = { dur: 12, frame(t) {
    const P = presence(t, 12);
    const grow = EX.map((_, i) => ease(seg(t, .8 + i * .25, 2.3 + i * .25)));
    const pulses = [], fills = [0, 0, 0], rips = [];
    for (let j = 0; j < 3; j++) EX.forEach((ex, i) => {
      const T = 2.8 + j * 2.4 + i * .32, q = seg(t, T, T + 1);
      const ax = ex * .55, ay = -12, bx = ex, by = 17;
      if (q > 0 && q < 1) { const e = ease(q); pulses.push([lerp(ax, bx, e), lerp(ay, by, e)]); }
      fills[i] += ease(seg(t, T + .9, T + 1.4));
      const age = t - (T + 1); if (age > 0 && age < 1.2) rips.push([bx, 24, 7 + age * 12, age / 1.2]);
    });
    const lv = -27 + 3 * (fills[0] + fills[1] + fills[2]) / 9;
    return {
      warp: .5 + (1 - P) * 3,
      f: (x, y) => {
        let d = ring(box(x, y, 0, -22, 27, 9, 5), .45);
        let liq = Math.max(box(x, y, 0, -22, 25.4, 7.4, 3.4), lv + .7 * Math.sin(x * .3 + t * 2) - y);
        EX.forEach((ex, i) => {
          const ax = ex * .55, ay = -12, g = grow[i];
          if (g > .01) d = Math.min(d, ring(capsule(x, y, ax, ay, lerp(ax, ex, g), lerp(ay, 17, g), 1.7), .3));
          d = Math.min(d, ring(circle(x, y, ex, 24, 7), .45));
          const r = 1 + 1.8 * fills[i]; liq = Math.min(liq, fills[i] > .01 ? circle(x, y, ex, 24, r) : BIG);
        });
        for (const [px, py] of pulses) liq = smin(liq, circle(x, y, px, py, 1.4), 2.5);
        for (const [px, py, r, f] of rips) d = Math.min(d, ring(circle(x, y, px, py, r), .3) + f * 6);
        return Math.min(d, liq) + (1 - P) * 40;
      } };
  } };

  /* 22 · Payroll cycle: a monthly tide; payday crosses the sky like a moon and pulls the water up after it */
  const payroll = { dur: 12, frame(t, X, Y) {
    const P = presence(t, 12), s = Math.sin(Math.PI * t / 12), lv = Y - 8 - (Y + 2) * s * s;
    const mx = lerp(-X + 10, X - 10, t / 12), my = -Y + 14 + 6 * (1 - s), rip = t > 5.6 ? (t - 5.6) * 18 : -1;
    return {
      warp: .7 + (1 - P) * 3, kin: 40,
      f: (x, y) => {
        const surf = lv + 2.2 * Math.sin(x * .1 + t * 1.2) + 1.1 * Math.sin(x * .27 - t * 1.9);
        let d = Math.min(surf - y, circle(x, y, mx, my, 4.5));
        if (rip > 0 && rip < 40) d = Math.min(d, ring(circle(x, y, mx, my, 4.5 + rip), .35) + rip / 40 * 7);
        return d + (1 - P) * 40;
      } };
  } };

  /* 23 · Security and control: a storm rages outside; it hits the ring and stops; inside, perfectly still */
  const secure = { dur: 10, frame(t) {
    const P = presence(t, 10), storm = ease(seg(t, .6, 2.4)) * (1 - ease(seg(t, 8.4, 9.6)));
    const blobs = []; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + t * (.25 + i * .03) * (i % 2 ? 1 : -1), r = 46 - 12 * storm * (.6 + .4 * Math.sin(t * 1.7 + i * 2)); blobs.push([r * Math.cos(a), r * Math.sin(a), 6 + 4 * Math.sin(i * 3.1 + t)]); }
    return {
      bg: 1,
      warp: (x, y) => { const r = Math.hypot(x, y); return clamp((r - 29) / 4) * (.6 + 3.2 * storm) + (1 - P) * 3; },
      f: (x, y) => {
        const r = Math.hypot(x, y);
        let st = BIG; if (storm > .01) for (const [bx, by, br] of blobs) st = smin(st, circle(x, y, bx, by, br * storm), 7);
        st = Math.max(st, 31 - r);
        return Math.min(ring(r - 28, 1.1), r - 24, st) + (1 - P) * 40;
      } };
  } };

  /* 24 · No hidden fees: a murky, busy surface; a clear lens opens and everything settles to one simple, honest shape */
  const clear = { dur: 11, frame(t, X, Y) {
    const Lr = (Math.hypot(X, Y) + 8) * ease(seg(t, 1.4, 6.6)) * (1 - ease(seg(t, 9.4, 11)));
    return {
      kin: 4, kout: 4, bg: 0,
      warp: (x, y) => { const r = Math.hypot(x, y); return 1.3 * clamp((r - Lr + 6) / 6); },
      f: (x, y) => {
        const r = Math.hypot(x, y), c = clamp((Lr - r) / 7);
        const murk = 7 * LQ.noise(x * .035 + t * .03, y * .035) + 2.5 * LQ.noise(x * .09 - t * .06, y * .09 + 3);
        const clean = Math.min(r - 13, ring(r - 13, .1));
        let d = lerp(murk, clean, c);
        if (Lr > 1 && Lr < Math.hypot(X, Y)) d = Math.min(d, ring(r - Lr, .35) + (c > .5 ? 0 : 0));
        return d;
      } };
  } };

  /* 25 · Approval: a drop lands, the ripple steadies into a ring, the ring becomes a tick, and the surface goes still */
  const approve = { dur: 9, frame(t) {
    const P = presence(t, 9, .3, .9), dy = lerp(-55, 0, easeIn(seg(t, .3, 1.2))), rr = 18 * pour(seg(t, 1.2, 2.4)), k = ease(seg(t, 2.6, 3.7));
    return {
      warp: .05 + .9 * (1 - ease(seg(t, 3.2, 4.4))) + 1.4 * bump(t, 1.1, 2.6) + (1 - P) * 3,
      f: (x, y) => {
        const tick = Math.min(capsule(x, y, -13, 1, -4, 10, 1.9), capsule(x, y, -4, 10, 15, -11, 1.9));
        const rip = t < 1.2 ? BIG : ring(circle(x, y, 0, 0, rr), 1.9);
        let d = t < 2.6 ? rip : lerp(rip, tick, k);
        if (t < 1.25) d = Math.min(d, circle(x, y, 0, dy, 2.4));
        return d + (1 - P) * 40;
      } };
  } };

  return { advance, earned, limits, repay, day, transfer, employer, payroll, secure, clear, approve };
})();
