/* Limits: "One coin too many". Money fills up to the line you set, never past it.
   Coins drop through the opening in a line and stack up, faster and faster; the last one fits the opening exactly and the line is complete.
   One more drops: the line bends like a trampoline and throws it back up. The stack clears, and that same coin falls back in as the first
   coin of the next one. Three seconds, then again. The camera stands exactly as high as the line, so the top of the stack closes into it. */
STORIES3.limits = (() => {
  const { M } = LQ3, { cl, mix, ss, s5 } = LQ3.T, { sin, exp, PI, max, min, abs, pow, sqrt, tan } = Math, T = LQ3.kit.coins.T;
  const DUR = 3, LANDS = [.31, .56, .77, .945, 1.09, 1.205, 1.295, 1.365], N = LANDS.length, H = N * T, FULL = LANDS[N - 1], SHUT = [FULL + .02, FULL + .09];
  const HIT = 1.84, OFF = 2.2, CLEAR = [2.32, 2.7], FLY = DUR + LANDS[0] - OFF, SEED = 1.62494, GAP = 1.2;      // with this seed the first coin lies dead centre
  const kick = (u, w, z) => (u <= 0 ? 0 : exp(-z * u) * sin(w * u));

  // the middle of the line: the coin is caught, held for a blink and thrown; then it rings out
  const DIP = .98, CATCH = .158;
  const dip = (t) => { const a = t - HIT, b = OFF - t; return a <= 0 || b <= 0 ? 0 : -DIP * (1 - pow(max(0, 1 - a / CATCH), 2.6)) * (1 - pow(max(0, 1 - b / CATCH), 2.6)); };
  const ring = (t) => .47 * kick(t - OFF, 34, 8), give = (t) => dip(t) + ring(t);
  // the rest of it: pulled taut between two far points (reach: how far away they are) while the coin is on it, then waves run off to both sides
  const soft = (u) => 1 - exp(-u * u), bend = (t, reach) => (x) => { const far = max(0, abs(x) - 1); return dip(t - far / 60) * pow(max(0, 1 - far / reach), 1.3) + ring(t - far / 17) * soft((t - OFF - far / 17) / (1e-4 + .02 * min(1, far))) * exp(-.06 * far) + .05 * kick(t - SHUT[1] - far / 17, 40, 9); };

  const coin = (y, turn, way, id) => ({ M: M.chain(M.t(0, y + T / 2, 0), M.ry(way), M.rx(turn), M.ry(-way), M.t(0, -T / 2, 0)), n: 1, id, seed: SEED });
  const flips = (u) => { const a = .09; return -6 * PI * (u < a ? u * u / (2 * a) : u - a / 2) / (1 - a / 2); };      // three on the way up and down; it leaves the line flat

  function frame(t, asp, shift = 0) {
    t = ((t % DUR) + DUR) % DUR; const stacks = [], wide = asp * (1 - min(.5, abs(shift))), tall = ss(1.1, .5, wide);
    // the stack: it dips a little under every coin, a lot under the last one, and never stands above the line
    let n = 0, low = 0; LANDS.forEach((L, i) => { if (t < L) return; n++; low += (i === N - 1 ? .1 : .05) * abs(kick(t - L, 24, 10)); });
    const gone = cl((t - CLEAR[0]) / (CLEAR[1] - CLEAR[0]));
    if (n && gone < 1) stacks.push({ M: M.t(0, min(0, give(t)) - low - (H + .05) * pow(gone, 2.1), 0), n, seed: SEED, sunk: true });
    // coins on their way down, all from the same height, each a little flatter than the one before. Up there none is in the picture, however tall that is
    const g = 32 + 14 * ss(.75, .5, wide), v = g * FLY / 2 - H / FLY, TOP = H + v * v / (2 * g);
    LANDS.forEach((L, i) => { if (!i) return; const s = L - t, S = sqrt(2 * (TOP - i * T) / g); if (s <= 0 || s > S) return; stacks.push(coin(TOP - g / 2 * (S - s) ** 2, [2.4, -2.2, 1.9, -1.6, 1.3, -1, .7][i - 1] * s / S, .5 - i * .7, i)); });
    // one coin too many. Thrown off the line it is in the air until the next round begins, and is the first to land there
    if (t > HIT && t < OFF) stacks.push(coin(H + give(t), 0, 0, 0));
    else { const s = t >= OFF ? t - OFF : t < LANDS[0] ? t + DUR - OFF : -1, a = HIT - t; if (s >= 0) stacks.push(coin(H + v * s - g / 2 * s * s, flips(s / FLY), .35, 0)); else if (a > 0 && a < v / g) stacks.push(coin(H + v * a - g / 2 * a * a, 22 * pow(a, 1.6), .35, 0)); }

    // the camera: level with the line; it leans in while the stack grows, is knocked by the last coin and looks up after it
    const up = t < OFF ? 1 - s5(-.14, LANDS[0] + .08, t) : s5(OFF, OFF + .4, t) - s5(-.14, LANDS[0] + .08, t - DUR);
    const d = 6.7 - .8 * s5(LANDS[0], HIT, t) + .8 * s5(OFF, DUR, t) + .16 * kick(t - HIT, 16, 7), pitch = -4 - 3.6 * tall + 3.2 * up + .5 * kick(t - FULL, 34, 12) - .9 * kick(t - HIT, 22, 9);
    const f = min(2.55, wide * 3.6), half = asp * d / f, out = half * (1 + abs(shift)) + .4;
    // the line comes in from both sides, waits with an opening one coin wide, snaps shut when the stack is full, and runs off again. While it holds the coin it ends at the coin's sides
    const held = t > HIT && t < OFF, gap = held ? 1.03 : mix(mix(out, GAP, 1 - pow(1 - cl((t - .3) / .5), 3)), 0, ss(...SHUT, t)) + out * pow(cl((t - CLEAR[0] - .03) / .33), 2);
    return { cam: { eye: [0, H, d], at: [0, H + d * tan(pitch * LQ3.RAD), 0], f, roll: 0 }, stacks,
      line: { y: H, w: 2.4 + 2 * kick(t - SHUT[0], 14, 12), near: held ? .6 : t > HIT && t < OFF + .03 ? 0 : 1.2, ink: t > .3 && gap < out ? 1 : 0, span: out + .2, gap, bend: bend(t, min(5.6, 1.12 * half)) },
      style: { flow: 2 * t / DUR, time: 0, ripples: ss(0, .16, t) * (1 - ss(CLEAR[1] - .12, CLEAR[1] + .01, t)), hills: 1 } };
  }
  return { kits: ["coins"], dur: DUR, poster: 2.25, frame };
})();
