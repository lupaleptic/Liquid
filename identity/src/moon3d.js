/* The moon, the coin and the sea, for scenes that name the "moon" kit.
   The moon is a ball of slices. One piece of geometry is a slice, a coin or a drop, and anything in between.
     state.pieces [{ M, coin, drop, seed, lon, front, back, ink, home }]   state.ghost { c, r, ink, solid }
     state.sea { y, t, swell, ink, reveal, taps, moon }        state.rings [{ p, r, h, w }]   state.drops [{ p, v, r }] */
LQ3.kit.moon = (() => {
  // a shared look for the ball: big plains and rims first, small ones on top. [longitude, latitude, radius] in degrees
  const CRATERS = [[-38, 30, 20], [75, -9, 14.5], [128, 24, 19], [-104, -20, 18], [-158, 28, 15], [178, -32, 17], [16, -36, 14], [95, 42, 11], [-72, 50, 9], [-56, -46, 13], [24, 40, 10.5], [108, -48, 12], [-122, 34, 10], [150, 60, 10], [-14, -66, 11], [-140, -52, 11],
    [20, 6, 7.5], [48, 22, 5], [-61, -6, 9], [44, -30, 6], [-24, -16, 5.5], [104, 4, 6], [146, -6, 7.5], [-90, 16, 6], [-128, 2, 5], [0, 64, 6], [56, 54, 7], [62, -56, 7], [134, -26, 4.5], [-172, -4, 6], [-26, 62, 4.5], [-36, -30, 3.5], [8, 22, 3.5], [36, -8, 3.5], [-66, 24, 4], [88, 18, 4], [116, -10, 3.5], [160, 14, 4], [-148, 4, 3.5], [-76, -44, 4], [-6, -44, 3.5]];
  // The moon's lines run level and part around every crater like a stream around a stone; each rim lies halfway between two
  // lines, so none ever touches it. LV: the level at each rim. NEAR: the craters whose lines reach each slice, packed in threes
  const { sin, cos, min, max, hypot, floor } = Math, CR = CRATERS.map(([lo, la, r]) => { const a = lo * LQ3.RAD, b = la * LQ3.RAD; return [sin(a) * cos(b), sin(b), cos(a) * cos(b), 2 * sin(r * LQ3.RAD / 2)]; }), LV = [], deep = (r) => (r < .15 ? 1.47 : r < .26 ? 2.45 : 3.45);
  const level = (q, n) => { let v = 16 * q[1]; for (let i = 0; i < n; i++) { const [x, y, z, r] = CR[i], d = hypot(q[0] - x, q[1] - y, q[2] - z) / r; if (d < 2.6) { const f = min(1, max(0, d - 1.6)); v = LV[i][0] + (d < 1 ? (1 - d) * deep(r) : (v - LV[i][0]) * (1 - (1 - f * f * (3 - 2 * f)) / (d * d * d))); } } return v; };
  CR.forEach((c, i) => { LV[i] = [floor(level(c, i)) + .5, deep(c[3])]; });
  const reach = (slot) => { const L = []; CR.forEach(([x, y, z, r], i) => { let m = 9; for (let la = -90; la <= 90; la += 3) for (let lo = slot * 30; lo <= slot * 30 + 30; lo += 3) { const a = lo * LQ3.RAD, b = la * LQ3.RAD; m = min(m, hypot(sin(a) * cos(b) - x, sin(b) - y, cos(a) * cos(b) - z)); } if (m < 2.6 * r + .05) L.push(i); }); return L; };
  const NEAR = [...Array(12)].map((_, s) => { const L = reach(s); while (L.length < 15) L.push(63); return [0, 5, 10].map((o) => L.slice(o, o + 5).reduce((v, i, k) => v + i * 64 ** k, 0)); });

  const src = ({ LINES, GROW }) => {
    const NOISE = `vec3 h3(vec3 p){ p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return -1. + 2.*fract(sin(p)*43758.5453); }
float ns(vec3 p){ vec3 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6. - 15.) + 10.); vec2 e = vec2(0., 1.);
  #define Q(a) dot(h3(i + a), f - a)
  return mix(mix(mix(Q(e.xxx), Q(e.yxx), u.x), mix(Q(e.xyx), Q(e.yyx), u.x), u.y), mix(mix(Q(e.xxy), Q(e.yxy), u.x), mix(Q(e.xyy), Q(e.yyy), u.x), u.y), u.z); }\n`;
    // lines at whole values of v; far away every second one goes, then every second one of those, so they never crowd (gap: pixels between two)
    const LOD = `float ln(float v, float f, float w){ return (1. - smoothstep(w*.5 - .5, w*.5 + .5, abs(fract(v - .5) - .5)/max(f, 1e-6)))*(1. - smoothstep(.3, .6, f)); }
float lines(float v, float w, float gap){ float f = fwidth(v), L = max(0., log2(max(f*gap, 1e-5))), l = floor(L), s = exp2(-l); return max(ln(v*s*.5, f*s*.5, w), ln(v*s, f*s, w)*(1. - (L - l))); }\n`;
    // is this point hidden by the moon, full or empty? (v: from the point to the eye)
    const HID = `uniform vec4 uBall; uniform vec3 uEye; bool hid(vec3 v){ float L = length(v); vec3 d = -v/L, c = uBall.xyz - uEye; float b = dot(c, d), h = uBall.w*uBall.w - dot(c, c) + b*b; return uBall.w > 0. && h > 0. && b > 0. && b - sqrt(h) < L; }\n`;
    // the water's height and slope: four long waves, and rings spreading from up to twelve places where something hit it
    const SEA = `uniform float uT, uSw, uY; uniform vec4 uTap[12];
vec3 wave(vec2 p, vec2 d, float k, float w, float a){ float f = dot(p, d)*k + uT*w; return a*vec3(sin(f), k*d*cos(f)); }
vec3 water(vec2 p){ vec3 o = (wave(p, vec2(.8, .6), .17, .9, .5) + wave(p, vec2(-.5, .866), .26, 1.2, .3) + wave(p, vec2(.17, -.985), .41, 1.7, .17) + wave(p, vec2(-.95, -.31), .63, 2.2, .1))*uSw;
  for (int i = 0; i < 12; i++) { vec4 q = uTap[i]; if (q.w <= 0.) continue; vec2 e = p - q.xy; float d = length(e) + 1e-3, F = 2. + 17.*q.z/(1. + .35*q.z), x = F - d; if (x < 0. || x > 26.) continue; float l = 3. + 3.*q.z, g = .2*q.w*exp(-1.3*q.z)*exp(-x/l)*smoothstep(0., 1.6, x), k = 2.1; o += g*vec3(sin(k*x), -k*cos(k*x)*e/d); } return o; }
// how far the water has travelled from the nearest source: the point below the moon, or wherever something hit
float field(vec2 p, vec2 mid){ float f = distance(p, mid); for (int i = 0; i < 12; i++) { vec4 q = uTap[i]; if (q.w <= 0.) continue; float g = distance(q.xy, mid) - q.w*17.*(1. - exp(-3.2*q.z))*exp(-.42*q.z) + distance(p, q.xy)*1.16, h = max(5. - abs(f - g), 0.)/5.; f = min(f, g) - h*h*1.25; } return f; }\n`;
    // a piece: a slice, a coin, a drop, and anything in between
    const PIECE = GROW + `layout(location=0) in vec3 aL; layout(location=1) in vec4 aR; layout(location=2) in vec4 i0; layout(location=3) in vec4 i1; layout(location=4) in vec4 i2; layout(location=5) in vec4 iX; layout(location=6) in vec4 iY;
const float AL = ${(Math.PI / 12).toFixed(6)}, EP = .013; const uvec3 LS[12] = uvec3[](${NEAR.map((v) => `uvec3(${v.map((q) => q + "u").join(",")})`).join(", ")});
out vec3 vN, vV, vB, vC, vZ; out float vD; flat out vec4 fX, fY; flat out uvec3 fL; flat out float fM;
void main(){ float k = aR.x, a = aR.y, m = aR.z, h = aR.w*3.14159265, c = cos(aL.x), s = sin(aL.x), sg = a < 0. ? -1. : 1.;
  // a slice of the ball: axis along y, crust towards z, the rim rounded off
  float cx = sqrt(max(0., 1. - aL.y*aL.y)), e0 = EP*smoothstep(0., .15, cx), R = 1. - e0, r0 = e0/sin(AL), y = R*aL.y, an = a*(AL - .0004), rh = aL.z > 0. ? 0. : -r0*cos(an) + sqrt(max(0., R*R - y*y - r0*r0*sin(an)*sin(an)));
  vec2 b = mix(vec2(.44, 0.), vec2(rh, y), k); float ep = EP*smoothstep(0., .15, b.x + r0*k); r0 = ep/sin(AL);
  vec3 p = vec3(b.x*sin(an), b.y, r0 + b.x*cos(an)), n = normalize(mix(vec3(sg*cos(AL), 0., -sin(AL)), normalize(mix(p, vec3(0., 0., -1.), aL.z)), m)); p += n*ep; vB = p;
  // a coin lying in the same plane, and a drop
  vec3 nc = normalize(mix(vec3(sg, 0., 0.), vec3(0., s, c), m)), q = vec3(a*.085, k*.93*s, k*.93*c) + nc*.07; vC = vec3(q.x, q.y, q.z); vec3 d = vec3(cos(h), sin(h)*s, sin(h)*c), dz = mix(vec3(1.), vec3(.25, .97, .5), iX.w); vD = d.y;
  p = mix(mix(p, q, iX.x), d*dz + vec3(0., 0., .52*iX.w), iX.y); n = normalize(mix(mix(n, nc, iX.x), normalize(d/dz), iX.y));
  mat4x3 T = transpose(mat3x4(i0, i1, i2)); vec3 w = T*vec4(p, 1.); n = normalize(mat3(T)*n); vN = n; vV = uEye - w; vZ = vec3(m, a, aL.z); fX = iX; fY = iY;
  fM = m < .5 || (m < .51 && a > 0.) ? 1. : 0.; fL = LS[int(mod(floor(iX.z*1.9098593), 12.))];      // on a cut face or not; the craters to look at
  float lo = iX.z; vB = vec3(cos(lo)*vB.x + sin(lo)*vB.z, vB.y, cos(lo)*vB.z - sin(lo)*vB.x);
  gl_Position = uW > 0. ? growz(w, side(w, n), uZ*mix(.03, 1., iY.w)) : uVP*vec4(w, 1.); }`;
    return {
      rim: [PIECE, `in vec3 vN, vV; layout(location=0) out vec4 o; uniform vec4 uC; void main(){ float nv = dot(normalize(vN), normalize(vV)); if (nv > max(0., 3.*fwidth(nv))) discard; o = uC; }`],
      piece: [PIECE,
        LINES + NOISE + `in vec3 vN, vV, vB, vC, vZ; in float vD; flat in vec4 fX, fY; flat in uvec3 fL; flat in float fM; layout(location=0) out vec4 o; uniform float uLw, uDpr; uniform vec3 uSun; uniform vec4 uCr[${CR.length}]; uniform vec2 uLv[${CR.length}];
${LOD}// the crust: x counts the lines, y is their ink, z the ink of the crater rims
vec3 crust(vec3 p, float w){ vec3 q = p + .022*vec3(ns(p*3.1), ns(p*3.1 + 7.), ns(p*3.1 + 13.)), qx = dFdx(q), qy = dFdy(q); float v = 16.*q.y, m = 1., k = 0., a = 1.;
  for (int j = 0; j < 15; j++) { int i = int(((j < 5 ? fL.x : j < 10 ? fL.y : fL.z) >> uint(6*(j % 5))) & 63u); if (i == 63) break; vec4 C = uCr[i]; vec2 L = uLv[i]; vec3 e = q - C.xyz; float D = length(e) + 1e-5, r = C.w, d = D/r; if (d > 2.6) continue; float f = (abs(dot(e, qx)) + abs(dot(e, qy)))/(D*r) + 1e-6;
    if (d < 1.) { v = L.x + (1. - d)*L.y; m = k = 0.; a = smoothstep(-.35, .45, (e.y - .5*e.x*C.z + .5*e.z*C.x)/r); } else { v = mix(L.x, v, 1. - (1. - smoothstep(1.6, 2.6, d))/(d*d*d)); m *= smoothstep(1., 2., d); k *= smoothstep(1., 1.15, d); }
    k = max(k, (1. - smoothstep(w*.5 - .5, w*.5 + .5, abs(d - 1.)/f))*smoothstep(3.5, 7., 1./(f*uDpr))); }
  return vec3(v + m*(1.1*ns(p*1.6 + 4.) + .7*ns(p*3.4)), a, k); }
void main(){ float co = fX.x, dr = fX.y, drop = vD*2.2 + .5, G = 5.*uDpr, k;
  if (fM < .5) {      // the crust of a slice, the edge of a coin, a drop
    float lw = uLw*(1.05 - .4*dot(normalize(vN), uSun)); vec3 K = co < .6 && dr < 1. ? crust(normalize(vB), lw) : vec3(0., 1., 0.);
    k = max(lines(mix(K.x, drop, dr), lw, G)*mix(K.y, 1., dr)*(1. - smoothstep(.2, .6, co)), max(K.z*(1. - smoothstep(.1, .5, dr))*(1. - smoothstep(.1, .4, co)), iso(atan(vC.y, vC.z)*9.549, uLw)*smoothstep(.4, .75, co)));
  } else {            // a cut face, the face of a coin
    float rc = length(vC.yz), r = length(vB), a = r + .055*ns(vB*2.3 + 2.) + .02*ns(vB*5.1);
    k = lines(mix(mix(7.*pow(max(a, 0.), 1.6) + .5, (vC.y + .035*sin(vC.z*9. + 1.))/.155 + .5, smoothstep(.1, .9, co)), drop, dr), uLw, G)*mix(1., smoothstep(.65, .6, rc), smoothstep(.55, .95, co))*mix(1., smoothstep(.05, .16, r), 1. - max(co, dr));
    k = max(mix(k, k*smoothstep(.9, .87, r), 1. - max(co, dr)), at0(r - .925, uLw*1.5)*(1. - smoothstep(0., .4, max(co, dr))));
    k = max(k, max(at0(rc - .84, uLw*1.2), at0(rc - .7, uLw))*smoothstep(.5, .9, co));
  }
  float edge = at0(vZ.x - .5, 1.9*uDpr)*(vZ.y > 0. ? fY.x : fY.y)*(1. - vZ.z*step(vZ.y, 0.))*(1. - smoothstep(.45, .85, dr));
  o = vec4(max(k, edge)*fY.z, 1., 0., 1.); }`],
      // the sea: a fan of water around the eye, out to the horizon. Its lines are rings around the point below the moon, bent
      // into contour lines by every wave; they thin out with distance, and grow bold where the moon is mirrored
      sea: [GROW + SEA + `layout(location=0) in vec2 aQ; uniform vec2 uFan; out vec3 vW;
void main(){ float h = max(.4, uEye.y - uY), r = aQ.y < .001 ? 0. : exp(mix(log(.03*h), log(2e4), aQ.y)), a = uFan.x + (aQ.x*2. - 1.)*uFan.y; vec2 p = uEye.xz + r*vec2(sin(a), cos(a)); vW = vec3(p.x, uY + water(p).x*exp(-r*.006), p.y); vec4 c = uVP*vec4(vW, 1.); c.z = min(c.z, c.w*.99999); gl_Position = c; }`,
        LINES + LOD + SEA + `in vec3 vW; layout(location=0) out vec4 o; uniform vec3 uEye, uMid; uniform vec2 uR; uniform vec4 uMoon, uCoin; uniform float uF, uLw, uDpr, uInk, uRev, uLit[12], uSpin, uHor, uGain, uRings, uFlow, uClr;
void main(){ vec2 p = vW.xz; vec3 w = water(p); float h = max(.4, uEye.y - uY), D = distance(p, uEye.xz), sc = uF*uR.y*.5, below = h/sqrt(D*D + h*h)*sc, rho = length(p - uMid.xy);
  float gap = uDpr*clamp(4. + 1.1*sqrt(below/uDpr), 4., 24.), px = (D*D + h*h)/(h*sc), v = uRings*(field(p, uMid.xy) - uFlow) + uGain*w.x*(1. - smoothstep(.35, 2.2, px*3.)), L = log2(max(uRings*px*gap, 1e-5)), l = floor(L), fr = L - l;
  // the mirror: follow the ray up from the water and see what it meets
  vec3 I = normalize(vW - uEye), N = normalize(vec3(-w.y, 1., -w.z)), Q = reflect(I, N), C = uMoon.xyz - vW; float bo = 0., b = dot(C, Q), d2 = dot(C, C) - b*b, r2 = uMoon.w*uMoon.w;
  if (b > 0. && d2 < r2) { vec3 q = Q*(b - sqrt(r2 - d2)) - C; bo = uLit[int(mod(floor((atan(q.x, q.z) - uSpin)*1.9098593), 12.))]; }
  C = uCoin.xyz - vW; b = dot(C, Q); if (uCoin.w > 0. && b > 0. && dot(C, C) - b*b < uCoin.w*uCoin.w) bo = 1.;
  float lw = uLw*(1. + 1.5*bo), fv = fwidth(v), k = max(ln(v*exp2(-l - 1.), fv*exp2(-l - 1.), lw), ln(v*exp2(-l), fv*exp2(-l), lw)*(1. - fr)), rev = (uRev > 1e3 ? 1. : smoothstep(uRev, uRev*.55, rho))*(uClr > 0. ? smoothstep(uClr*.72, uClr, rho) : 1.);
  k *= rev*mix(.78, 1., bo)*smoothstep(1., 5., below/uDpr);
  o = vec4(max(k, uHor*(1. - smoothstep(-.5, .5, below - 2.2*uDpr)))*uInk, 1., 0., 1.); }`],
      // a ring of water, thrown up where something goes in or comes out: a low wall that leans outwards, drawn with level lines
      ring: [GROW + SEA + `layout(location=0) in vec2 aQ; uniform vec4 uP, uK; out vec3 vN, vV; out float vH;
vec3 S(vec2 q){ float a = q.x*6.2831853, s = q.y*2. - 1., y = uK.y*pow(.5 + .5*cos(3.14159265*s), 1.4)*(1. + .16*sin(4.*a + uP.w) + .1*sin(7.*a - uP.w*2.)), r = uK.x + uK.z*s + .3*y; return vec3(r*cos(a), y, r*sin(a)); }
void main(){ vec3 p = S(aQ), n = normalize(cross(S(aQ + vec2(.002, 0.)) - S(aQ - vec2(.002, 0.)), S(aQ + vec2(0., .004)) - S(aQ - vec2(0., .004)))), w = uP.xyz + p; w.y += water(w.xz).x; vN = n; vV = uEye - w; vH = p.y; gl_Position = uW > 0. ? grow(w, side(w, n)) : uVP*vec4(w, 1.); }`,
        LINES + LOD + HID + `in vec3 vN, vV; in float vH; layout(location=0) out vec4 o; uniform vec4 uC; uniform float uMode, uLw, uDpr; void main(){ if (vH < .12 || hid(vV)) discard; if (uMode > .5) { float nv = dot(normalize(vN), normalize(vV)); if (nv > max(0., 3.*fwidth(nv))) discard; o = uC; return; } o = vec4(lines(vH*1.9, uLw, 5.*uDpr), 1., 0., 1.); }`],
      // drops: little balls, stretched along the way they fly, with an outline and one arc of shade
      drop: [GROW + `layout(location=0) in vec3 aP; layout(location=1) in vec4 iP; layout(location=2) in vec4 iV; out vec3 vN, vV; out vec2 vS;
void main(){ vec3 z = normalize(iV.xyz + vec3(0., 1e-4, 0.)), x = normalize(cross(abs(z.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.), z)), y = cross(z, x); float s = iV.w, g = 1./sqrt(s); vec3 q = aP*iP.w*vec3(g, g, s), n = normalize(aP/vec3(g, g, s)), w = iP.xyz + x*q.x + y*q.y + z*q.z; n = normalize(x*n.x + y*n.y + z*n.z); vN = n; vV = uEye - w; vS = vec2(dot(n, normalize(vec3(uVP[0][0], uVP[1][0], uVP[2][0]))), dot(n, normalize(vec3(uVP[0][1], uVP[1][1], uVP[2][1])))); gl_Position = uW > 0. ? grow(w, side(w, n)) : uVP*vec4(w, 1.); }`,
        LINES + HID + `in vec3 vN, vV; in vec2 vS; layout(location=0) out vec4 o; uniform vec4 uC; uniform float uMode, uLw; void main(){ if (hid(vV)) discard; if (uMode > .5) { float nv = dot(normalize(vN), normalize(vV)); if (nv > max(0., 3.*fwidth(nv))) discard; o = uC; return; } float r = length(vS); o = vec4(at0(r - .68, uLw)*smoothstep(.62, .82, dot(vS/max(r, 1e-3), vec2(.6, -.8))), 1., 0., 1.); }`],
      ghost: [`uniform mat4 uVP; uniform vec4 uS; uniform vec3 uEye; uniform float uW, uF; uniform vec2 uR; out float vD; out float vPx;
void main(){ float a = float(gl_VertexID)*6.2831853/3. + .5; vec3 z = uS.xyz - uEye; float D = length(z); z /= D; vec3 x = normalize(cross(z, abs(z.y) > .95 ? vec3(1., 0., 0.) : vec3(0., 1., 0.))), y = cross(x, z); float r = uS.w*sqrt(max(.01, 1. - uS.w*uS.w/(D*D))), px = 2.*(D - uS.w*uS.w/D)/(uF*uR.y); vec3 c = uS.xyz - z*uS.w*uS.w/D; float g = (r + 8.*px)*2.1; vD = 0.; vPx = r/px;
  vec3 w = c + (x*cos(a) + y*sin(a))*g; gl_Position = uVP*vec4(w, 1.); vD = g/r; }`.replace("out float vD;", "out float vD; out vec2 vQ;").replace("vD = g/r; }", "vD = g/r; vQ = vec2(cos(a), sin(a))*g/r; }"),
        `in vec2 vQ; in float vD, vPx; layout(location=0) out vec4 o; uniform float uLw, uInk; void main(){ float d = (length(vQ) - 1.)*vPx; if (d > uLw) discard; o = vec4(uInk*(1. - smoothstep(uLw*.5 - .5, uLw*.5 + .5, abs(d))), 1., 0., 1.); }`],
    };
  };
  const make = ({ gl, P, buf, vao, attr }) => {
    // round the rim: up the crust, then back down the axis, with the two tips rounded
    const loop = [], rows = [], C = .44, tip = Math.atan2(1, -C), A = 60, B = 22;
    for (let i = 0; i <= A; i++) { const t = (i / A - .5) * Math.PI; loop.push([Math.atan2(Math.sin(t), Math.cos(t) - C), Math.sin(t), 0]); }
    for (const k of [.3, .5, .7]) loop.push([tip, 1, k]);
    for (let i = 0; i <= B; i++) { const a = tip + (2 * Math.PI - 2 * tip) * i / B; loop.push([a, Math.max(-1, Math.min(1, C * Math.tan(Math.PI - a))), 1]); }
    for (const k of [.7, .5, .3, 0]) loop.push([2 * Math.PI - tip, -1, k]);
    // across: out from the middle of one face, over the rim, back to the middle of the other
    for (const k of [0, .2, .4, .6, .8, .92, 1]) rows.push([k, 1, 0, .34 * k]);
    for (const [m, h] of [[.18, .355], [.36, .37], [.5, .385], [.64, .4], [.82, .415]]) rows.push([1, 1, m, h]);
    for (let i = 0; i <= 8; i++) rows.push([1, 1 - i / 4, 1, .43 + .14 * i / 8]);
    for (let i = 11; i >= 0; i--) { const q = rows[i]; rows.push([q[0], -1, q[2], 1 - q[3]]); }
    const V = [], I = [], L = loop.length; rows.forEach((r) => loop.forEach((l) => V.push(...l, ...r)));
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < L - 1; i++) { const a = j * L + i; I.push(a, a + 1, a + L + 1, a, a + L + 1, a + L); }
    const crs = new Float32Array(CR.flat()), lvs = new Float32Array(LV.flat()), inst = gl.createBuffer(), ST = 80, vaPiece = vao(() => { buf(new Float32Array(V)); attr(0, 3, 28, 0); attr(1, 4, 28, 12); gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (let k = 0; k < 5; k++) attr(2 + k, 4, ST, k * 16, 1); buf(new Uint16Array(I), gl.ELEMENT_ARRAY_BUFFER); });
    const sheet = (nx, ny) => { const v = [], ix = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(i / nx, j / ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); } return [v, ix]; };
    const [sv, si] = sheet(200, 150), vaSea = vao(() => { buf(new Float32Array(sv)); attr(0, 2, 8, 0); buf(new Uint16Array(si), gl.ELEMENT_ARRAY_BUFFER); });
    const [cv, ci] = sheet(96, 16), vaRing = vao(() => { buf(new Float32Array(cv)); attr(0, 2, 8, 0); buf(new Uint16Array(ci), gl.ELEMENT_ARRAY_BUFFER); });
    const [bv, bi] = sheet(24, 15), bp = []; for (let i = 0; i < bv.length; i += 2) { const a = bv[i] * 2 * Math.PI, q = bv[i + 1] * Math.PI; bp.push(Math.sin(q) * Math.cos(a), Math.sin(q) * Math.sin(a), Math.cos(q)); }
    const dinst = gl.createBuffer(), vaDrop = vao(() => { buf(new Float32Array(bp)); attr(0, 3, 12, 0); gl.bindBuffer(gl.ARRAY_BUFFER, dinst); attr(1, 4, 32, 0, 1); attr(2, 4, 32, 16, 1); buf(new Uint16Array(bi), gl.ELEMENT_ARRAY_BUFFER); });
    const water = (u, q) => { const T = new Float32Array(48); (q.taps || []).slice(-12).forEach((v, i) => T.set(v, i * 4)); gl.uniform4fv(u.uTap, T); gl.uniform1f(u.uT, q.t || 0); gl.uniform1f(u.uSw, q.swell ?? 1); gl.uniform1f(u.uY, q.y || 0); };
    return (st, { w, h, dpr, c, VP, k, big, lw, halo, common }) => {
      if (st.sea && st.sea.ink > 0) {
        const u = P.sea.u, q = st.sea, dx = c.at[0] - c.eye[0], dy = c.at[1] - c.eye[1], dz = c.at[2] - c.eye[2], el = Math.atan2(Math.abs(dy), Math.hypot(dx, dz)), half = Math.atan(Math.hypot(1, w / h) / c.f);
        gl.useProgram(P.sea.p); common(u); water(u, q); gl.uniform2f(u.uFan, Math.atan2(dx, dz), el + half > 1.2 ? Math.PI : Math.min(Math.PI, half * 1.25 + .5 * el + .15)); gl.uniform4f(u.uMoon, ...(q.moon || [0, -999, 0, 1])); gl.uniform4f(u.uCoin, ...(q.coin || [0, 0, 0, 0]));
        gl.uniform1fv(u.uLit, new Float32Array(q.lit || 12)); gl.uniform1f(u.uSpin, q.spin || 0); gl.uniform1f(u.uLw, (k.line ?? 1.3) * dpr); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uInk, q.ink); gl.uniform1f(u.uRev, q.reveal ?? 1e4); gl.uniform1f(u.uHor, q.horizon ?? 1); gl.uniform1f(u.uGain, q.gain ?? 1.6); gl.uniform1f(u.uRings, q.rings ?? .5); gl.uniform1f(u.uFlow, q.flow ?? 0); gl.uniform1f(u.uClr, q.clear ?? 0); gl.uniform3f(u.uMid, ...(q.mid || [0, 0]), 0);
        gl.bindVertexArray(vaSea); gl.drawElements(gl.TRIANGLES, si.length, gl.UNSIGNED_SHORT, 0);
      }
      if (st.ghost) {                                                               // the whole ball, as a clean disc: what is still to come
        const u = P.ghost.u, g = st.ghost; gl.useProgram(P.ghost.p); common(u); gl.uniform4f(u.uS, ...g.c, g.r); gl.uniform1f(u.uLw, (g.w ?? 1.6) * dpr); gl.uniform1f(u.uInk, g.ink ?? 1); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
      }
      const ball = st.ghost && st.ghost.solid ? [...st.ghost.c, st.ghost.r] : [0, 0, 0, 0], skins = (u, n, draw, back = 0) => { gl.uniform4fv(u.uBall, ball); gl.uniform1f(u.uMode, 1); gl.uniform1f(u.uZ, (-back - 1.2) * dpr); gl.uniform1f(u.uW, halo); gl.uniform4f(u.uC, 0, 1, 0, 1); draw(); gl.uniform1f(u.uZ, (-back + .8) * dpr); gl.uniform1f(u.uW, lw * n); gl.uniform4f(u.uC, 1, 1, 0, 1); draw(); gl.uniform1f(u.uMode, 0); gl.uniform1f(u.uW, 0); gl.uniform1f(u.uLw, (k.line ?? 1.3) * dpr); draw(); };
      for (const q of st.rings || []) { const u = P.ring.u; gl.useProgram(P.ring.p); common(u); gl.uniform4f(u.uP, ...q.p, q.a || 0); gl.uniform4f(u.uK, q.r, q.h, q.w, 0); water(u, st.sea); gl.uniform1f(u.uDpr, dpr); gl.bindVertexArray(vaRing); skins(u, .9, () => gl.drawElements(gl.TRIANGLES, ci.length, gl.UNSIGNED_SHORT, 0)); }
      if (st.drops && st.drops.length) { const u = P.drop.u, n = st.drops.length, d = new Float32Array(n * 8); st.drops.forEach((q, i) => d.set([...q.p, q.r, ...(q.v || [0, 1, 0]), q.s ?? 1], i * 8)); gl.useProgram(P.drop.p); common(u); gl.bindVertexArray(vaDrop); gl.bindBuffer(gl.ARRAY_BUFFER, dinst); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); skins(u, .8, () => gl.drawElementsInstanced(gl.TRIANGLES, bi.length, gl.UNSIGNED_SHORT, 0, n)); }
      if (st.pieces && st.pieces.length) {
        const far = (q) => { const m = q.M; return hypot(m[8] * .6 + m[12] - c.eye[0], m[9] * .6 + m[13] - c.eye[1], m[10] * .6 + m[14] - c.eye[2]); }, list = st.pieces.map((q) => [far(q), q]).sort((a, b) => a[0] - b[0]);
        const n = list.length, d = new Float32Array(n * 20); list.forEach(([, q], i) => { const m = q.M; d.set([m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14], q.coin || 0, q.drop || 0, q.lon || 0, q.seed || 0, q.front ?? 1, q.back ?? 1, q.ink ?? 1, q.home ?? 1], i * 20); });
        const draw = () => gl.drawElementsInstanced(gl.TRIANGLES, I.length, gl.UNSIGNED_SHORT, 0, n); gl.bindVertexArray(vaPiece); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
        // where slices sit side by side (home) outlines hang back, so they share one
        let u = P.rim.u; const back = k.back ?? 64; gl.useProgram(P.rim.p); common(u); gl.uniform1f(u.uZ, -back * dpr); gl.uniform1f(u.uW, halo); gl.uniform4f(u.uC, 0, 1, 0, 1); draw(); gl.uniform1f(u.uZ, (4 - back) * dpr); gl.uniform1f(u.uW, lw); gl.uniform4f(u.uC, 1, 1, 0, 1); draw();
        // the surfaces: nearest first and without their far sides, so nothing hidden is worked out
        u = P.piece.u; gl.useProgram(P.piece.p); common(u); gl.uniform1f(u.uW, 0); gl.uniform1f(u.uLw, (k.line ?? 1.3) * dpr); gl.uniform1f(u.uDpr, dpr); gl.uniform3fv(u.uSun, k.sun || [-.5, .7, .5]); gl.uniform4fv(u.uCr, crs); gl.uniform2fv(u.uLv, lvs);
        gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); draw(); gl.disable(gl.CULL_FACE);
      }
    };
  };
  return { N: 12, src, make };
})();
