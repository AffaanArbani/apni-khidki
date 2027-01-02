// Walk around the typical floor. Scene units are metres; x runs right and z runs down the plan (towards the road), y = 0 is the floor you stand on.
{
const K = THREE, P = PLAN, $ = id => document.getElementById(id), stage = $('stage'), R = Math.PI / 180;
const H = 2.95, STOREY = 3.1, TURN = 8, AT = [-359, -13.7]; // ceiling; floor to floor; building turned 8° clockwise; its centre on our Byculla map
const FLOORS = []; for (let f = 8; f <= 33; f++) if (f % 7) FLOORS.push(f);
const AREA = { '03': 387, '04': 387, '09': 387, '10': 387, '08': 507, '05': 484, '11': 490 }, no = f => st.floor + f; // carpet area in sq ft from the plan's square metres; the rest are 489
const st = { floor: 24, year: 2026, time: 1, fur: false, x: 0, z: 0, a: 180, p: -3 };
const phone = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

const r = new K.WebGLRenderer({ canvas: $('gl'), antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.6 : 2)); r.shadowMap.enabled = true; r.shadowMap.type = K.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
const s = new K.Scene(), cam = new K.PerspectiveCamera(65, 1, .06, 9000); cam.rotation.order = 'YXZ'; s.fog = new K.Fog('#e0eaee', 900, 5200);
const hemi = new K.HemisphereLight('#fff', '#eee6dc', .8), sun = new K.DirectionalLight('#fff', .7); s.add(hemi, sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 100, far: 300 }); sun.shadow.bias = -.00015; sun.shadow.normalBias = .02;

// ---------- how daylight spreads through the rooms: worked out once on a grid, then used to shade everything indoors
const G = .15, gw = Math.ceil(P.W / G) + 8, gh = Math.ceil(P.D / G) + 8, gx = x => (x + P.W / 2) / G + 4, gz = z => (z + P.D / 2) / G + 4;
const roomAt = (x, z) => P.room.find(o => x > o.r[0] - .02 && x < o.r[2] + .02 && z > o.r[1] - .02 && z < o.r[3] + .02);
const light = (() => {
  const wall = new Uint8Array(gw * gh), open = new Uint8Array(gw * gh), L = new Float32Array(gw * gh);
  const fill = (m, q, v) => { for (let j = Math.floor(gz(q[1])); j <= gz(q[3]); j++) for (let i = Math.floor(gx(q[0])); i <= gx(q[2]); i++) { const x = (i + .5 - 4) * G - P.W / 2, z = (j + .5 - 4) * G - P.D / 2; if (x > q[0] - .05 && x < q[2] + .05 && z > q[1] - .05 && z < q[3] + .05) m[j * gw + i] = v; } };
  P.wall.forEach(q => fill(wall, q, 1)); P.lift.forEach(q => fill(wall, q, 1)); P.room.forEach(o => fill(open, o.r, 1)); P.door.forEach(d => fill(open, d.r, 1)); for (const m of [1, -1]) { const a = m * P.fx(1836), b = m * P.fx(2301); fill(open, [Math.min(a, b), P.fz(-305), Math.max(a, b), P.fz(240)], 1); } P.door.forEach(d => fill(wall, d.r, 0)); P.win.forEach(w => fill(wall, w.r, 0));
  const hit = (x, z) => wall[Math.floor(gz(z)) * gw + Math.floor(gx(x))];
  const src = P.win.map(w => { w.n = 0; const [a, b, c, d] = w.r, flat = c - a > d - b, mx = (a + c) / 2, mz = (b + d) / 2; let n = flat ? [0, 1] : [1, 0]; if (roomAt(mx + n[0] * .35, mz + n[1] * .35)) n = n.map(v => -v); w.n = n; // n points outdoors
    let far = .3; while (far < 9 && !(Math.abs(mx + n[0] * far) < P.W / 2 && Math.abs(mz + n[1] * far) < P.D / 2 && hit(mx + n[0] * far, mz + n[1] * far))) far += .15;
    const len = flat ? c - a : d - b; return { mx, mz, n, flat, len, pow: Math.max(.12, Math.min(1, far / 7)) * (w.hi - w.lo) * len }; });
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const k = j * gw + i; if (!open[k] || wall[k]) continue; const x = (i + .5 - 4) * G - P.W / 2, z = (j + .5 - 4) * G - P.D / 2; let sum = 0;
    for (const w of src) { if (Math.hypot(w.mx - x, w.mz - z) > 7.5) continue;
      for (const t of [-.4, -.2, 0, .2, .4]) { const wx = w.mx + (w.flat ? t * w.len : 0), wz = w.mz + (w.flat ? 0 : t * w.len), dx = wx - x, dz = wz - z, d = Math.hypot(dx, dz), c = (dx * w.n[0] + dz * w.n[1]) / d; if (c < .05) continue; let ok = 1; for (let q = .1; q < d - .12; q += .11) if (hit(x + dx / d * q, z + dz / d * q)) { ok = 0; break; } if (ok) sum += w.pow * c / (1.6 + d * d) / 5; } }
    L[k] = Math.min(1.25, sum * 1.5); }
  // bounce: let the light leak from cell to cell, round corners and through doors
  const D = L.slice(); let A = L.slice(), B = new Float32Array(gw * gh);
  for (let n = 0; n < 90; n++) { for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) { const k = j * gw + i; if (!open[k] || wall[k]) continue; let v = 0, c = 0; for (const q of [k - 1, k + 1, k - gw, k + gw]) if (open[q] && !wall[q]) { v += A[q]; c++; } B[k] = Math.max(D[k] * .55, c ? v / c * .995 : 0); } [A, B] = [B, A]; }
  const px = new Uint8Array(gw * gh * 4), done = new Uint8Array(gw * gh); let V = new Float32Array(gw * gh);
  for (let k = 0; k < V.length; k++) if (open[k] && !wall[k]) { const o = P.room.find(o => { const x = (k % gw + .5 - 4) * G - P.W / 2, z = (Math.floor(k / gw) + .5 - 4) * G - P.D / 2; return x > o.r[0] && x < o.r[2] && z > o.r[1] && z < o.r[3]; }); V[k] = Math.max(o && !o.flat ? .5 : o && o.fl === 2 ? .62 : o && /Passage|Kitchen|Entrance/.test(o.n) ? .42 : .2, Math.min(1, D[k] * .5 + A[k] * .75)); done[k] = 1; } // lobby and toilets have a lamp on
  for (let n = 0; n < 8; n++) { const C = V.slice(); for (let k = gw; k < V.length - gw; k++) if (done[k]) { let v = C[k] * 2, c = 2; for (const q of [k - 1, k + 1, k - gw, k + gw]) if (done[q]) { v += C[q]; c++; } V[k] = v / c; } }
  for (let n = 0; n < 4; n++) { const add = []; for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) { const k = j * gw + i; if (done[k]) continue; let v = 0, c = 0; for (const q of [k - 1, k + 1, k - gw, k + gw]) if (done[q]) { v += V[q]; c++; } if (c) add.push([k, v / c]); } add.forEach(([k, v]) => { V[k] = v; done[k] = 1; }); }
  for (let k = 0; k < V.length; k++) { px[k * 4] = px[k * 4 + 1] = px[k * 4 + 2] = (done[k] ? V[k] : 1) * 255; px[k * 4 + 3] = 255; }
  const t = new K.DataTexture(px, gw, gh, K.RGBAFormat); t.minFilter = t.magFilter = K.LinearFilter; t.needsUpdate = true; return t;
})();
const mood = { day: { value: new K.Color('#fff') }, lamp: { value: new K.Color('#fff') } };
const mirror = new K.WebGLRenderTarget(4, 4, { minFilter: K.LinearFilter, magFilter: K.LinearFilter }), uRes = { value: new K.Vector2(1, 1) };
const indoor = (o = {}, kind = '', shine = 0) => { const m = new K.MeshLambertMaterial({ vertexColors: true, ...o }); m.customProgramCacheKey = () => kind + shine;
  m.onBeforeCompile = q => { Object.assign(q.uniforms, { uL: { value: light }, uDay: mood.day, uLamp: mood.lamp, uMir: { value: mirror.texture }, uRes });
    q.vertexShader = 'varying vec3 vP;varying vec3 vN3;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vN3=normal;');
    q.fragmentShader = `uniform sampler2D uL,uMir;uniform vec2 uRes;uniform vec3 uDay,uLamp;varying vec3 vP;varying vec3 vN3;\n` + q.fragmentShader.replace('#include <aomap_fragment>', `vec2 g=(vP.xz+vN3.xz*.14+vec2(${(P.W / 2).toFixed(4)},${(P.D / 2).toFixed(4)}))/${G}+4.;
      float dl=texture2D(uL,g/vec2(${gw}.,${gh}.)).r,low=smoothstep(0.,.5,vP.y)*.12+.88,up=mix(.93,1.,smoothstep(2.95,2.3,vP.y));
      reflectedLight.indirectDiffuse*=(uLamp+uDay*dl)*mix(low*up,1.,abs(vN3.y));`);
    if (kind === 'wall') q.fragmentShader = q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(abs(vN3.y)<.5&&vP.y>-.01&&vP.y<.085)diffuseColor.rgb=vec3(.74,.725,.7);'); // grey skirting
    if (shine) q.fragmentShader = q.fragmentShader.replace('#include <dithering_fragment>', `vec3 ey=cameraPosition-vP;float fr=${shine.toFixed(2)}*(.16+.84*pow(1.-clamp(ey.y/length(ey),0.,1.),2.2));vec2 mu=vec2(1.-gl_FragCoord.x/uRes.x,gl_FragCoord.y/uRes.y);vec3 rf=texture2D(uMir,mu).rgb*.28;for(int i=1;i<5;i++){float d=float(i)*.0022;rf+=(texture2D(uMir,mu+vec2(d*.5,d)).rgb+texture2D(uMir,mu+vec2(-d*.5,-d)).rgb)*.09;}gl_FragColor.rgb=mix(gl_FragColor.rgb,rf,fr);
#include <dithering_fragment>`); };
  return m; };

