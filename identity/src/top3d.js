/* Flat things on a table, seen from straight above, for scenes that name the "top" kit. The table is the plane z = 0 and the camera looks along -z.
     state.area  [[x, y], …]                                 a closed outline around the middle of the table; ripples stay out of it
     state.line  { paths: [[[x, y], …], …], closed, w, ink } a bold line through the points of every path, with round ends unless they are closed
     state.coins [{ x, y, r, turn, ink, over }]              coins lying flat: a milled border, a ring, and waves that turn with the coin; `over` ones cover the line */
LQ3.kit.top = (() => {
  const { sin, cos, PI, hypot, max, min } = Math;
  const src = ({ LINES }) => ({
    disc: [`layout(location=0) in vec4 aC; layout(location=1) in float aI; uniform mat4 uVP; uniform float uPx, uEdge; out vec2 vP; flat out vec3 fC;
void main(){ vP = (vec2(gl_VertexID & 1, gl_VertexID >> 1)*2. - 1.)*(1. + (uEdge + 2.)*uPx/aC.z); fC = vec3(aC.z/uPx, aC.w, aI); gl_Position = uVP*vec4(aC.xy + vP*aC.z, 0., 1.); }`,
      LINES + `in vec2 vP; flat in vec3 fC; layout(location=0) out vec4 o; uniform float uEdge, uLw; uniform bool uClear;
float ln(float d, float w){ return 1. - smoothstep(w*.5 - .5, w*.5 + .5, abs(d)); }
void main(){ float r = length(vP), R = fC.x, d = (r - 1.)*R;      // d: pixels outside the edge of the coin
  if (d > uEdge + (uClear ? 0. : .5)) discard; if (uClear) { o = vec4(0., 1., 0., 1.); return; }
  float s = sin(fC.y), c = cos(fC.y); vec2 q = vec2(c*vP.x + s*vP.y, c*vP.y - s*vP.x);
  float n = 48., u = fract(atan(q.y, q.x)/6.2831853*n), gap = 6.2831853*r*R/n, k = ln((.5 - abs(u - .5))*gap, uLw)*smoothstep(2.5, 5., gap/uLw)*smoothstep(-.5, .5, (r - .875)*R)*smoothstep(-.5, .5, (.95 - r)*R);
  k = max(k, max(ln((r - .8)*R, uLw*1.25), iso((q.y + .035*sin(q.x*9. + 1.))/.155 + .5, uLw)*smoothstep(.67, .62, r)));
  k = max(k*fC.z, smoothstep(-1.6, -.6, d)*(1. - smoothstep(uEdge - .5, uEdge + .5, d))); o = vec4(k, 1., 0., 1.); }`],
    flat: [`layout(location=0) in vec2 aP; uniform mat4 uVP; void main(){ gl_Position = uVP*vec4(aP, 0., 1.); }`, `layout(location=0) out vec4 o; uniform vec4 uC; void main(){ o = uC; }`],
  });

  // one strip of triangles for all paths, W to either side of the points; open ones get round ends
  const strip = (paths, closed, W) => {
    const o = [];
    for (const p of paths) {
      const n = p.length, from = o.length; if (n < 2) continue;
      const dir = (i) => { const a = p[closed ? (i - 1 + n) % n : max(0, i - 1)], b = p[closed ? (i + 1) % n : min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
      const add = ([x, y], [u, v], along, side) => { const q = [x + (u * along - v * side) * W, y + (v * along + u * side) * W, x + (u * along + v * side) * W, y + (v * along - u * side) * W]; if (from && o.length === from) o.push(o[from - 2], o[from - 1], q[0], q[1]); o.push(...q); };
      if (!closed) for (let j = 0; j < 8; j++) add(p[0], dir(0), -cos(j / 8 * PI / 2), sin(j / 8 * PI / 2));
      for (let i = 0; i < n + (closed ? 1 : 0); i++) add(p[i % n], dir(i % n), 0, 1);
      if (!closed) for (let j = 1; j <= 8; j++) add(p[n - 1], dir(n - 1), sin(j / 8 * PI / 2), cos(j / 8 * PI / 2));
    }
    return o;
  };

  const make = ({ gl, P, vao, attr }) => {
    const inst = gl.createBuffer(), verts = gl.createBuffer(), discs = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, inst); attr(0, 4, 20, 0, 1); attr(1, 1, 20, 16, 1); }), flat = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, verts); attr(0, 2, 8, 0); });
    return (st, { h, dpr, c, VP, k, lw, halo }) => {
      const px = 2 * c.eye[2] / (c.f * h), l = st.line && st.line.ink > 0 ? st.line : null, w = l ? lw * l.w / 2 : 0, area = st.area, under = (st.coins || []).filter((q) => !q.over), over = (st.coins || []).filter((q) => q.over), thin = (k.line ?? 1.3) * dpr;
      const disc = (coins, clear, edge) => {
        if (!coins.length) return; const u = P.disc.u; gl.useProgram(P.disc.p); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform1f(u.uPx, px); gl.uniform1f(u.uEdge, edge); gl.uniform1f(u.uLw, thin); gl.uniform1i(u.uClear, clear); gl.bindVertexArray(discs);
        gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(coins.flatMap((q) => [q.x, q.y, q.r, q.turn || 0, q.ink ?? 1])), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, coins.length);
      };
      const shape = (v, mode, ink) => { if (!v.length) return; const u = P.flat.u; gl.useProgram(P.flat.p); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform4f(u.uC, ink, 1, 0, 1); gl.bindVertexArray(flat); gl.bindBuffer(gl.ARRAY_BUFFER, verts); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW); gl.drawArrays(mode, 0, v.length / 2); };
      // first a clean margin around everything, then the ink; coins on their way across the line come last
      if (area) { const n = area.length, m = area.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]); shape([m, ...area, area[0]].flat(), gl.TRIANGLE_FAN, 0); shape(strip([area], true, (halo + w - lw) * px), gl.TRIANGLE_STRIP, 0); }
      if (l && !area) shape(strip(l.paths, l.closed, (halo + w - lw) * px), gl.TRIANGLE_STRIP, 0);
      disc(under, true, halo); disc(under, false, lw); if (l) shape(strip(l.paths, l.closed, w * px), gl.TRIANGLE_STRIP, l.ink); disc(over, true, halo); disc(over, false, lw);
    };
  };
  return { src, make };
})();
