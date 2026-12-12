/* The eleven product stories, told in contour lines. Each: { dur, frame(t, X, Y) → { f, warp, gap, kin, kout, bg } } */
const STORIES = (() => {
  const { clamp, lerp, seg, ease, pour, easeIn, bump, presence, S } = LQ;
  const { circle, box, capsule, smin, ring } = S;
  const BIG = 60;
  const fillCircle = (x, y, cx, cy, r) => (r > .05 ? circle(x, y, cx, cy, r) : BIG);

  /* 15 · Salary advance, told as a topographic map (one height field, a few contour levels).
     Banknotes flutter across a blank field. A hand rises, winds up, lunges, and misses: the note flips away.
     It resets, winds up again, and snatches the next one out of the air, crumpling it in its fist, and pulls it home. */
  const N = LQ.noise;
  const soft = (d, s) => 1 / (1 + Math.exp(d / s));
  const keys = (K, t) => {                                // eased interpolation through keyframes [t, ...values]
    if (t <= K[0][0]) return K[0].slice(1);
    for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const k = ease((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return K[i].slice(1).map((v, j) => lerp(K[i - 1][j + 1], v, k)); }
    return K[K.length - 1].slice(1);
  };
  //            t     x    y    angle  open curl
  const HAND = [[2.4, 66, 110, -.15, .5, .6], [3.7, 40, 54, -.38, 1, 0], [4.05, 42, 57, -.33, 1, 0], [4.5, 50, 66, -.22, .9, .15],
    [4.85, 35, 27, -.58, 1, .05], [5.1, 33, 25, -.6, .6, 1], [5.45, 38, 44, -.45, .8, .5], [5.9, 46, 56, -.24, 1, 0],
    [6.3, 52, 64, -.16, .9, .15], [6.62, 27, 44, -.72, 1, .05], [6.85, 26, 43, -.74, .6, 1], [7.5, 30, 56, -.1, .6, 1],
    [7.85, 22, 49, -.24, .6, 1], [8.2, 24, 52, -.18, .6, 1], [12, 24, 52, -.18, .6, 1]];
  const rot = (x, y, a) => [Math.cos(a) * x + Math.sin(a) * y, -Math.sin(a) * x + Math.cos(a) * y];
  const noteD = (x, y, cx, cy, a, flip, bend, sc) => {
    let [lx, ly] = rot(x - cx, y - cy, a); lx /= sc; ly /= sc;
    ly -= bend * ((lx / 26) ** 2 - .3);
    const c = Math.max(.1, Math.abs(Math.cos(flip))), hh = 12 * c;
    let d = box(lx, ly, 0, 0, 26, hh, 3 * c);
    if (c > .45) d = Math.max(d, -ring(circle(lx, ly / c, 0, 0, 6), .9 * c));
    return d * sc;
  };
  const handD = (lx, ly, open, curl) => {
    let d = Math.min(box(lx, ly, 0, -15, 12, 13, 7), capsule(lx, ly, 0, -4, 0, 90, 10));
    const bx = [-9, -3, 3, 9], L = [15, 18, 17, 13], sp = [-.34, -.11, .11, .32];
    for (let k = 0; k < 4; k++) { const a = sp[k] * open, l = L[k] * (1 - .8 * curl); d = Math.min(d, capsule(lx, ly, bx[k], -26, bx[k] + Math.sin(a) * l, -26 - Math.cos(a) * l, 3.7)); }
    return d;
  };
  const thumbD = (lx, ly, open, curl) => {
    const a = lerp(lerp(.35, .7, open), -1.45, curl), l = lerp(13, 13, curl), bx = 11, by = lerp(-12, -18, curl);
    return capsule(lx, ly, bx, by, bx + Math.sin(a) * l, by - Math.cos(a) * l, 4.2);
  };
  const HS = 1.25;
  const advance = { dur: 12, bounds: [-80, 80, -45, 45], cell: 6, frame(t) {
    const T = ease(seg(t, 0, 1.4)) * (1 - ease(seg(t, 11.2, 12))), out = ease(seg(t, 9.6, 11.6));
    const [hx, hy, ha, open, curl] = keys(HAND, t);
    const grip = bump(t, 6.8, 7.3), sq = 1 + .07 * grip;                         // squash on the catch
    const toWorld = (lx, ly) => { const s = Math.sin(ha), c = Math.cos(ha); return [hx + HS * (c * lx - s * ly), hy + HS * (s * lx + c * ly)]; };
    // note A: drifts in, the hand nearly has it, it flips away up and out of frame
    const aIn = seg(t, .8, 4.8), esc = pour(seg(t, 4.72, 6.3));
    const A1 = [lerp(-100, 3, pour(aIn)) + 70 * esc, lerp(-40, -21, aIn) + 2.5 * Math.sin(t * 2.2) - 60 * esc,
      .45 * Math.sin(t * 1.6) + 2.4 * esc, t * 1.7 + 6 * esc, 4 * Math.sin(t * 2.9), .85];
    // note B: drifts in and gets caught, then rides home crumpled in the fist
    const bIn = seg(t, 2.8, 6.75), att = ease(seg(t, 6.62, 6.95));
    const fx = lerp(-108, -9, ease(bIn)), fy = lerp(22, 3, bIn) + 4 * Math.sin(t * 1.9 + 1);
    const [gx, gy] = toWorld(0, -27);
    const B1 = [lerp(fx, gx, att), lerp(fy, gy, att), lerp(.35 * Math.sin(t * 1.4 + 2), ha + Math.PI / 2 + .25, att),
      lerp(t * 1.25 + 1, 0, att), lerp(3.5 * Math.sin(t * 2.4 + 1), 9, att), lerp(1.12, 1, att)];
    // note C: small and far, drifts through and away
    const cIn = seg(t, 7.2, 11.4);
    const C1 = [lerp(-98, 100, cIn), lerp(-30, -38, cIn) + 5 * Math.sin(t * 1.5), .6 * Math.sin(t * 1.3 + 4), t * 2.1 + 3, 3 * Math.sin(t * 3.3), .62];
    const notes = [A1, B1, C1];
    return {
      levels: [.16, .33, .48, .7], bg: 0, wfreq: .028, flow: .05, detail: .004 * out,
      warp: .9 + 13 * out,
      f: (x, y) => {
        if (out > 0) x += 18 * out * N(y * .11, t * .4) + 6 * out * N(y * .5, 3);
        let n = BIG;
        for (const q of notes) if (Math.abs(x - q[0]) < 50 && Math.abs(y - q[1]) < 50) n = Math.min(n, noteD(x, y, q[0], q[1], q[2], q[3], q[4], q[5]));
        let hs = n < 14 ? .58 * soft(n, 1.9) : 0;
        if ((x - hx) ** 2 + (y - hy) ** 2 < 9000) {
          let [lx, ly] = rot(x - hx, y - hy, ha); lx /= HS * sq; ly /= HS / sq;
          const h = HS * handD(lx, ly, open, curl), th = HS * thumbD(lx, ly, open, curl);
          hs = Math.max(hs, h < 14 ? soft(h, 1.7) : 0, th < 14 ? 1.16 * soft(th, 1.5) : 0);
        } else if (x > hx - 30 && y > hy) hs = Math.max(hs, soft(Math.abs(x - hx - Math.sin(ha) * (hy - y)) - 12.5, 1.7));
        const terrain = .2 * N(x * .02 + 40, y * .02 + t * .025) + .06 * N(x * .05 - t * .03, y * .05) - .025;
        return (1 - .85 * out) * hs + T * terrain * (1 - .85 * clamp(hs * 2.2));
      } };
  } };

  /* 16 · Earned wage access: one drop for every day worked; the level rises day by day; a calendar fills above */
  const DAYS = 20, dayT = (k) => .9 + k * .46, dayX = (k) => -34 + ((k * 23) % 68);
  const earned = { dur: 12, frame(t) {
    const P = presence(t, 12);
    let filled = 0; for (let k = 0; k < DAYS; k++) filled += ease(seg(t, dayT(k), dayT(k) + .45));
    const lv = 33 - 21 * filled / DAYS;
    const drops = [], rips = [];
    for (let k = 0; k < DAYS; k++) {
      const tk = dayT(k), a = (t - (tk - .55)) / .55;
      if (a > 0 && a < 1) drops.push([dayX(k), lerp(-46, lv, easeIn(a))]);
      const age = t - tk; if (age > 0 && age < 1.5) rips.push([dayX(k), lv, 1.5 + age * 15, age / 1.5]);
    }
    return {
      warp: .45 + (1 - P) * 3,
      f: (x, y) => {
        let d = ring(box(x, y, 0, 22, 41, 13, 5), .45);
        let liq = Math.max(box(x, y, 0, 22, 39.4, 11.4, 3.4), lv + .7 * Math.sin(x * .35 + t * 2) - y);
        for (const [px, py] of drops) liq = smin(liq, circle(x, y, px, py, 1.8), 3);
        for (const [px, py, r, f] of rips) d = Math.min(d, ring(circle(x, y, px, py, r), .35) + f * 6);
        if (Math.abs(y + 30) < 8) for (let k = 0; k < DAYS; k++) { const r = .3 + 1.25 * pour(seg(t, dayT(k), dayT(k) + .3)); d = Math.min(d, circle(x, y, -38 + k * 4, -30, r)); }
        return Math.min(d, liq) + (1 - P) * 40;
      } };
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
