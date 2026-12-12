/* Liquid contour engine.
   Every scene returns a signed distance field f(x, y) for its shapes at time t (units: 1 = 1% of the tile's short side,
   origin at the centre, y down). The engine wobbles the field with noise, then draws its contour rings with marching squares.
   Everything is a pure function of time, so a scene can play live or be recorded frame by frame. */
const LQ = (() => {
  // ---------- 2D simplex noise ----------
  const perm = new Uint8Array(512), grad = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]];
  { const p = []; let s = 1337; for (let i = 0; i < 256; i++) p[i] = i; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) perm[i] = p[i & 255]; }
  const F2 = .5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
  function noise(x, y) {
    const s = (x + y) * F2, i = Math.floor(x + s), j = Math.floor(y + s), t = (i + j) * G2;
    const x0 = x - i + t, y0 = y - j + t, i1 = x0 > y0 ? 1 : 0, j1 = 1 - i1;
    const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2, x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2, ii = i & 255, jj = j & 255;
    let n = 0, q;
    q = .5 - x0 * x0 - y0 * y0; if (q > 0) { const g = grad[perm[ii + perm[jj]] & 7]; q *= q; n += q * q * (g[0] * x0 + g[1] * y0); }
    q = .5 - x1 * x1 - y1 * y1; if (q > 0) { const g = grad[perm[ii + i1 + perm[jj + j1]] & 7]; q *= q; n += q * q * (g[0] * x1 + g[1] * y1); }
    q = .5 - x2 * x2 - y2 * y2; if (q > 0) { const g = grad[perm[ii + 1 + perm[jj + 1]] & 7]; q *= q; n += q * q * (g[0] * x2 + g[1] * y2); }
    return 70 * n;
  }

  // ---------- helpers ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, k) => a + (b - a) * k;
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const ease = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
  const pour = (x) => { x = clamp(x); return 1 - Math.pow(1 - x, 3); };
  const easeIn = (x) => { x = clamp(x); return x * x * x; };
  const bump = (t, a, b) => Math.sin(Math.PI * seg(t, a, b));
  const presence = (t, dur, inn = .9, out = .9) => ease(seg(t, 0, inn)) * (1 - ease(seg(t, dur - out, dur)));
  const S = {
    circle: (x, y, cx, cy, r) => { const dx = x - cx, dy = y - cy; return Math.sqrt(dx * dx + dy * dy) - r; },
    box: (x, y, cx, cy, hx, hy, r) => { const qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r, mx = qx > 0 ? qx : 0, my = qy > 0 ? qy : 0; return Math.sqrt(mx * mx + my * my) + Math.min(Math.max(qx, qy), 0) - r; },
    capsule: (x, y, ax, ay, bx, by, r) => { const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay, h = clamp((px * dx + py * dy) / (dx * dx + dy * dy || 1)), ex = px - dx * h, ey = py - dy * h; return Math.sqrt(ex * ex + ey * ey) - r; },
    smin: (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); },
    ring: (d, w) => Math.abs(d) - w,
  };

  // ---------- renderer ----------
  function mount(canvas, scene, theme = {}) {
    const ctx = canvas.getContext("2d");
    const bg = theme.bg || "#004fff", ink = theme.ink || "#061033", gapU = theme.gap || 2.5;
    let F = null, G = null, Hf = null, nx = 0, ny = 0;
    function render(t) {
      const W = canvas.clientWidth || 1600, H = canvas.clientHeight || 900, dpr = Math.min(2, devicePixelRatio || 1);
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
      const bd = (typeof scene.bounds === "function" ? scene.bounds(W, H) : scene.bounds) || [-45, 45, -45, 45], u = Math.min(W / (bd[1] - bd[0]), H / (bd[3] - bd[2]));
      // theme.shift(W, H) moves the scene sideways by a fraction of the half-width (to clear room for text); the scene
      // is told the frame is that much wider so whatever enters or leaves still does so out of sight
      const sh = theme.shift ? theme.shift(W, H) : 0, X0 = W / 2 / u, sx = sh * X0;
      const ox = (bd[0] + bd[1]) / 2 - sx, oy = (bd[2] + bd[3]) / 2, X = X0 + Math.abs(sx), Y = H / 2 / u;
      const cell = (typeof scene.cell === "function" ? scene.cell(W, H) : scene.cell) || Math.max(4, Math.min(W, H) / 170), cx = Math.ceil(W / cell) + 1, cy = Math.ceil(H / cell) + 1;
      const st = scene.frame(t, X, Y, cell / u);                     // the 4th argument: one grid cell, in scene units
      if (cx !== nx || cy !== ny) { nx = cx; ny = cy; F = new Float32Array(nx * ny); G = new Float32Array(nx * ny); Hf = new Float32Array(nx * ny); }
      const hasBg = (st.bg ?? .6) > 0, LVmax = st.levels ? Math.max(...st.levels) : 0, BGC = st.bgClear ?? 8, warp = st.warp ?? .6, wf = typeof warp === "function", ts = t * (st.flow ?? .12), wq = st.wfreq ?? .07, dq = st.detail ?? .16, bq = st.bgfreq ?? .028;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const x = (i * cell - W / 2) / u + ox, y = (j * cell - H / 2) / u + oy, a = wf ? warp(x, y) : warp;
        let wx = x, wy = y, det = 0;
        if (a > 0) { wx += a * noise(x * wq + ts, y * wq - ts * .6); wy += a * noise(x * wq + 17.3 - ts * .7, y * wq + ts); if (dq) det = a * dq * noise(x * .26 - ts * 2, y * .26 + ts * 1.6); }
        F[j * nx + i] = st.f(wx, wy) + det;
        if (st.g) Hf[j * nx + i] = st.g(wx, wy) + det;
        if (!hasBg) continue;
        G[j * nx + i] = noise(x * bq + ts * .25 + 50, y * bq - ts * .2);
        if (st.levels) { const near = Math.min(F[j * nx + i], st.g ? Hf[j * nx + i] : 1e9) - LVmax; G[j * nx + i] -= 1.4 * ease(1 - near / BGC); }
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      const gap = (st.gap ?? gapU), kin = st.kin ?? 5, kout = st.kout ?? 3, gx = cell;
      const paths = new Map(), bgp = [];
      const add = (arr, a, b, c, d, L, i, j) => {
        // a TL, b TR, c BR, d BL; crossings on top, right, bottom, left
        const p = [];
        const x0 = i * gx, y0 = j * gx;
        if ((a > L) !== (b > L)) p.push(x0 + gx * (L - a) / (b - a), y0);
        if ((b > L) !== (c > L)) p.push(x0 + gx, y0 + gx * (L - b) / (c - b));
        if ((d > L) !== (c > L)) p.push(x0 + gx * (L - d) / (c - d), y0 + gx);
        if ((a > L) !== (d > L)) p.push(x0, y0 + gx * (L - a) / (d - a));
        if (p.length === 4) arr.push(p[0], p[1], p[2], p[3]);
        else if (p.length === 8) {
          const m = (a + b + c + d) / 4;
          if ((m > L) === (a > L)) arr.push(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7]);
          else arr.push(p[0], p[1], p[6], p[7], p[2], p[3], p[4], p[5]);
        }
      };
      const GS = st.gstep || 0, GL = GS ? Array.from({ length: st.gcount }, (_, k) => k * GS) : st.glevels || [0], GA = GL.map((L) => (st.galpha ? st.galpha(L) : 1)), gp = GL.map(() => []), LV = st.levels || null, far = LV ? Math.max(...LV) + (st.bgClear ?? 5) : (kout + 1.5) * gap, bgOn = st.bg ?? .6, bgL = st.bgLevels || [.46, .52];
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const k0 = j * nx + i, a = F[k0], b = F[k0 + 1], c = F[k0 + nx + 1], d = F[k0 + nx];
        let lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d);
        if (st.g) { const ha = Hf[k0], hb = Hf[k0 + 1], hc = Hf[k0 + nx + 1], hd = Hf[k0 + nx], glo = Math.min(ha, hb, hc, hd), ghi = Math.max(ha, hb, hc, hd); const ka = GS ? Math.max(0, Math.ceil(glo / GS)) : 0, kb = GS ? Math.min(GL.length - 1, Math.floor(ghi / GS)) : GL.length - 1; for (let k = ka; k <= kb; k++) if (GA[k] > .01 && glo < GL[k] && ghi > GL[k]) add(gp[k], ha, hb, hc, hd, GL[k], i, j); lo = Math.min(lo, glo); }
        if (LV) { for (let k = 0; k < LV.length; k++) if (LV[k] > lo && LV[k] < hi) { let arr = paths.get(k); if (!arr) paths.set(k, (arr = [])); add(arr, a, b, c, d, LV[k], i, j); } }
        else { const ks = Math.max(-kin, Math.ceil(lo / gap)), ke = Math.min(kout, Math.floor(hi / gap));
        for (let k = ks; k <= ke; k++) { let arr = paths.get(k); if (!arr) paths.set(k, (arr = [])); add(arr, a, b, c, d, k * gap, i, j); } }
        if (bgOn > 0 && (LV || lo > far)) { const ga = G[k0], gb = G[k0 + 1], gc = G[k0 + nx + 1], gd = G[k0 + nx]; for (const L of bgL) add(bgp, ga, gb, gc, gd, L, i, j); }
      }
      ctx.strokeStyle = ink; ctx.lineWidth = theme.lw || 1.25; ctx.lineCap = "round";
      const stroke = (arr, alpha) => { if (!arr.length) return; ctx.globalAlpha = alpha; ctx.beginPath(); for (let q = 0; q < arr.length; q += 4) { ctx.moveTo(arr[q], arr[q + 1]); ctx.lineTo(arr[q + 2], arr[q + 3]); } ctx.stroke(); };
      for (const [k, arr] of paths) stroke(arr, LV ? 1 : k > 0 ? 1 - (k / (kout + 1)) * .75 : 1);
      for (let k = 0; k < GL.length; k++) stroke(gp[k], GA[k]);
      stroke(bgp, (LV ? 1 : .32) * bgOn);
      // open strokes (hairs and the like), given in field coordinates; each point is moved through the inverse of the
      // domain warp so it stays glued to the warped contours around it
      if (st.lines && st.lines.length) {
        const D = (x, y) => { const a = wf ? warp(x, y) : warp; return a > 0 ? [a * noise(x * wq + ts, y * wq - ts * .6), a * noise(x * wq + 17.3 - ts * .7, y * wq + ts)] : [0, 0]; };
        ctx.globalAlpha = 1; ctx.lineJoin = "round"; ctx.beginPath();
        for (const ln of st.lines) for (let q = 0; q < ln.length; q += 2) {
          let x = ln[q], y = ln[q + 1];
          for (let it = 0; it < 3; it++) { const w = D(x, y); x = ln[q] - w[0]; y = ln[q + 1] - w[1]; }
          const px = (x - ox) * u + W / 2, py = (y - oy) * u + H / 2;
          if (q) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    return { render, dur: scene.dur, every: scene.every || 2, poster: scene.poster ?? scene.dur * .6 };
  }

  return { noise, clamp, lerp, seg, ease, pour, easeIn, bump, presence, S, mount };
})();