// ---------- box builder
const Buf = () => ({ p: [], n: [], c: [], u: [] }), col = new K.Color();
const quad = (b, a, n, c, uv) => { col.set(c); for (const i of [0, 1, 2, 0, 2, 3]) { b.p.push(...a[i]); b.n.push(...n); b.c.push(col.r, col.g, col.b); b.u.push(...(uv ? uv[i] : [a[i][0], a[i][2]])); } };
const box = (b, x0, y0, z0, x1, y1, z1, c) => { quad(b, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], c); quad(b, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], c);
  quad(b, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], c); quad(b, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], c);
  quad(b, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], c); quad(b, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], c); };
const geo = b => { const g = new K.BufferGeometry(); g.setAttribute('position', new K.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new K.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new K.Float32BufferAttribute(b.c, 3)); g.setAttribute('uv', new K.Float32BufferAttribute(b.u, 2)); return g; };
const mesh = (b, m, cast = true) => { const o = new K.Mesh(geo(b), m); o.castShadow = cast; o.receiveShadow = true; return o; };
// prism on any plan outline, for stairs and the podium
const prism = (b, pts, y0, y1, c) => { const v = pts.map(q => new K.Vector2(q[0], q[1])); if (!K.ShapeUtils.isClockWise(v)) v.reverse();
  v.forEach((a, i) => { const d = v[(i + 1) % v.length], l = Math.hypot(d.x - a.x, d.y - a.y) || 1; quad(b, [[a.x, y0, a.y], [a.x, y1, a.y], [d.x, y1, d.y], [d.x, y0, d.y]].reverse(), [-(a.y - d.y) / l * -1, 0, (a.x - d.x) / l * -1].map(q => -q), c); });
  for (const f of K.ShapeUtils.triangulateShape(v, [])) { col.set(c); for (const [y, n, o] of [[y1, 1, f], [y0, -1, [...f].reverse()]]) for (const i of o) { b.p.push(v[i].x, y, v[i].y); b.n.push(0, n, 0); b.c.push(col.r, col.g, col.b); b.u.push(v[i].x, v[i].y); } } };

// ---------- the floor itself
const WALL = '#efebe4', WOOD = '#6d5a4e', DARK = '#1b1c1f', STONE = '#e6ddd2', GRAN = '#77757a', DOORC = '#7a6353';
const shell = Buf(), rest = Buf(), leaf = Buf(), glass = Buf(), solid = [], lamp = Buf(), fixed = Buf(), tileW = Buf(), splash = Buf(), border = Buf(); // rest = the same walls, for all other floors
const both = (...a) => { box(shell, ...a); box(rest, ...a); };
P.wall.forEach(q => { both(q[0], 0, q[1], q[2], H, q[3], WALL); solid.push(q); });
P.win.forEach(w => { const [a, b, c, d] = w.r, flat = c - a > d - b, n = 2, big = w.hi > 2.2, m = flat ? (b + d) / 2 : (a + c) / 2, t = .03; solid.push(w.r);
  both(a, 0, b, c, w.lo, d, WALL); both(a, w.hi, b, c, H, d, WALL); box(rest, flat ? a : m - t, w.lo, flat ? m - t : b, flat ? c : m + t, w.hi, flat ? m + t : d, '#6f8794');
  for (let i = 0; i <= n; i++) { const e = (flat ? a : b) + t + ((flat ? c - a : d - b) - t * 2) * i / n; flat ? box(leaf, e - t, w.lo, m - t, e + t, w.hi, m + t, DARK) : box(leaf, m - t, w.lo, e - t, m + t, w.hi, e + t, DARK); }
  for (const y of [w.lo, w.hi - .05, ...(big ? [1.16] : [])]) flat ? box(leaf, a, y, m - t, c, y + .05, m + t, DARK) : box(leaf, m - t, y, b, m + t, y + .05, d, DARK);
  flat ? quad(glass, [[a, w.lo, m], [c, w.lo, m], [c, w.hi, m], [a, w.hi, m]], [0, 0, 1], '#fff') : quad(glass, [[m, w.lo, b], [m, w.lo, d], [m, w.hi, d], [m, w.hi, b]], [1, 0, 0], '#fff'); });
P.door.forEach(o => { const [a, b, c, d] = o.r, wide = c - a > d - b, wetDoor = [[-.25, 0], [.25, 0], [0, -.25], [0, .25]].some(q => roomAt((a + c) / 2 + q[0], (b + d) / 2 + q[1])?.fl === 2), k = wetDoor ? GRAN : WOOD, e = .02, f = .06; if (o.main || wetDoor) box(leaf, a, 0, b - e, c, .012, d + e, GRAN); both(a, 2.1, b, c, H, d, WALL);
  if (wide) { box(leaf, a, 0, b - e, a + f, 2.1, d + e, k); box(leaf, c - f, 0, b - e, c, 2.1, d + e, k); box(leaf, a, 2.05, b - e, c, 2.12, d + e, k); } else { box(leaf, a - e, 0, b, c + e, 2.1, b + f, k); box(leaf, a - e, 0, d - f, c + e, 2.1, d, k); box(leaf, a - e, 2.05, b, c + e, 2.12, d, k); }
  if (o.leaf) { const [x, y, u, v] = o.leaf, along = u - x > v - y; box(leaf, x, .015, y, u, 2.04, v, DOORC); const near = along ? Math.abs(x - (a + c) / 2) > Math.abs(u - (a + c) / 2) ? x + .08 : u - .08 : Math.abs(y - (b + d) / 2) > Math.abs(v - (b + d) / 2) ? y + .08 : v - .08; const h = o.main ? [.95, 1.35, .012] : [1, 1.03, .05]; along ? box(leaf, near - h[2], h[0], y - .045, near + h[2], h[1], v + .045, DARK) : box(leaf, x - .045, h[0], near - h[2], u + .045, h[1], near + h[2], DARK); } });
P.lift.forEach(q => { const [a, b, c, d] = q, wide = c - a > d - b; both(a, 2.1, b, c, H, d, WALL); box(leaf, a, 0, b, c, 2.1, d, '#b4b6ba'); wide ? box(leaf, (a + c) / 2 - .006, 0, b - .004, (a + c) / 2 + .006, 2.1, d + .004, '#6c6e73') : box(leaf, a - .004, 0, (b + d) / 2 - .006, c + .004, 2.1, (b + d) / 2 + .006, '#6c6e73'); solid.push(q); });
P.ledge.forEach(q => both(q[0], 2.3, q[1], q[2], 2.42, q[3], STONE));
// floors, by finish; ceilings; slabs for the storeys above and below
const pic = (px, m, draw) => { const c = document.createElement('canvas'); c.width = c.height = px; draw(c.getContext('2d'), px); const t = new K.CanvasTexture(c); t.wrapS = t.wrapT = K.RepeatWrapping; t.repeat.set(1 / m, 1 / m); t.anisotropy = r.capabilities.getMaxAnisotropy(); return t; };
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
// marble, drawn from repeating noise: m = metres per repeat, base and vein colours, j = joint spacing in repeats
const marble = (m, base, cloud, vein, amt, j, jc) => pic(512, m, (g, n) => { const P0 = 64, T = Array.from({ length: P0 * P0 }, rnd), v = (x, y, p) => { const i = Math.floor(x), k = Math.floor(y), f = x - i, h = y - k, u = f * f * (3 - 2 * f), w = h * h * (3 - 2 * h), q = (a, b) => T[((a % p + p) % p) + ((b % p + p) % p) * P0]; return (q(i, k) * (1 - u) + q(i + 1, k) * u) * (1 - w) + (q(i, k + 1) * (1 - u) + q(i + 1, k + 1) * u) * w; }, fbm = (x, y, p) => { let a = 0, s = .5; for (let o = 0; o < 4; o++) { a += s * v(x * p, y * p, p); p *= 2; s /= 2; } return a / .94; };
  const im = g.createImageData(n, n), C = [base, cloud, vein].map(c => { col.set(c); return [col.r * 255, col.g * 255, col.b * 255]; }); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = x / n, b = y / n, w = fbm(a, b, 3), c = fbm(a + w * .35, b + w * .2, 4), e = Math.pow(1 - Math.abs(2 * fbm(a + w * .5, b - c * .3, 3) - 1), 14) * amt, k = (y * n + x) * 4; for (let q = 0; q < 3; q++) { let t = C[0][q] + (C[1][q] - C[0][q]) * Math.max(0, Math.min(1, (c - .35) * 2.4)); im.data[k + q] = t + (C[2][q] - t) * e; } im.data[k + 3] = 255; } g.putImageData(im, 0, 0);
  if (j) { g.strokeStyle = jc; g.lineWidth = 1; for (const [jx, jy] of [j]) { for (let x = 0; x <= 1; x += jx) { g.beginPath(); g.moveTo(x * n, 0); g.lineTo(x * n, n); g.stroke(); } for (let y = 0; y <= 1; y += jy) { g.beginPath(); g.moveTo(0, y * n); g.lineTo(n, y * n); g.stroke(); } } } });
