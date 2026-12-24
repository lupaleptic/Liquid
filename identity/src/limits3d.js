/* Limits: "One coin too many", seen from straight above and completely flat. Money fills up to the line you set, never past it.
   The limit is a dashed ring on an empty table. Coins cross it and find their places, faster and faster, and with every coin the dashes grow: when
   the seventh fits in the line is solid. One more comes in at speed, the line gives like a rubber band and flings it back out. We drop into the
   coin in the middle, whose face is an empty table again, and that same coin comes back as the first of the next round. Three seconds, then again. */
STORIES3.limits = (() => {
  const { cl, mix, ss, s5 } = LQ3.T, { sin, cos, exp, PI, max, min, abs, pow, sqrt, hypot, atan2, acos } = Math, RAD = PI / 180;
  const DUR = 3, COIN = .93, RING = 3.1, KEEP = COIN + .075, F = 2.2, N = 360, DASHES = 24;      // coins sit two units apart: one in the middle, six around it
  // every coin: where it belongs (degrees, none for the middle), the side it comes from, when it is there. They pile up from the far side: loose groups look like faces
  const COINS = [[-150, 6, .4], [150, 150, .62], [null, 30, .8], [-90, -90, .95], [90, 90, 1.08], [-30, -30, 1.19], [30, 30, 1.28]].map(([a, from, t]) => ({ a, from: from * RAD, t }));
  const FULL = COINS[6].t, SHUT = FULL + .1, HIT = 1.7, OFF = 2.05, DIVE = [2.1, 2.76], SPEED = 15;
  const kick = (u, w, z) => (u <= 0 ? 0 : exp(-z * u) * sin(w * u));

  // how far the coin outside has pushed in: caught, held for a blink, flung out
  const DEEP = 1.05, CATCH = DEEP * 2.6 / SPEED;
  const push = (t) => { const a = t - HIT, b = OFF - t; return a <= 0 || b <= 0 ? 0 : DEEP * (1 - pow(max(0, 1 - a / CATCH), 2.6)) * (1 - pow(max(0, 1 - b / CATCH), 2.6)); };
  // let go, the line swings: shoved sideways, stretched long and tall, three-cornered, all dying out within half a second
  const SWING = [[.2, 14, 6], [.2, 27, 6.5], [.11, 40, 8]], swing = (t, b) => { let s = 0; for (let n = 0; n < 3; n++) s += SWING[n][0] * kick(t - OFF, SWING[n][1], SWING[n][2]) * cos((n + 1) * b); return s; };

  // the line, and the two coins it is pushed against. The distance of the line from the middle, b radians away from the push: round when left alone,
  // otherwise pulled tight around the coin outside and the two behind it
  const band = (A) => {
    const R = RING + .1 * (A / DEEP) ** 2, ex = RING + KEEP - A; let c = 2, be = 30 * RAD; const lap = KEEP + R - 2 - hypot(ex - 2 * cos(be), 1);
    if (lap > 0) { c = 2 + min(.12, .3 * lap); be = max(be, acos((ex * ex + c * c - (KEEP + R - c) ** 2) / (2 * ex * c))); }
    const g = R - c, cx = c * cos(be), cy = c * sin(be), nu = atan2(cy, cx - ex) + acos(min(1, (KEEP + g) / hypot(cx - ex, cy))), arc = (b) => c * cos(b - be) + sqrt(max(0, g * g - (c * sin(b - be)) ** 2)); let r;
    if (nu < PI) { const nx = cos(nu), ny = sin(nu), b1 = atan2(KEEP * ny, ex + KEEP * nx), b2 = atan2(cy - g * ny, cx - g * nx); r = (b) => (b < b1 ? ex * cos(b) - sqrt(max(0, KEEP * KEEP - (ex * sin(b)) ** 2)) : b < b2 ? (nx * ex + KEEP) / (nx * cos(b) + ny * sin(b)) : b < be ? arc(b) : R); }
    else { const x = cx + g, b2 = atan2(cy, x), k = (R - RING + A) / (R - x); r = (b) => mix(R, b < b2 ? x / cos(b) : b < be ? arc(b) : R, k); }
    return { r, c, be, ex };
  };

  function frame(t, asp, shift = 0) {
    t = ((t % DUR) + DUR) % DUR; const wide = asp * (1 - min(.5, abs(shift))), tall = wide < 1.05, coins = [], A = push(t), B = band(A);
    // everything is laid out with the last coin coming from +x, then turned: it comes in from the right, slightly from above, or from the top corner of a tall picture
    const side = (tall ? 62 : 18) * RAD, cs = cos(side), sn = sin(side), put = (x, y) => [x * cs - y * sn, x * sn + y * cs], add = (x, y, turn, ink = 1, over = false) => { const p = put(x, y); coins.push({ x: p[0], y: p[1], r: COIN, turn, ink, over }); };
    const inside = t < DIVE[1], near = tall ? 1.07 : 1.14, zoom = t < DIVE[0] ? mix(near, 1, s5(COINS[0].t, FULL + .05, t)) : inside ? exp(3.5 * pow((t - DIVE[0]) / (DIVE[1] - DIVE[0]), 2.2)) : near;
    let area = null, line = null, jx = 0, jy = 0, full = 0; const doors = [];

    // the coins: every one that arrives nudges the ones already there, and the last one shoves them apart. The first is already on its way while the table is still empty
    const T = inside ? t : t - DUR; COINS.forEach((q, k) => { full += ss(q.t - .03, q.t + .12, T) / 7; if (!k) return; const s = .1 * kick(T - q.t, 26, 10); jx -= s * cos(q.from); jy -= s * sin(q.from); });
    COINS.forEach((q, k) => {
      const s = q.t - T, way = s <= 0 ? 0 : k ? 8 * s + 16 * s * s : 46 * s * s, row = q.a === null ? 3 : (abs(q.a) - 30) / 60; if (way > 14) return;
      let a = (q.a || 0) * RAD, d = row < 3 ? 2 : 0;
      if (d && A > 0) { a = Math.sign(a) * max(abs(a), B.be + row * 54.3 * RAD); d = mix(2, B.c, [1, .9, .8][row]); } else if (d) d += min(0, swing(T, abs(a)) + .06);
      const x = d * cos(a) + way * cos(q.from) + (s > 0 ? 0 : jx), y = d * sin(a) + way * sin(q.from) + (s > 0 ? 0 : jy); add(x, y, -way * .5, row < 3 ? 1 : 1 - ss(5, 20, zoom), s > 0);
      if (s > -.12) doors.push([x, y, 1 - ss(0, .12, -s)]);
    });

    if (inside) {
      // the ring: opens up like a ripple, dashed as long as there is room, solid when it is full
      const open = 1 - exp(-10 * t) * cos(12 * t), tight = .07 * kick(t - SHUT, 30, 10), at = (a) => { a = atan2(sin(a), cos(a)); const b = abs(a), r = (B.r(b) + swing(t, b) - tight) * open; return put(r * cos(a) + jx, r * sin(a) + jy); };
      const solid = ss(FULL, SHUT, t), len = mix(.36 + .3 * full, 1, solid), spin = -.9 * exp(-5 * t) + .25 * t, w = mix(1.9, 2.4, full) + 2 * kick(t - SHUT + .03, 16, 12);
      area = [...Array(N)].map((_, i) => at(i / N * 2 * PI));
      // the dashes make way for a coin that crosses them and close behind it
      const gone = doors.map(([x, y, k]) => { x -= jx; y -= jy; const d = hypot(x, y), R = RING * open; return [atan2(y, x), k * acos(max(-1, min(1, (R * R + d * d - (COIN + .2) ** 2) / (2 * R * d + 1e-6))))]; }), dashes = [];
      if (solid < 1) for (let i = 0; i < DASHES; i++) {
        const c = i / DASHES * 2 * PI + spin; let a = c - len * PI / DASHES, b = c + len * PI / DASHES;
        for (const [m, half] of gone) { const off = c - m - 2 * PI * Math.round((c - m) / (2 * PI)), lo = a - c + off, hi = b - c + off; if (lo > -half && lo < half) a += half - lo; if (hi > -half && hi < half) b -= hi + half; }
        if (b > a) dashes.push([...Array(9)].map((_, j) => at(mix(a, b, j / 8))));
      }
      line = solid < 1 ? { paths: dashes, closed: false, ink: 1, w } : { paths: [area], closed: true, ink: 1, w };
      // one coin too many
      if (t > HIT - .6) add(t < HIT ? RING + KEEP + SPEED * (HIT - t) : t < OFF ? B.ex : RING + KEEP + 19 * (t - OFF), 0, t < HIT ? -.5 * SPEED * (HIT - t) : t < OFF ? 0 : 11 * (t - OFF));
    }

    // the camera hangs straight above: it pulls back as the ring fills, is knocked by the last coin, and drops into the coin in the middle
    const high = tall ? max(4.9, 3.8 / wide) : max(4.35, 4.7 / wide), aside = .8 * s5(COINS[1].t, HIT - .1, t) * (1 - s5(DIVE[0] - .04, DIVE[0] + .4, t)) - .16 * kick(t - HIT, 20, 8), eye = put(inside ? aside : 0, 0);
    // rings of shock run out through the ripples when the line closes and when it lets go
    const view = high / zoom, hits = []; for (const [from, push] of [[SHUT - .03, .8], [OFF, 1]]) { const u = t - from; if (u > 0 && u < .65) hits.push([shift * asp - eye[0] / view, -eye[1] / view, (RING + 13 * u) / view, push * (1 - u / .65) ** 2]); }
    return { cam: { eye: [...eye, F * view], at: [...eye, 0], f: F, roll: 0 }, coins, area, line, style: { hits, flow: .6 * t + .5 * s5(SHUT - .06, SHUT + .4, t) + .7 * s5(OFF - .04, OFF + .5, t), time: 0, ripples: inside ? ss(0, .16, t) : 0, hills: 1 } };
  }
  return { kits: ["top"], dur: DUR, poster: 1.88, frame };
})();