const floorM = marble(2.4, '#f1eee9', '#d3cdc4', '#b3a38e', .55, [.5, .25], 'rgba(150,140,128,.35)'), wallM = marble(2.4, '#a8a6a1', '#8d8b86', '#c6c2ba', .32, [.5, .25], 'rgba(60,60,58,.5)'), splashM = marble(1.8, '#b9b7ae', '#96958c', '#d8d4ca', .45, [.5, 1], 'rgba(70,70,66,.4)'), wet = marble(1.2, '#bcbab5', '#b0aeaa', '#c8c6c1', .2, [.5, .5], 'rgba(120,118,114,.6)');
const inner = new K.Group(), floors = new K.Group(); s.add(inner, floors);
[floorM, 0, wet].forEach((t, i) => { if (!t) return; const b = Buf(), put = (q, y) => quad(b, [[q[0], y, q[3]], [q[2], y, q[3]], [q[2], y, q[1]], [q[0], y, q[1]]], [0, 1, 0], '#fff'); P.room.filter(o => (o.fl === 2) === (i === 2)).forEach(o => put(o.r, i * .002)); if (!i) P.door.forEach(d => put(d.r, .001)); floors.add(mesh(b, indoor({ map: t }, '', i ? .16 : .5), false)); });
[...P.room.map(o => o.r), ...P.door.map(o => o.r)].forEach((q, i) => { const stairs = P.room[i]?.n === 'Staircase'; box(shell, q[0], H, q[1], q[2], STOREY, q[3], '#fbf8f3'); if (!stairs) box(rest, q[0], -.14, q[1], q[2], -.01, q[3], STONE); });

// staircase: 17 risers between floors, turning round a central rail as on the plan
for (const m of [1, -1]) { const q = (x, y) => [m * P.fx(x), P.fz(y)], t = STOREY / 17, C = '#d9d2c8', step = (n, ...a) => prism(shell, a.map(v => q(...v)), n * t - .2, n * t, C), sq = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
  for (let i = 0; i < 4; i++) { const y = -90 + i * 27; step(-1 - i, ...sq(2085, y, 2301, y + 27)); step(5 + i, ...sq(1836, y, 2051, y + 27)); step(16 - i, ...sq(2085, y, 2301, y + 27)); }
  step(-5, ...sq(2051, 18, 2301, 240)); step(12, ...sq(2051, 18, 2301, 240)); step(1, ...sq(2051, -305, 2085, -90));
  step(2, [2051, -90], [2051, -305], [1944, -305]); step(3, [2051, -90], [1944, -305], [1836, -305], [1836, -197]); step(4, [2051, -90], [1836, -197], [1836, -90]);
  step(9, [2051, 18], [1836, 18], [1836, 125]); step(10, [2051, 18], [1836, 125], [1836, 240], [1944, 240]); step(11, [2051, 18], [1944, 240], [2051, 240]);
  const a = q(2062, -90), b = q(2074, 18); box(leaf, Math.min(a[0], b[0]), -1, a[1], Math.max(a[0], b[0]), 1, b[1], DARK);
  const k = (x0, y0, x1, y1) => { const c = q(x0, y0), d = q(x1, y1); solid.push([Math.min(c[0], d[0]), c[1], Math.max(c[0], d[0]), d[1]]); solid[solid.length - 1].soft = 1; }; k(1836, -305, 2085, 240); k(2085, -90, 2301, 240);
  box(rest, Math.min(q(1830, 0)[0], q(2317, 0)[0]), -.14, P.fz(-305), Math.max(q(1830, 0)[0], q(2317, 0)[0]), -.01, P.fz(257), STONE); }

// ---------- example furniture
const fur = Buf(), bulky = [], fixedIn = ['count', 'wc', 'basin'];
P.fur.forEach(({ k, r: q, b: back, x }) => {
  const [x0, z0, x1, z1] = q, W = { l: [z1 - z0, x1 - x0], r: [z1 - z0, x1 - x0], u: [x1 - x0, z1 - z0], d: [x1 - x0, z1 - z0] }[back], [w, d] = W;
  // local box: s along the back (0..w), t out from the back (0..d)
  const B = (s0, y0, t0, s1, y1, t1, c) => { const e = back === 'l' ? [x0 + t0, z0 + s0, x0 + t1, z0 + s1] : back === 'r' ? [x1 - t1, z0 + s0, x1 - t0, z0 + s1] : back === 'u' ? [x0 + s0, z0 + t0, x0 + s1, z0 + t1] : [x0 + s0, z1 - t1, x0 + s1, z1 - t0]; box(fixedIn.includes(k) && !hob ? fixed : fur, e[0], y0, e[1], e[2], y1, e[3], c); }; let hob = 0;
  if (k === 'wc' || k === 'count') { solid.push([...q]); solid[solid.length - 1].soft = .1; } else if (!['tv', 'basin'].includes(k)) bulky.push(q);
  if (k === 'sofa') { const c = '#8d9aa3', c2 = '#a3afb6'; B(0, .08, 0, w, .34, d, c); B(0, .34, 0, w, .8, .2, c); B(0, .34, 0, .16, .58, d, c); B(w - .16, .34, 0, w, .58, d, c); const h = (w - .36) / 2; B(.17, .34, .2, .17 + h, .47, d - .02, c2); B(.19 + h, .34, .2, w - .17, .47, d - .02, c2); B(.22, .47, .22, .6, .8, .34, '#e08a6c'); }
  if (k === 'tv') { B(0, .1, 0, w, .45, d, '#a98565'); B(w / 2 - .5, .85, .01, w / 2 + .5, 1.45, .05, '#1f2024'); }
  if (k === 'table') { B(0, .71, 0, w, .75, d, '#a98565'); for (const a of [.05, w - .1]) for (const b of [.05, d - .1]) B(a, 0, b, a + .05, .71, b + .05, '#6d513a'); for (const a of [.12, w - .5]) { B(a, .43, d - .12, a + .38, .47, d + .2, '#c9b6a0'); B(a + .03, 0, d + .13, a + .07, .43, d + .17, '#6d513a'); B(a + .31, 0, d + .13, a + .35, .43, d + .17, '#6d513a'); B(a, .47, d + .17, a + .38, .85, d + .2, '#c9b6a0'); } }
  if (k === 'count') { B(0, .8, 0, w, .86, d, '#26272b'); B(0, .76, d - .03, w, .86, d + .005, '#101114'); for (const a of [0, .5, 1]) { const e = a * (w - .04); B(e, 0, .02, e + .04, .8, d - .05, '#a9a7a0'); }
    if (x) { hob = 1; B(w / 2 - .28, .86, .1, w / 2 + .28, .9, .5, '#3a3b40'); for (const a of [-.14, .14]) B(w / 2 + a - .07, .9, .24, w / 2 + a + .07, .92, .38, '#8a8b90'); hob = 0; } else { const c = back === 'u' || back === 'd' ? w * .32 : w * .5; B(c - .3, .861, .09, c + .3, .868, .5, '#c9ccd0'); B(c - .25, .8685, .13, c + .25, .87, .46, '#7f8388'); B(c - .24, .62, .14, c + .24, .8, .45, '#aeb2b6'); B(c - .012, .86, .05, c + .012, 1.14, .075, '#d5d8db'); B(c - .012, 1.12, .05, c + .012, 1.14, .24, '#d5d8db'); } }
  if (k === 'fridge') { B(0, .03, 0, w, 1.7, d, '#c5c8cb'); B(0, 1.12, d, w, 1.128, d + .003, '#7c7f84'); B(.05, .75, d, .07, 1.05, d + .03, '#7c7f84'); B(.05, 1.2, d, .07, 1.45, d + .03, '#7c7f84'); }
  if (k === 'bed') { B(0, 0, 0, w, 1.05, .07, '#8a6549'); B(0, .1, .07, w, .32, d, '#8a6549'); B(.03, .32, .08, w - .03, .5, d - .03, '#f7f4ef'); B(.02, .4, .75, w - .02, .53, d - .01, '#7f93a0'); B(.1, .5, .14, w / 2 - .05, .6, .5, '#fff'); B(w / 2 + .05, .5, .14, w - .1, .6, .5, '#fff'); }
  if (k === 'robe') { B(0, 0, 0, w, 2.1, d, '#d8cab8'); for (let i = 1; i < 3; i++) B(w * i / 3 - .004, .03, d, w * i / 3 + .004, 2.07, d + .003, '#8f7f6c'); for (let i = 0; i < 3; i++) B(w * (i + .85) / 3, .95, d, w * (i + .85) / 3 + .015, 1.15, d + .02, '#6c6e73'); }
  if (k === 'desk') { B(0, .71, 0, w, .75, d, '#a98565'); B(.02, 0, .03, .06, .71, d - .03, '#8a6549'); B(w - .06, 0, .03, w - .02, .71, d - .03, '#8a6549'); B(w / 2 - .25, .75, .1, w / 2 + .25, 1.1, .12, '#1f2024'); B(w / 2 - .22, .42, d - .05, w / 2 + .22, .48, d + .38, '#5d6b76'); B(w / 2 - .22, .48, d + .34, w / 2 + .22, .95, d + .38, '#5d6b76'); B(w / 2 - .03, 0, d + .13, w / 2 + .03, .42, d + .19, DARK); }
  if (k === 'shelf') { for (const a of [0, w - .025]) B(a, 0, 0, a + .025, 1.8, d, '#a98565'); for (let i = 0; i < 6; i++) { const y = i * .355; B(0, y, 0, w, y + .025, d, '#a98565'); if (i && i < 5) for (let a = .05, n = 0; a < w * .7; a += .045, n++) B(a, y + .025, .03, a + .038, y + .2 + (n * 7 % 4) * .025, d - .05, ['#b5543c', '#4f6b7a', '#e0c9a0', '#6e7f5f', '#d9d2c8'][(n + i) % 5]); } }
  if (k === 'wc') { const m = w / 2; B(m - .17, .36, .012, m + .17, .41, d - .1, '#fff'); B(m - .14, .2, .012, m + .14, .36, d - .16, '#f6f6f4'); B(m - .1, .1, .012, m + .1, .2, d - .3, '#ecebe8'); B(m - .12, .95, .012, m + .12, 1.1, .022, '#26272b'); B(m + .24, .5, .012, m + .26, .75, .03, '#d5d8db'); }
  if (k === 'basin') { const m = w / 2; B(0, .74, .005, w, .79, d, GRAN); B(m - .2, .79, .05, m + .2, .92, d - .02, '#fff'); B(m - .17, .9205, .08, m + .17, .922, d - .05, '#dfe3e4'); B(m - .012, .92, .03, m + .012, 1.05, .055, '#d5d8db'); B(m - .012, 1.03, .03, m + .012, 1.05, .15, '#d5d8db'); }
});

// ---------- finishes seen in the builder's video of a finished flat
const UP = 2.95, LOW = 2.7;
// wall tiles: cover one side of a room from y0 to y1, leaving out doors and windows
const clad = (b, q, sd, y0, y1, skipDoors = 1) => { const [x0, z0, x1, z1] = q, H0 = sd === 'u' || sd === 'd', c = { l: x0, r: x1, u: z0, d: z1 }[sd], e = .008, at = c + (sd === 'l' || sd === 'u' ? e : -e), lo = H0 ? x0 : z0, hi = H0 ? x1 : z1, holes = [];
  const put = (a0, a1, h0, h1) => { if (a1 - a0 < .01 || h1 - h0 < .01) return; const p = H0 ? [[a0, h0, at], [a1, h0, at], [a1, h1, at], [a0, h1, at]] : [[at, h0, a1], [at, h0, a0], [at, h1, a0], [at, h1, a1]], n = { l: [1, 0, 0], r: [-1, 0, 0], u: [0, 0, 1], d: [0, 0, -1] }[sd], f = sd === 'd' || sd === 'r', o = f ? [p[1], p[0], p[3], p[2]] : p; quad(b, o, n, '#fff', o.map(v => [H0 ? v[0] : v[2], v[1]])); };
  const near = r => H0 ? c > r[1] - .07 && c < r[3] + .07 && r[2] > lo && r[0] < hi : c > r[0] - .07 && c < r[2] + .07 && r[3] > lo && r[1] < hi;
  P.door.forEach(o => { if (near(o.r)) holes.push([H0 ? o.r[0] : o.r[1], H0 ? o.r[2] : o.r[3], 0, 2.1]); }); P.win.forEach(o => { if (near(o.r)) holes.push([H0 ? o.r[0] : o.r[1], H0 ? o.r[2] : o.r[3], o.lo, o.hi]); }); holes.sort((a, b) => a[0] - b[0]);
  let s0 = lo; for (const h of holes) { put(s0, Math.max(s0, h[0]), y0, y1); put(Math.max(lo, h[0]), Math.min(hi, h[1]), y0, Math.min(y1, h[2])); put(Math.max(lo, h[0]), Math.min(hi, h[1]), Math.max(y0, h[3]), y1); s0 = Math.max(s0, h[1]); } put(s0, hi, y0, y1); };
P.room.filter(o => o.fl === 2).forEach(o => { for (const d of 'lrud') clad(tileW, o.r, d, 0, 2.4); });
P.fur.filter(o => o.k === 'count').forEach(o => clad(splash, o.r, o.b, .86, 1.5)); P.fur.filter(o => o.k === 'count' && o.b === 'u' || o.k === 'count' && o.b === 'd').forEach(o => { const k = P.room.find(q => q.n === 'Kitchen' && o.r[0] > q.r[0] - .1 && o.r[2] < q.r[2] + .1 && o.r[1] > q.r[1] - .1 && o.r[3] < q.r[3] + .1); if (k) for (const d of 'lr') if (Math.abs(o.r[d === 'l' ? 0 : 2] - k.r[d === 'l' ? 0 : 2]) < .05) clad(splash, o.r, d, .86, 1.5); });
// dark border round the passage floor
P.room.filter(o => o.n === 'Passage').forEach(({ r: [a, b, c, d] }) => { const w = .09, y = .006, p = (x0, z0, x1, z1) => quad(border, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], [0, 1, 0], '#4a3028'); p(a, b, c, b + w); p(a, d - w, c, d); p(a, b + w, a + w, d - w); p(c - w, b + w, c, d - w); });
// dropped ceiling with warm hidden light, fan, spots; crossed light strips in the living room
const glow = Buf(), spot = (x, z, y) => box(lamp, x - .035, y - .006, z - .035, x + .035, y, z + .035, '#fffdf5');
const fan = (x, z) => { box(fixed, x - .02, 2.62, z - .02, x + .02, UP, z + .02, '#f2f1ee'); box(fixed, x - .09, 2.54, z - .09, x + .09, 2.63, z + .09, '#f4f3f0'); for (let i = 0; i < 3; i++) { const a = .5 + i * 2.0944, c = Math.cos(a), n = Math.sin(a), v = (l, w) => [x + c * l - n * w, z + n * l + c * w]; prism(fixed, [v(.08, -.05), v(.56, -.065), v(.6, .03), v(.08, .05)], 2.575, 2.587, '#f0efec'); } };
P.room.forEach(o => { let [a, b, c, d] = o.r; const mx = (a + c) / 2, mz = (b + d) / 2;
  if (/^(Living|Bedroom$|Study)/.test(o.n)) { if (o.n === 'Bedroom' && c - a > 3.5) { const k = .89; mx < 0 ? c -= k : a += k; } const w = .34, C = '#f8f6f2', X = (a + c) / 2, Z = (b + d) / 2, e = .012; // e keeps it clear of the walls
    a += e; b += e; c -= e; d -= e; box(fixed, a, LOW, b, c, UP, b + w, C); box(fixed, a, LOW, d - w, c, UP, d, C); box(fixed, a, LOW, b + w, a + w, UP, d - w, C); box(fixed, c - w, LOW, b + w, c, UP, d - w, C);
    const A = a + w, B = b + w, Q = c - w, D = d - w, y = UP - .006, g = .42, W = [1, .62, .36], f = (p, n, al) => { [0, 1, 2, 0, 2, 3].forEach(i => { glow.p.push(...p[i]); glow.n.push(...n); glow.c.push(...W); glow.u.push(.5, al[i]); }); }; // glow strips, u.y = strength
    f([[A, y, B], [Q, y, B], [Q - g, y, B + g], [A + g, y, B + g]], [0, -1, 0], [1, 1, 0, 0]); f([[A + g, y, D - g], [Q - g, y, D - g], [Q, y, D], [A, y, D]], [0, -1, 0], [0, 0, 1, 1]); f([[A, y, B], [A + g, y, B + g], [A + g, y, D - g], [A, y, D]], [0, -1, 0], [1, 0, 0, 1]); f([[Q - g, y, B + g], [Q, y, B], [Q, y, D], [Q - g, y, D - g]], [0, -1, 0], [0, 1, 1, 0]);
    const i = .004; f([[A + i, LOW, B], [A + i, LOW, D], [A + i, UP, D], [A + i, UP, B]], [1, 0, 0], [.15, .15, 1, 1]); f([[Q - i, LOW, D], [Q - i, LOW, B], [Q - i, UP, B], [Q - i, UP, D]], [-1, 0, 0], [.15, .15, 1, 1]); f([[Q, LOW, B + i], [A, LOW, B + i], [A, UP, B + i], [Q, UP, B + i]], [0, 0, 1], [.15, .15, 1, 1]); f([[A, LOW, D - i], [Q, LOW, D - i], [Q, UP, D - i], [A, UP, D - i]], [0, 0, -1], [.15, .15, 1, 1]);
    fan(X, Z); for (const u of [-1, 1]) for (const v of [-1, 1]) spot(X + u * (c - a) * .25, Z + v * (d - b) * .3, UP - .001);
    if (o.n[0] === 'L') { const long = d - b > c - a; for (const k of [-1, 1]) { const x = X + (long ? 0 : k * 1.45), z = Z + (long ? k * 1.45 : 0), t = .012, l = .42; for (const q of [.5, .5 + Math.PI / 2]) { const cc = Math.cos(q), n = Math.sin(q); prism(lamp, [[x - cc * l - n * t, z - n * l + cc * t], [x + cc * l - n * t, z + n * l + cc * t], [x + cc * l + n * t, z + n * l - cc * t], [x - cc * l + n * t, z - n * l - cc * t]], UP - .02, UP - .004, '#ffffff'); } } }
  } else if (o.n !== 'Staircase') { const lx = c - a, lz = d - b, n = Math.max(1, Math.round(Math.max(lx, lz) / 2.2)); for (let i = 0; i < n; i++) spot(lx > lz ? a + lx * (i + .5) / n : mx, lx > lz ? mz : b + lz * (i + .5) / n, UP - .001); } });
// air conditioner over every big window
P.win.filter(w => w.hi > 2.2).forEach(w => { const [a, b, c, d] = w.r, x = (a + c) / 2, z = (b + d) / 2, [nx, nz] = w.n, flat = c - a > d - b, th = (flat ? d - b : c - a) / 2, L = .42, B = (t0, t1, y0, y1, l, k) => { const p = [x - nx * (th + t0), z - nz * (th + t0)], q = [x - nx * (th + t1), z - nz * (th + t1)]; flat ? box(fixed, x - l, y0, Math.min(p[1], q[1]), x + l, y1, Math.max(p[1], q[1]), k) : box(fixed, Math.min(p[0], q[0]), y0, z - l, Math.max(p[0], q[0]), y1, z + l, k); }; B(0, .2, 2.4, 2.67, L, '#fbfbfa'); B(.2, .204, 2.43, 2.455, L - .05, '#3b3d42'); B(-.01, .05, .14, .185, (flat ? c - a : d - b) / 2, GRAN); });
// number plates over the main doors, redrawn when the floor changes
const plates = P.door.filter(o => o.main && o.leaf).map(o => { const [a, b, c, d] = o.r, l = o.leaf, x = (a + c) / 2, z = (b + d) / 2, rm = roomAt((l[0] + l[2]) / 2, (l[1] + l[3]) / 2); if (!rm?.flat) return; const wide = c - a > d - b, n = wide ? [0, Math.sign(z - (l[1] + l[3]) / 2)] : [Math.sign(x - (l[0] + l[2]) / 2), 0], cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const t = new K.CanvasTexture(cv), m = new K.Mesh(new K.PlaneGeometry(.48, .18), new K.MeshBasicMaterial({ map: t })); m.position.set(x + n[0] * ((c - a) / 2 + .015), 2.32, z + n[1] * ((d - b) / 2 + .015)); m.rotation.y = Math.atan2(n[0], n[1]); s.add(m);
  return { flat: rm.flat, draw() { const g = cv.getContext('2d'); g.fillStyle = '#2b2432'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#fff'; g.font = '600 62px Figtree,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(no(rm.flat), 128, 52); t.needsUpdate = true; } }; }).filter(Boolean);
const glowM = new K.Mesh(geo(glow), new K.ShaderMaterial({ transparent: true, depthWrite: false, side: K.DoubleSide, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vU;void main(){float k=vU.y*vU.y;gl_FragColor=vec4(mix(vec3(1.,.66,.42),vec3(1.,.8,.6),k),k*.85);}' }));
const one = (b, m) => { const o = mesh(b, m, false); return o; }; inner.add(mesh(fixed, indoor()), one(tileW, indoor({ map: wallM })), one(splash, indoor({ map: splashM })), new K.Mesh(geo(lamp), new K.MeshBasicMaterial({ vertexColors: true })), glowM); floors.add(one(border, indoor({}, '', .6)));
const furn = mesh(fur, indoor()), pane = new K.Mesh(geo(glass), new K.MeshBasicMaterial({ color: '#cfe6ee', transparent: true, opacity: .1, side: K.DoubleSide, depthWrite: false }));
inner.add(mesh(shell, indoor({}, 'wall')), mesh(leaf, indoor()), furn, pane);
// all other storeys of Wing A, so you see real walls up and down the gaps
const lev = new K.InstancedMesh(geo(rest), new K.MeshLambertMaterial({ vertexColors: true }), 27); lev.castShadow = lev.receiveShadow = true; lev.frustumCulled = false; s.add(lev);

// ---------- the city outside
const land = new K.Group(), turn = new K.Group(), city = new K.Group(); turn.rotation.y = TURN * R; city.position.set(-AT[0], 0, -AT[1]); turn.add(city); land.add(turn); s.add(land);
const here = (x, z) => { const c = Math.cos(TURN * R), n = Math.sin(TURN * R), a = x - AT[0], b = z - AT[1]; return [a * c + b * n, b * c - a * n]; }; // map metres to building metres
const sky = new K.Mesh(new K.SphereGeometry(8000, 32, 20), new K.ShaderMaterial({ side: K.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new K.Color() }, b: { value: new K.Color() } }, vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b;varying float h;void main(){gl_FragColor=vec4(mix(b,a,pow(clamp(h*1.5,0.,1.),.55)),1.);}' })); s.add(sky);
const plane = (w, h, x, y, z, c) => { const m = new K.Mesh(new K.PlaneGeometry(w, h), new K.MeshBasicMaterial({ color: c })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); city.add(m); return m; };
const ground = plane(4300, 20000, -250, -6, 0), sea = [plane(8000, 20000, 5900, -8, 0), plane(8000, 20000, -6400, -8, 0)];
const site = a => a.map(([x, y]) => [(x - 678) / 19.2 - P.W / 2, P.D / 2 - (729 - y) / 19.2]); // from the podium drawing to building metres
const POD = site([[453, 729], [1540, 729], [1540, 235], [1470, 235], [532, 85], [497, 150], [453, 425]]), WB = site([[99, 728], [404, 728], [404, 485], [304, 485], [304, 394], [497, 394], [497, 258], [530, 235], [530, 107], [249, 107], [249, 137], [209, 137], [209, 53], [72, 45], [72, 113], [99, 113]]);
const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const own = Buf(); prism(own, POD, 0, 21.55, '#d8cfc4'); prism(own, POD, 21.55, 21.6, '#8ea37c'); box(own, -P.W / 2 + .3, 21.6, -P.D / 2 + .3, P.W / 2 - .3, 27.4, P.D / 2 - .3, '#cfc8be'); land.add(mesh(own, new K.MeshLambertMaterial({ vertexColors: true })));
const grid = f => { const c = document.createElement('canvas'); c.width = 256; c.height = 512; f(c.getContext('2d')); return c; };
const face = grid(g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 512); for (let y = 0; y < 16; y++) { g.fillStyle = '#d9d2cd'; g.fillRect(0, y * 32, 256, 4); for (let x = 0; x < 8; x++) { g.fillStyle = '#6f8794'; g.fillRect(x * 32 + 5, y * 32 + 9, 22, 18); g.fillStyle = '#9db3bd'; g.fillRect(x * 32 + 5, y * 32 + 9, 9, 18); } } });
const lit = grid(g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 512); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const q = (x * 73 + y * 151 + x * y * 31) % 100; if (q < 42) { g.fillStyle = q < 14 ? '#ffe2b0' : '#ffbd73'; g.fillRect(x * 32 + 5, y * 32 + 9, 22, 18); } } });
// tower on an outline: pts = [x, z] pairs
const tower = (pts, h, fl, at, off) => { const tex = c => { const t = new K.CanvasTexture(c); t.wrapS = t.wrapT = K.RepeatWrapping; t.repeat.set(1, fl / 16); t.offset.x = off; t.anisotropy = 8; return t; }, v = pts.map(q => new K.Vector2(...q)); if (!K.ShapeUtils.isClockWise(v)) v.reverse();
  const w = [], uv = [], cap = []; let u = 0; v.forEach((a, i) => { const b = v[(i + 1) % v.length], n = u + a.distanceTo(b) / 30; w.push(a.x, 0, a.y, b.x, 0, b.y, b.x, h, b.y, a.x, 0, a.y, b.x, h, b.y, a.x, h, a.y); uv.push(u, 0, n, 0, n, 1, u, 0, n, 1, u, 1); u = n; }); for (const f of K.ShapeUtils.triangulateShape(v, [])) for (const i of f) cap.push(v[i].x, h, v[i].y);
  const side = new K.MeshLambertMaterial({ map: tex(face), emissiveMap: tex(lit), emissive: '#fff', emissiveIntensity: 0, transparent: true, side: K.DoubleSide }), top = new K.MeshLambertMaterial({ transparent: true, side: K.DoubleSide }), g = new K.Group();
  [[w, side, uv], [cap, top]].forEach(([p, m, c]) => { const o = new K.BufferGeometry(); o.setAttribute('position', new K.Float32BufferAttribute(p, 3)); if (c) o.setAttribute('uv', new K.Float32BufferAttribute(c, 2)); o.computeVertexNormals(); g.add(new K.Mesh(o, m)); }); at.add(g); return { g, side, top }; };
const wingB = tower(WB, 110, 36, land, 0); wingB.g.children.forEach(m => m.castShadow = true);
const T = TOWERS.map((t, i) => { const c = [[-15, -15], [15, -15], [15, 15], [-15, 15]].map(q => [q[0] + t.x, q[1] + t.z]), pts = t.f ? t.f.reduce((a, v, k) => (k % 2 ? a[a.length - 1].push(v) : a.push([v]), a), []) : c, o = tower(pts, t.h, t.fl, city, i * .125);
  const xs = pts.map(q => q[0]), zs = pts.map(q => q[1]), bx = [Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)], e = new K.LineSegments(new K.EdgesGeometry(new K.BoxGeometry(bx[0] + .4, t.h, bx[1] + .4)), new K.LineBasicMaterial({ color: '#f07f5c' })); e.position.set((Math.max(...xs) + Math.min(...xs)) / 2, t.h / 2, (Math.max(...zs) + Math.min(...zs)) / 2); city.add(e);
  const tag = document.createElement('b'); tag.style.visibility = 'hidden'; $('tags').append(tag); return { ...t, ...o, e, tag, at: here(t.x, t.z), rad: Math.max(...bx) / 2 }; });
let low, mapMat;
const script = document.createElement('script'); script.src = '../../areas/byculla/city.js'; script.onload = () => { const C = self.CITY, v = [], h = 14;
  for (const p of C.b) { const pts = []; let cx = 0, cz = 0; for (let i = 0; i < p.length; i += 2) { pts.push(new K.Vector2(p[i], p[i + 1])); cx += p[i]; cz += p[i + 1]; } cx /= pts.length; cz /= pts.length; const q = here(cx, cz); if (inPoly(POD, ...q) || inPoly(WB, ...q) || T.some(t => !t.g && Math.hypot(t.x - cx, t.z - cz) < 30)) continue;
    if (!K.ShapeUtils.isClockWise(pts)) pts.reverse(); pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; v.push(a.x, 0, a.y, b.x, 0, b.y, b.x, h, b.y, a.x, 0, a.y, b.x, h, b.y, a.x, h, a.y); }); for (const f of K.ShapeUtils.triangulateShape(pts, [])) for (const i of f) v.push(pts[i].x, h, pts[i].y); }
  const g = new K.BufferGeometry(); g.setAttribute('position', new K.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); low = new K.Mesh(g, new K.MeshLambertMaterial({ side: K.DoubleSide })); city.add(low); look();
  const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = C.w; c.height = C.h; const q = c.getContext('2d'); q.drawImage(im, 0, 0); q.globalAlpha = .55; q.globalCompositeOperation = 'saturation'; q.fillStyle = '#888'; q.fillRect(0, 0, C.w, C.h); q.globalAlpha = 1; q.globalCompositeOperation = 'destination-in'; for (const [x, y] of [[C.w, 0], [0, C.h]]) { const l = q.createLinearGradient(0, 0, x, y); [[0, 0], [.05, 1], [.95, 1], [1, 0]].forEach(([a, o]) => l.addColorStop(a, `rgba(0,0,0,${o})`)); q.fillStyle = l; q.fillRect(0, 0, C.w, C.h); }
    const t = new K.CanvasTexture(c); t.anisotropy = r.capabilities.getMaxAnisotropy(); mapMat = new K.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); const m = new K.Mesh(new K.PlaneGeometry(C.w * C.mpp, C.h * C.mpp), mapMat); m.rotation.x = -Math.PI / 2; m.position.set((C.w / 2 - C.ox) * C.mpp, 0, (C.h / 2 - C.oy) * C.mpp); city.add(m); look(); self.ready = true; }; im.src = C.map; };
document.body.append(script);

// ---------- sun, year and floor
const TIMES = [['Morning', 8.5], ['Midday', 12.5], ['Evening', 17.5]];
const sunAt = h => { const now = new Date(), n = (now - new Date(now.getFullYear(), 0, 0)) / 864e5 | 0, B = 2 * Math.PI * (n - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), dec = -23.44 * Math.cos(2 * Math.PI * (n + 10) / 365) * R, lat = 18.9766 * R, w = ((h - 12) * 15 + (72.83 - 82.5) + eot / 4) * R; // IST runs on 82.5° E
  const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(w)), az = Math.atan2(-Math.cos(dec) * Math.sin(w), Math.sin(dec) * Math.cos(lat) - Math.cos(dec) * Math.cos(w) * Math.sin(lat)); return { alt, az }; };
const LOOK = [['#6ea3cd', '#f7e3c4', '#ece0d0', '#fff6ea', '#ffe3b8', .42, '#fff8ee', .5, '#bdb9b2', '#f3ead9', 0], ['#5fa3cf', '#e4eef2', '#e0eaee', '#ffffff', '#fff3de', .36, '#ffffff', .55, '#bebbb6', '#ffffff', 0], ['#5b78a8', '#ffc894', '#e8bd9f', '#f8ebe2', '#ffb672', .42, '#ffeedd', .42, '#bfb2a5', '#f0d6c2', .45]];
function look() { const [a, b, fog, hc, sc, si, day, di, lamp, map, glow] = LOOK[st.time], p = sunAt(TIMES[st.time][1]), t = p.az - TURN * R;
  sky.material.uniforms.a.value.set(a); sky.material.uniforms.b.value.set(b); s.fog.color.set(fog); hemi.color.set(hc); sun.color.set(sc); sun.intensity = si; mood.day.value.set(day).multiplyScalar(di); mood.lamp.value.set(lamp);
  ground.material.color.set(map).multiplyScalar(.94); sea.forEach(m => m.material.color.set(st.time === 2 ? '#a9869a' : '#7fb0c0')); if (mapMat) mapMat.color.set(map); if (low) low.material.color.set(st.time === 2 ? '#e2cdbf' : '#ebe4da');
  const e = Math.max(.05, p.alt); sun.position.set(Math.sin(t) * Math.cos(e) * 200, 1.5 + Math.sin(e) * 200, -Math.cos(t) * Math.cos(e) * 200); sun.target.position.set(0, 1.5, 0); sun.target.updateMatrixWorld();
  wingB.side.emissiveIntensity = glow;
  T.forEach(o => { const done = o.y <= st.year; o.side.emissiveIntensity = done ? glow : 0; o.side.opacity = o.top.opacity = done ? 1 : .2; o.side.depthWrite = o.top.depthWrite = done; o.e.visible = !done; o.side.color.set(done ? '#fff' : '#f6c3b2'); o.tag.textContent = o.n + (done ? '' : ', due ' + o.y); o.tag.className = done ? '' : 'due'; });
  land.position.y = -(27.6 + STOREY * (st.floor - 7)); const m = new K.Matrix4(); let n = 0; for (let f = 7; f <= 33; f++) if (f !== st.floor) lev.setMatrixAt(n++, m.makeTranslation(0, (f - st.floor) * STOREY, 0)); lev.count = n; lev.instanceMatrix.needsUpdate = true;
  furn.visible = st.fur; plates.forEach(q => q.draw()); document.querySelectorAll('#flat option[value]:not([disabled])').forEach(q => q.textContent = label(q.value)); r.shadowMap.needsUpdate = true; paint(); }

// ---------- walking
const BODY = .2, free = (x, z, all = st.fur) => !solid.some(q => { const B = q.soft === .1 ? .1 : BODY; return x > q[0] - B && x < q[2] + B && z > q[1] - B && z < q[3] + B; }) && !(all && bulky.some(q => x > q[0] - .12 && x < q[2] + .12 && z > q[1] - .12 && z < q[3] + .12));
const go = (dx, dz) => { const stuck = !free(st.x, st.z), ok = (x, z) => free(x, z, st.fur && !stuck); if (ok(st.x + dx, st.z + dz)) { st.x += dx; st.z += dz; return; } if (ok(st.x + dx, st.z)) st.x += dx; else if (ok(st.x, st.z + dz)) st.z += dz; };
const jump = no => { const q = P.room.find(o => o.flat === no && o.n === 'Living and dining').r, wide = q[2] - q[0] > q[3] - q[1], mx = (q[0] + q[2]) / 2, mz = (q[1] + q[3]) / 2; if (wide) { const o = Math.sign(mx); st.x = mx - o * (q[2] - q[0]) * .28; st.z = mz; st.a = o > 0 ? 90 : 270; } else { const o = Math.sign(mz); st.z = mz - o * (q[3] - q[1]) * .28; st.x = mx; st.a = o > 0 ? 180 : 0; } st.p = -4; paint(); };
const keys = new Set(), push = [0, 0]; let last = 0, queued = 0, bob = 0;
const KEY = { KeyW: 'f', KeyS: 'b', KeyA: 'l', KeyD: 'r', ArrowUp: 'f', ArrowDown: 'b', ArrowLeft: 'tl', ArrowRight: 'tr', KeyQ: 'tl', KeyE: 'tr', ShiftLeft: 'run', ShiftRight: 'run' };
addEventListener('keydown', e => { const k = KEY[e.code]; if (!k || e.ctrlKey || e.metaKey || e.altKey || $('about').open || !$('big').hidden || e.target.matches('select,input')) return; if (k !== 'run') { e.preventDefault(); used(); } keys.add(k); paint(); });
addEventListener('keyup', e => keys.delete(KEY[e.code])); addEventListener('blur', () => keys.clear());
const used = () => { $('hint').hidden = true; };
function tick(now) { queued = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; let f = (keys.has('f') - keys.has('b')) - push[1], d = (keys.has('r') - keys.has('l')) + push[0]; const tw = keys.has('tr') - keys.has('tl'); st.a = (st.a + tw * 85 * dt + 360) % 360;
  const n = Math.hypot(f, d); if (n > 1) { f /= n; d /= n; } if (n > .05) { const v = (keys.has('run') ? 3.4 : 1.9) * dt, a = st.a * R; for (let i = 0; i < 2; i++) go((Math.sin(a) * f + Math.cos(a) * d) * v / 2, (-Math.cos(a) * f + Math.sin(a) * d) * v / 2); bob += v * 5; }
  draw(); if (n > .05 || tw) paint(); }
const paint = () => { if (!queued) { queued = 1; requestAnimationFrame(tick); } };
addEventListener('resize', paint); new ResizeObserver(paint).observe(stage);

// drag to look, stick to walk
let drag = null; const gl = $('gl');
gl.onpointerdown = e => { drag = [e.pointerId, e.clientX, e.clientY]; gl.setPointerCapture(e.pointerId); stage.classList.add('drag'); gl.focus({ preventScroll: true }); };
gl.onpointermove = e => { if (!drag || e.pointerId !== drag[0]) return; const k = cam.fov / stage.clientHeight * 1.15; st.a = (st.a - (e.clientX - drag[1]) * k + 360) % 360; st.p = Math.max(-75, Math.min(75, st.p + (e.clientY - drag[2]) * k)); drag[1] = e.clientX; drag[2] = e.clientY; used(); paint(); };
gl.onpointerup = gl.onpointercancel = e => { if (drag && e.pointerId === drag[0]) { drag = null; stage.classList.remove('drag'); } };
const stick = $('stick'), knob = stick.firstChild, tilt = e => { const b = stick.getBoundingClientRect(); let x = (e.clientX - b.left - 58) / 44, y = (e.clientY - b.top - 58) / 44; const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } push[0] = x; push[1] = y; knob.style.transform = `translate(${x * 40}px,${y * 40}px)`; used(); paint(); };
stick.onpointerdown = e => { stick.setPointerCapture(e.pointerId); tilt(e); }; stick.onpointermove = e => { if (stick.hasPointerCapture(e.pointerId)) tilt(e); }; stick.onpointerup = stick.onpointercancel = () => { push[0] = push[1] = 0; knob.style.transform = ''; };
if (phone) $('hint').textContent = 'Drag to look around. Use the stick to walk.';

// ---------- floor plan drawing
const inkPlan = (g, k) => { P.room.forEach(o => { g.fillStyle = o.flat ? { 0: '#fbf3ea', 1: '#f0dcc6', 2: '#d5e0e0' }[o.fl] : '#ece7ee'; g.fillRect(o.r[0] * k, o.r[1] * k, (o.r[2] - o.r[0]) * k, (o.r[3] - o.r[1]) * k); }); P.door.forEach(o => { g.fillStyle = '#fbf3ea'; g.fillRect(o.r[0] * k, o.r[1] * k, (o.r[2] - o.r[0]) * k, (o.r[3] - o.r[1]) * k); });
  const f = (q, c) => { g.fillStyle = c; g.fillRect(q[0] * k, q[1] * k, Math.max(1, (q[2] - q[0]) * k), Math.max(1, (q[3] - q[1]) * k)); }; P.wall.forEach(q => f(q, '#2b2432')); P.lift.forEach(q => f(q, '#9a8fa0')); P.win.forEach(w => f(w.r, '#58a0c0')); };
const me = (g, k) => { g.save(); g.translate(st.x * k, st.z * k); g.rotate(st.a * R); const q = g.createRadialGradient(0, 0, 0, 0, 0, 46); q.addColorStop(0, '#f2856499'); q.addColorStop(1, '#f2856400'); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 46, -Math.PI / 2 - .6, -Math.PI / 2 + .6); g.fill(); g.fillStyle = '#d4552f'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); g.stroke(); g.restore(); };
const mini = () => { const c = $('plan'), n = stage.clientWidth < 600 ? 122 : 170, d = Math.min(2, devicePixelRatio); if (c.width !== n * d) { c.width = c.height = n * d; c.style.width = c.style.height = n + 'px'; } const g = c.getContext('2d'), k = n / 11; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, n, n); g.translate(n / 2 - st.x * k, n / 2 - st.z * k); inkPlan(g, k); me(g, k); };
const full = () => { const c = $('map'), w = c.clientWidth, h = c.clientHeight, d = Math.min(2, devicePixelRatio), up = h > w * 1.1; c.width = w * d; c.height = h * d; const g = c.getContext('2d'), k = Math.min((up ? h : w) / (P.W + 1.5), (up ? w : h) / (P.D + 3.4)); g.scale(d, d); g.translate(w / 2, h / 2); if (up) g.rotate(Math.PI / 2); inkPlan(g, k); me(g, k); c.k = k; c.up = up;
  g.fillStyle = '#221d28'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const no of Object.keys(DOOR)) { const o = P.room.find(q => q.flat === no && q.n === 'Living and dining').r; g.save(); g.translate((o[0] + o[2]) / 2 * k, (o[1] + o[3]) / 2 * k); if (up) g.rotate(-Math.PI / 2); g.font = '600 15px Figtree,sans-serif'; g.fillText(st.floor + no, 0, 0); g.restore(); }
  g.font = '500 14px Figtree,sans-serif'; g.fillText('Byculla Station Road side', 0, (P.D / 2 + .9) * k); };
const DOOR = Object.fromEntries(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map(n => [n, 1]));
const openMap = () => { $('big').hidden = false; full(); $('shut').focus(); }, shutMap = () => { $('big').hidden = true; gl.focus(); };
$('plan').onclick = openMap; $('plan').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openMap(); } }; $('shut').onclick = shutMap; addEventListener('keydown', e => { if (e.key === 'Escape' && !$('big').hidden) shutMap(); }); new ResizeObserver(() => { if (!$('big').hidden) full(); }).observe($('map'));
$('map').onclick = e => { const c = $('map'), b = c.getBoundingClientRect(); let x = (e.clientX - b.left - b.width / 2) / c.k, z = (e.clientY - b.top - b.height / 2) / c.k; if (c.up) [x, z] = [z, -x]; if (!roomAt(x, z)) return; let best; for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) { const u = x + i * .1, v = z + j * .1, q = Math.hypot(i, j); if (free(u, v) && roomAt(u, v) === roomAt(x, z) && (!best || q < best[0])) best = [q, u, v]; } if (best) { [, st.x, st.z] = best; shutMap(); paint(); } };

// ---------- names of towers you can really see through a window
const seen = (x, z, y) => { const dx = x - cam.position.x, dz = z - cam.position.z, D = Math.hypot(dx, dz), cut = q => { let a = 0, b = 1; for (const [p, d, lo, hi] of [[cam.position.x, dx, q[0], q[2]], [cam.position.z, dz, q[1], q[3]]]) { if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return -1; continue; } const u = (lo - p) / d, v = (hi - p) / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } return a <= b ? a : -1; };
  for (const q of P.wall) if (cut(q) >= 0) return false; for (const q of P.lift) if (cut(q) >= 0) return false; for (const w of P.win) { const t = cut(w.r); if (t >= 0) { const h = cam.position.y + (y - cam.position.y) * t; if (h < w.lo || h > w.hi) return false; } }
  const a = Math.atan2(dx, dz); for (let t = 8; t < Math.min(D, 60); t += 1) if (inPoly(WB, cam.position.x + Math.sin(a) * t, cam.position.z + Math.cos(a) * t)) return false; return true; };
const label = n => `${no(n)}: ${['03', '04', '09', '10'].includes(n) ? 1 : 2} BHK, ${AREA[n] || 489} sq ft`;
const flipC = new K.PerspectiveCamera(), FLIP = new K.Matrix4().makeScale(1, -1, 1); flipC.matrixAutoUpdate = false;
const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
function draw() { const W = stage.clientWidth, Hh = stage.clientHeight; if (!W || !Hh) return; const z = r.getSize(new K.Vector2()); if (z.x !== W || z.y !== Hh) r.setSize(W, Hh, false);
  cam.aspect = W / Hh; cam.fov = W < Hh ? 74 : 62; cam.updateProjectionMatrix(); cam.position.set(st.x, 1.6 + (calm ? 0 : Math.sin(bob) * .012), st.z); cam.rotation.set(st.p * R, -st.a * R, 0); cam.updateMatrixWorld();
  { const q = r.getDrawingBufferSize(uRes.value), k = phone ? .5 : .6, w = Math.round(q.x * k), h = Math.round(q.y * k); if (mirror.width !== w || mirror.height !== h) mirror.setSize(w, h);
    flipC.matrix.copy(cam.matrixWorld).premultiply(FLIP); flipC.matrixWorldNeedsUpdate = true; flipC.updateMatrixWorld(); const pm = flipC.projectionMatrix.copy(cam.projectionMatrix), e = pm.elements, c = new K.Vector4(); const pl = new K.Plane(new K.Vector3(0, 1, 0), -.004).applyMatrix4(flipC.matrixWorldInverse); // clip everything under the floor
    c.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const qv = new K.Vector4((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(qv)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w; for (const i of [0, 4, 8, 12]) e[i] *= -1; flipC.projectionMatrixInverse.copy(pm).invert();
    floors.visible = false; r.setRenderTarget(mirror); r.clear(); r.render(s, flipC); r.setRenderTarget(null); floors.visible = true; }
  r.render(s, cam);
  const o = roomAt(st.x, st.z), w = $('where'); if (o) { w.firstChild.textContent = (o.flat ? 'Flat ' + no(o.flat) : 'Floor ' + st.floor) + ', ' + o.n.toLowerCase(); } w.lastChild.textContent = (o?.size ? o.size.includes('wide') ? o.size.replace(' wide', ' m wide. ') : o.size + ' m. ' : '') + 'Looking ' + DIRS[Math.round((st.a + TURN) / 45) % 8];
  if (o?.flat && $('flat').value !== o.flat) $('flat').value = o.flat; if (!o?.flat) $('flat').value = '';
  const near = o?.n === 'Staircase' || P.lift.some(q => Math.hypot(Math.max(q[0] - st.x, 0, st.x - q[2]), Math.max(q[1] - st.z, 0, st.z - q[3])) < .9 && !o?.flat); $('steps').hidden = !near; if (near) used(); const i = FLOORS.indexOf(st.floor); $('up').disabled = i === FLOORS.length - 1; $('dn').disabled = !i;
  const put = [], eye = 27.6 + STOREY * (st.floor - 7) + 1.6; [...T].sort((a, b) => Math.hypot(a.at[0] - st.x, a.at[1] - st.z) - Math.hypot(b.at[0] - st.x, b.at[1] - st.z)).forEach(t => { const d = Math.hypot(t.at[0] - st.x, t.at[1] - st.z), ang = Math.atan2(t.at[0] - st.x, t.at[1] - st.z); let on = !t.nl && put.length < 6 && d < 2600; const top = Math.min(t.h, eye + d * .04), y = top - eye + 1.6, v = new K.Vector3(t.at[0], y, t.at[1]).project(cam), px = (v.x + 1) / 2 * W, py = (1 - v.y) / 2 * Hh;
      on = on && v.z < 1 && px > 60 && px < W - 60 && py > 70 && py < Hh - 60 && !(px > W - 250 && py < 200) && !put.some(q => Math.abs(q[0] - px) < 150 && Math.abs(q[1] - py) < 28 || Math.abs(q[2] - ang) < q[3] && q[4] >= (t.h - eye) / d) && seen(t.at[0], t.at[1], y); if (on) put.push([px, py, ang, Math.atan(t.rad / d), (t.h - eye) / d]); t.tag.style.visibility = on ? 'visible' : 'hidden'; if (on) t.tag.style.transform = `translate(${px}px,${py}px) translate(-50%,-100%)`; });
  mini(); }

// ---------- controls
$('flat').innerHTML = '<option value="" disabled>Lobby</option>' + Object.keys(DOOR).sort().map(n => `<option value="${n}">${label(n)}</option>`).join(''); $('flat').onchange = e => { jump(e.target.value); used(); };
const fl = $('floor'); fl.max = FLOORS.length - 1; const setFloor = i => { st.floor = FLOORS[Math.max(0, Math.min(FLOORS.length - 1, i))]; fl.value = FLOORS.indexOf(st.floor); fl.setAttribute('aria-valuetext', 'Floor ' + st.floor); $('fno').textContent = st.floor; look(); }; fl.oninput = () => setFloor(+fl.value); $('up').onclick = () => setFloor(+fl.value + 1); $('dn').onclick = () => setFloor(+fl.value - 1);
const seg = (id, list, get, set) => { const e = $(id); e.innerHTML = list.map(([v, n]) => `<button data-v="${v}">${n}</button>`).join(''); const show = () => [...e.children].forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === get())); e.onclick = q => { const b = q.target.closest('button'); if (b) { set(+b.dataset.v); show(); look(); } }; show(); return show; };
const showY = seg('year', [2026, 2027, 2028, 2029, 2030].map(y => [y, y === 2026 ? 'Today' : y]), () => st.year, v => st.year = v), showT = seg('time', TIMES.map((t, i) => [i, t[0]]), () => st.time, v => st.time = v);
const showF = () => { $('fur').textContent = st.fur ? 'Remove furniture' : 'Add furniture'; $('fur').setAttribute('aria-pressed', st.fur); }; $('fur').onclick = () => { st.fur = !st.fur; showF(); look(); };
$('more').onclick = () => { const on = document.querySelector('footer').classList.toggle('open'); $('more').textContent = on ? 'Less' : 'More'; $('more').setAttribute('aria-expanded', on); };
const fullOn = on => { document.body.classList.toggle('full', on); paint(); }; $('full').onclick = () => { fullOn(true); document.documentElement.requestFullscreen?.().catch(() => {}); }; $('out').onclick = () => { fullOn(false); if (document.fullscreenElement) document.exitFullscreen(); }; document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) fullOn(false); });
$('ask').onclick = () => { $('about').showModal(); $('about').scrollTop = 0; }; $('ok').onclick = () => $('about').close();
const start = d => { jump('02'); if (d?.floor) Object.assign(st, d); showY(); showT(); showF(); setFloor(FLOORS.indexOf(st.floor)); };
window.claude?.hot?.snapshot?.(() => ({ ...st })); if (window.claude?.hot?.ready) window.claude.hot.ready(start); start(window.claude?.hot?.data);
self.WALK = { st, paint, jump, free, roomAt, look, setFloor, tick };
}
