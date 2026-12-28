// The 3D city: free 360° look from a window, fly-around and street map. Needs three.js r128, city.js and data.js.
function Scene3D(stage, st, onTurn, onPick) {
  const K = THREE, C = self.CITY, R = Math.PI / 180, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const r = new K.WebGLRenderer({ antialias: true }), s = new K.Scene(), cam = new K.PerspectiveCamera(50, 1, 1, 12000);
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.shadowMap.type = K.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
  stage.prepend(r.domElement);
  const tags = stage.querySelector('.tags');

  // sky and light
  const sky = new K.Mesh(new K.SphereGeometry(9500, 32, 20), new K.ShaderMaterial({
    side: K.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new K.Color() }, b: { value: new K.Color() } },
    vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 a,b;varying float h;void main(){gl_FragColor=vec4(mix(b,a,pow(clamp(h*1.5,0.,1.),.55)),1.);}' }));
  s.add(sky); s.fog = new K.Fog('#fff', 1100, 5200);
  const hemi = new K.HemisphereLight('#fff', '#998', .7), sun = new K.DirectionalLight('#fff', .8);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = 1.2;
  Object.assign(sun.shadow.camera, { left: -750, right: 750, top: 750, bottom: -750, near: 100, far: 3200 }); s.add(hemi, sun, sun.target);

  // ground, sea, real street map with softened edges
  const flat = (w, h, x, y) => { const m = new K.Mesh(new K.PlaneGeometry(w, h), new K.MeshBasicMaterial()); m.rotation.x = -Math.PI / 2; m.position.set(x, y, 0); s.add(m); return m; };
  let land; const seaE = flat(8000, 20000, 5900, -8), seaW = flat(8000, 20000, -6400, -8);
  if (SCENE.land) { const p = new K.Shape(); SCENE.land.forEach(([x, z], i) => i ? p.lineTo(x, -z) : p.moveTo(x, -z)); land = new K.Mesh(new K.ShapeGeometry(p), new K.MeshBasicMaterial({ side: K.DoubleSide })); land.rotation.x = -Math.PI / 2; land.position.y = -6; s.add(land); seaW.scale.set(1.6, 1, 1); seaW.position.x = -4000; }
  else land = flat(4300, 20000, -250, -6);
  let mapMat;
  const im = new Image(); im.onload = () => {
    const cv = document.createElement('canvas'); cv.width = C.w; cv.height = C.h; const g = cv.getContext('2d');
    g.drawImage(im, 0, 0); g.globalAlpha = .55; g.globalCompositeOperation = 'saturation'; g.fillStyle = '#888'; g.fillRect(0, 0, C.w, C.h);
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in';
    for (const [x, y] of [[C.w, 0], [0, C.h]]) { const q = g.createLinearGradient(0, 0, x, y); [[0, 0], [.05, 1], [.95, 1], [1, 0]].forEach(([p, o]) => q.addColorStop(p, `rgba(0,0,0,${o})`)); g.fillStyle = q; g.fillRect(0, 0, C.w, C.h); }
    if (SCENE.land) { const raw = document.createElement('canvas'); raw.width = C.w; raw.height = C.h; const q = raw.getContext('2d'); q.drawImage(im, 0, 0); const a = q.getImageData(0, 0, C.w, C.h).data, d = g.getImageData(0, 0, C.w, C.h), b = d.data; for (let i = 0; i < b.length; i += 4) if (Math.abs(a[i] - 170) < 9 && Math.abs(a[i + 1] - 211) < 9 && Math.abs(a[i + 2] - 223) < 9) b[i + 3] = 0; g.putImageData(d, 0, 0); } // let the 3D sea show through
    const tx = new K.CanvasTexture(cv); tx.anisotropy = r.capabilities.getMaxAnisotropy();
    mapMat = new K.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false });
    const m = new K.Mesh(new K.PlaneGeometry(C.w * C.mpp, C.h * C.mpp), mapMat); m.rotation.x = -Math.PI / 2; m.position.set((C.w / 2 - C.ox) * C.mpp, 0, (C.h / 2 - C.oy) * C.mpp); s.add(m);
    mood(); api.ready = true; paint();
  }; im.src = C.map;
  const shade = flat(6000, 6000, 0, .4); shade.material = new K.ShadowMaterial({ opacity: .28 }); shade.receiveShadow = true; shade.renderOrder = 2; shade.material.depthWrite = false;

  const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
  // walls and roof of a tower on its real outline
  const outline = (t, side, cap) => {
    const p = []; for (let i = 0; i < t.f.length; i += 2) p.push(new K.Vector2(t.f[i] - t.x, t.f[i + 1] - t.z)); if (!K.ShapeUtils.isClockWise(p)) p.reverse();
    const w = [], uv = [], q = []; let u = 0;
    p.forEach((a, i) => { const b = p[(i + 1) % p.length], n = u + a.distanceTo(b) / 30, h = t.h; w.push(a.x, 0, a.y, b.x, 0, b.y, b.x, h, b.y, a.x, 0, a.y, b.x, h, b.y, a.x, h, a.y); uv.push(u, 0, n, 0, n, 1, u, 0, n, 1, u, 1); u = n; });
    for (const f of K.ShapeUtils.triangulateShape(p, [])) for (const i of f) q.push(p[i].x, t.h, p[i].y);
    return [[w, side, uv], [q, cap]].map(([v, m, c]) => { const g = new K.BufferGeometry(); g.setAttribute('position', new K.Float32BufferAttribute(v, 3)); if (c) g.setAttribute('uv', new K.Float32BufferAttribute(c, 2)); g.computeVertexNormals(); m.side = K.DoubleSide; const o = new K.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; });
  };

  // low buildings, all drawn 14 m tall on their real outlines
  const v = [], H = 14;
  for (const p of C.b) {
    const pts = []; let cx = 0, cz = 0;
    for (let i = 0; i < p.length; i += 2) { pts.push(new K.Vector2(p[i], p[i + 1])); cx += p[i]; cz += p[i + 1]; }
    cx /= pts.length; cz /= pts.length;
    if (T.some(t => !t.g && !t.ap && (Math.hypot(t.x - cx, t.z - cz) < 30 || t.f && inside(t.f, cx, cz)))) continue;
    if (!K.ShapeUtils.isClockWise(pts)) pts.reverse();
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; v.push(a.x, 0, a.y, b.x, 0, b.y, b.x, H, b.y, a.x, 0, a.y, b.x, H, b.y, a.x, H, a.y); });
    for (const f of K.ShapeUtils.triangulateShape(pts, [])) for (const i of f) v.push(pts[i].x, H, pts[i].y);
  }
  const bg = new K.BufferGeometry(); bg.setAttribute('position', new K.Float32BufferAttribute(v, 3)); bg.computeVertexNormals();
  const low = new K.Mesh(bg, new K.MeshLambertMaterial({ side: K.DoubleSide })); low.castShadow = low.receiveShadow = true; s.add(low);

  // garden trees, where the area has a big park
  if (SCENE.trees) {
    const [cx, cz, rx, rz] = SCENE.trees, N = 420, tr = new K.InstancedMesh(new K.IcosahedronGeometry(1, 1), new K.MeshLambertMaterial({ color: '#4d7a52' }), N), d = new K.Object3D();
    for (let i = 0; i < N; i++) { const q = i * 2.39996, u = Math.sqrt(i / N), k = 6 + (i * 7 % 5); d.position.set(cx + Math.cos(q) * u * rx, k * .8, cz + Math.sin(q) * u * rz); d.scale.set(k, k * 1.05, k); d.updateMatrix(); tr.setMatrixAt(i, d.matrix); }
    tr.castShadow = true; s.add(tr);
  }

  // facade: 8 bays x 16 floors, with a matching night-window picture
  const grid = paintCell => { const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d'); paintCell(g); return c; };
  const wall = grid(g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 512); for (let y = 0; y < 16; y++) { g.fillStyle = '#d9d2cd'; g.fillRect(0, y * 32, 256, 4); for (let x = 0; x < 8; x++) { g.fillStyle = '#6f8794'; g.fillRect(x * 32 + 5, y * 32 + 9, 22, 18); g.fillStyle = '#9db3bd'; g.fillRect(x * 32 + 5, y * 32 + 9, 9, 18); } } });
  const lit = grid(g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 512); for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) { const q = (x * 73 + y * 151 + x * y * 31) % 100; if (q < 42) { g.fillStyle = q < 14 ? '#ffe2b0' : '#ffbd73'; g.fillRect(x * 32 + 5, y * 32 + 9, 22, 18); } } });
  const box = (w, h, y, mat) => { const m = new K.Mesh(new K.BoxGeometry(w, h, w), mat); m.position.y = y; m.castShadow = m.receiveShadow = true; return m; };
  T.forEach((t, i) => {
    const tex = c => { const x = new K.CanvasTexture(c); x.wrapS = x.wrapT = K.RepeatWrapping; x.repeat.set(1, t.fl / 16); x.offset.set(i * .125, 0); x.anisotropy = 8; return x; };
    t.side = new K.MeshLambertMaterial({ map: tex(wall), emissiveMap: tex(lit), emissive: '#fff', emissiveIntensity: 0, transparent: true });
    t.cap = new K.MeshLambertMaterial({ transparent: true });
    t.g3 = new K.Group(); t.g3.position.set(t.x, 0, t.z);
    if (t.f) t.g3.add(...outline(t, t.side, t.cap)); else t.g3.add(box(30, t.h - 5, (t.h - 5) / 2, [t.side, t.side, t.cap, t.cap, t.side, t.side]), box(20, 5, t.h - 2.5, t.cap), box(42, 11, 5.5, t.cap));
    t.edge = new K.LineSegments(new K.EdgesGeometry(new K.BoxGeometry(30.4, t.h, 30.4)), new K.LineBasicMaterial({ color: '#f07f5c' })); t.edge.position.y = t.h / 2; t.g3.add(t.edge); s.add(t.g3);
    t.tag = document.createElement('b'); tags.append(t.tag);
  });
  const L = SCENE.labels.map(([n, x, y, z]) => { const e = document.createElement('span'); e.className = 'land'; e.textContent = n; tags.append(e); return { e, v: new K.Vector3(x, y, z) }; });

  // projects whose floors we don't know: a flag on the spot instead of an invented tower
  const pins = P.filter(p => p.ll && SCENE.pins && (!AREA.near || p.flag) && !T.some(t => t.pg === p.id || t.id === p.id)).map(p => {
    const x = (p.ll[1] - AREA.lng) * 105269, z = -(p.ll[0] - AREA.lat) * 111319, post = new K.Mesh(new K.CylinderGeometry(1.6, 1.6, 44, 8), new K.MeshBasicMaterial({ color: '#b8475f' })), ball = new K.Mesh(new K.SphereGeometry(7, 16, 12), post.material); post.position.set(x, 22, z); ball.position.y = 22; post.add(ball); s.add(post);
    // the building itself: its real outline in pink when the map has one, at a plain low height because we don't know the floors
    { const inside = b => { let r = false; for (let i = 0, j = b.length - 2; i < b.length; j = i, i += 2) if ((b[i + 1] > z) !== (b[j + 1] > z) && x < (b[j] - b[i]) * (z - b[i + 1]) / (b[j + 1] - b[i + 1]) + b[i]) r = !r; return r; }, mid = b => { let u = 0, w = 0; for (let i = 0; i < b.length; i += 2) { u += b[i]; w += b[i + 1]; } return Math.hypot(u * 2 / b.length - x, w * 2 / b.length - z); };
    const near = (self.CITY?.b || []).filter(b => inside(b) || mid(b) < 16).sort((a, b) => mid(a) - mid(b))[0]; let geo;
    if (near) { const sh = new K.Shape(); for (let i = 0; i < near.length; i += 2) { const u = (near[i] - x) * 1.03, w = -(near[i + 1] - z) * 1.03; i ? sh.lineTo(u, w) : sh.moveTo(u, w); } geo = new K.ExtrudeGeometry(sh, { depth: 25, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); } else { geo = new K.BoxGeometry(18, 25, 18); geo.translate(0, 12.5, 0); }
    const body = new K.Mesh(geo, new K.MeshLambertMaterial({ color: '#d9808f' })); body.position.y = -22; body.castShadow = true; post.add(body); post.userData.body = body; }
    const e = document.createElement('a'); e.className = 'flag'; e.textContent = p.n; e.href = SCENE.pins(p.id); e.target = '_blank'; e.title = 'We couldn\'t find how many floors it has, so the height isn\'t real'; tags.append(e); post.userData.go = ball.userData.go = post.userData.body.userData.go = e; return { e, post, v: new K.Vector3(x, 52, z) }; });

  // the sun itself, drawn far away so towers can stand in front of it
  const glow = document.createElement('canvas'); glow.width = glow.height = 256; { const g = glow.getContext('2d'), q = g.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, '#fffbe6ff'], [.12, '#fff0b8ff'], [.15, '#ffdf8ecc'], [.3, '#ffb45e66'], [.6, '#ff96461f'], [1, '#ff8a3a00']].forEach(([p, o]) => q.addColorStop(p, o)); g.fillStyle = q; g.fillRect(0, 0, 256, 256); }
  const disc = new K.Sprite(new K.SpriteMaterial({ map: new K.CanvasTexture(glow), fog: false, transparent: true, depthWrite: false })); disc.scale.set(4600, 4600, 1); disc.visible = false; s.add(disc);
  const real = () => st.sun != null && st.mode !== 'time' ? st.at() : null;
  // [sun height, sky top, horizon, haze, sky light, ground light, amount, sunlight, amount, land, sea, map, low buildings, lit windows]
  const SKY = [[-9, '#141a33', '#3a3a5c', '#33344f', '#8d93c4', '#3d3a50', .42, '#8890c0', 0, '#5b566c', '#2a3150', '#6a6780', '#77738a', 1], [-3, '#33406e', '#d98a72', '#a98088', '#b0a6cc', '#665c70', .52, '#ff9d6e', .05, '#94859a', '#665f86', '#a3949f', '#b0a4b0', .95], [1, '#5472a4', '#ffb27c', '#e6b49c', '#d2bed0', '#86756f', .58, '#ff9a55', .5, '#cbb3aa', '#a9869a', '#e0c3b4', '#e2cdbf', .5], [9, '#6a9cca', '#ffd9a8', '#ead3bc', '#f0e2da', '#a8988a', .64, '#ffc583', .6, '#e4d8cb', '#9dabb4', '#fbe9d6', '#ebdfd0', .08], [26, '#5fa3cf', '#e4eef2', '#e0eaee', '#ffffff', '#b9ad9c', .72, '#fff1d8', .62, '#eeebe5', '#7fb0c0', '#ffffff', '#ebe4da', 0]];
  const dusk = p => { let i = 0; while (i < SKY.length - 2 && p.alt > SKY[i + 1][0]) i++; const a = SKY[i], b = SKY[i + 1], k = Math.max(0, Math.min(1, (p.alt - a[0]) / (b[0] - a[0]))), m = n => typeof a[n] === 'number' ? a[n] + (b[n] - a[n]) * k : new K.Color(a[n]).lerp(new K.Color(b[n]), k);
    sky.material.uniforms.a.value.copy(m(1)); sky.material.uniforms.b.value.copy(m(2)); s.fog.color.copy(m(3)); hemi.color.copy(m(4)); hemi.groundColor.copy(m(5)); hemi.intensity = m(6); sun.color.copy(m(7)); sun.intensity = m(8); land.material.color.copy(m(9)); seaE.material.color.copy(m(10)); seaW.material.color.copy(m(10)); if (mapMat) mapMat.color.copy(m(11)); low.material.color.copy(m(12)); T.forEach(t => t.side.emissiveIntensity = m(13));
    shade.material.opacity = Math.max(0, Math.min(.28, p.alt * .06)); disc.material.color.copy(new K.Color('#ffc9a0').lerp(new K.Color('#ffffff'), Math.max(0, Math.min(1, p.alt / 8)))); };
  function mood() {
    const p = real(); disc.visible = !!p && p.alt > -2.5; if (p) { dusk(p); return; } shade.material.opacity = .28;
    const e = st.eve && st.mode === 'time' || st.eve && st.shot, set = (o, c) => o.set(c);
    set(sky.material.uniforms.a.value, e ? '#4a4668' : '#5fa3cf'); set(sky.material.uniforms.b.value, e ? '#e9b9a4' : '#e4eef2'); set(s.fog.color, e ? '#dcb9b0' : '#e0eaee');
    set(hemi.color, e ? '#c3c1dc' : '#ffffff'); set(hemi.groundColor, e ? '#7d7280' : '#b9ad9c'); hemi.intensity = e ? .62 : .72;
    set(sun.color, e ? '#ffd0ac' : '#fff1d8'); sun.intensity = e ? .55 : .62;
    set(land.material.color, e ? '#b9abb4' : '#eeebe5'); set(seaE.material.color, e ? '#7d7896' : '#7fb0c0'); set(seaW.material.color, e ? '#a88a98' : '#7fb0c0');
    if (mapMat) set(mapMat.color, e ? '#c4b6c2' : '#ffffff');
    set(low.material.color, e ? '#cfc6c8' : '#ebe4da'); T.forEach(t => t.side.emissiveIntensity = e ? .95 : 0);
  }
  const light = (x, z) => { const p = real(); sun.target.position.set(x, 0, z); if (p) { const a = p.az * R, e = Math.max(2.5, p.alt) * R; sun.position.set(x + Math.sin(a) * Math.cos(e) * 1500, Math.sin(e) * 1500, z - Math.cos(a) * Math.cos(e) * 1500); } else sun.position.set(x - 900, st.eve && st.mode === 'time' ? 620 : 1100, z + 700); sun.target.updateMatrixWorld(); r.shadowMap.needsUpdate = true; };

  // camera state
  const orb = () => st.mode === 'fly' || st.mode === 'time', yr = () => st.mode === 'time' ? st.ty : st.year;
  let W, Hh, pitch = -4, zoom = 1, el = 26, dist = 950, az = 45, pan = new K.Vector3(), mz = 1, mx = 0, my = 0, queued = 0, spin = 0, key = '', lift = 0; // lift: how far the fly-around view tilts up to the sky
  const home = () => T.find(t => t.id === st.home), eye = () => { const t = home(); return Math.max(4, (st.floor - .4) / t.fl * t.h); };
  function style(shotId) {
    if (st.mode === 'time' && !shotId) {
      const built = T.filter(t => t.y <= st.ty), fresh = built.filter(t => t.y === st.ty), named = new Set((fresh.length ? fresh : [...built].sort((a, b) => b.h - a.h)).filter(t => !t.nl && !t.ctx).slice(0, 9));
      T.forEach(t => { const on = t.y <= st.ty; t.to = on ? 1 : 0; t.edge.visible = false; t.side.opacity = t.cap.opacity = 1; t.side.depthWrite = t.cap.depthWrite = true; t.g3.children.forEach(m => { if (m.isMesh) m.castShadow = true; });
        const c = fresh.includes(t) ? '#f2906f' : t.y > 2026 ? '#f6c3b2' : '#ffffff'; t.side.color.set(c); t.cap.color.set(c); t.hide = !named.has(t); t.tag.className = fresh.includes(t) ? 'own' : ''; t.tag.textContent = t.n + (t.uc ? ', under construction' : ''); });
      return;
    }
    T.forEach(t => { t.k = t.to = 1; t.hide = false; t.g3.scale.y = 1; });
    const h = home(), all = st.guess || shotId;
    T.forEach(t => {
      const own = shotId ? t.id === shotId : t === h, done = shotId || t.y <= yr(), fresh = !t.old && !t.ctx && (t.y > 2026 || t.g), on = (all || !t.g) && (shotId || st.mode !== 'win' || !own);
      t.g3.visible = !!on; t.edge.visible = !shotId && !done; t.side.opacity = t.cap.opacity = done ? 1 : .22; t.side.depthWrite = t.cap.depthWrite = !!done;
      t.g3.children.forEach(m => { if (m.isMesh) m.castShadow = !!done; });
      const c = shotId ? (own ? '#ffffff' : '#d8cfcc') : own ? '#ffd9a0' : fresh ? '#f3a78f' : '#ffffff'; t.side.color.set(c); t.cap.color.set(c);
      t.tag.className = own ? 'own' : t.old || t.ctx ? '' : fresh ? 'new' : ''; t.tag.textContent = t.n + (t.say ? ', ' + t.say : t.uc ? ', under construction' : done ? '' : ', due ' + t.y);
    });
  }
  function put(e, v3, hide, used, still) {
    const p = v3.clone().project(cam), w = e.offsetWidth || 90; let x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * Hh; const top = y; let off = hide || p.z > 1 || x < w / 2 || x > W - w / 2 || y > Hh - 70 || y < -200;
    if (still) off = off || y < (W < 600 ? 165 : 60) || used.some(u => Math.abs(u[0] - x) < (u[2] + w) / 2 + 4 && Math.abs(u[1] - y) < 26);
    else if (!off) { const lid = W < 600 && !stage.closest('.tm') ? 154 : 82; // crowded names stack upwards on a stem, so each still points at its own tower
      const hit = q => used.some(u => Math.abs(u[0] - x) < (u[2] + w) / 2 + 4 && Math.abs(u[1] - q) < 27), a = Math.max(lid, y - 20); let q = a;
      for (let k = 0; k < 9 && q >= lid && hit(q); k++) q -= 28; if (q < lid) { q = a; for (let k = 0; k < 4 && hit(q); k++) q += 28; } off = hit(q); y = q;
    }
    e.style.visibility = off ? 'hidden' : 'visible'; if (!off) { used.push([x, y, w]); e.style.transform = `translate(${x - w / 2}px,${y - 13}px)`; e.style.zIndex = 99 - used.length; e.style.setProperty('--s', Math.max(0, top - y - 13) + 'px'); }
  }
  // slide over to a newly picked tower instead of jumping
  let at, gl8 = 0; const glide = () => { const id = ++gl8, go = () => { if (id !== gl8 || st.mode !== 'fly') return; pan.x *= .88; pan.z *= .88; if (Math.hypot(pan.x, pan.z) < 1) { pan.x = pan.z = 0; paint(); return; } paint(); requestAnimationFrame(go); }; requestAnimationFrame(go); };
  function draw() {
    queued = 0; W = stage.clientWidth; Hh = stage.clientHeight; if (!W || !Hh) return;
    const z = r.getSize(new K.Vector2()); if (z.x !== W || z.y !== Hh) r.setSize(W, Hh);
    cam.clearViewOffset(); cam.aspect = W / Hh; cam.up.set(0, 1, 0); const h = home(); if (at && at !== h && st.mode === 'fly' && !calm) { pan.x += at.x - h.x; pan.z += at.z - h.z; glide(); } at = h; const k = [st.home, yr(), st.eve, st.guess, st.mode, st.sun, st.day].join(), tm = st.mode === 'time';
    if (k !== key) { key = k; mood(); style(); const q = tm ? 1750 : 750; Object.assign(sun.shadow.camera, { left: -q, right: q, top: q, bottom: -q, far: tm ? 5200 : 3200 }); sun.shadow.camera.updateProjectionMatrix(); tm ? light(-150, -250) : light(h.x, h.z); }
    if (tm) { let moving = 0; T.forEach(t => { t.k ??= t.to; if (t.k !== t.to) { const s = calm ? 1 : .085; t.k = Math.abs(t.to - t.k) <= s ? t.to : t.k + Math.sign(t.to - t.k) * s; if (t.k !== t.to) moving = 1; else r.shadowMap.needsUpdate = true; } const e = t.k * t.k * (3 - 2 * t.k); t.g3.visible = t.k > 0; t.g3.scale.y = Math.max(.001, e); }); if (moving) paint(); }
    if (st.mode === 'win') {
      cam.fov = Math.min(88, 2 * Math.atan(Math.tan(35 * R) / cam.aspect) / R) / zoom; const a = st.ang * R, p = pitch * R, y = eye();
      cam.position.set(h.x + Math.sin(a) * 17, y, h.z - Math.cos(a) * 17); cam.lookAt(cam.position.x + Math.sin(a) * Math.cos(p), y + Math.sin(p), cam.position.z - Math.cos(a) * Math.cos(p));
    } else if (orb()) {
      const by = tm ? 95 : h.h * .4; cam.fov = W < 600 ? 55 : 42; const tx = (tm ? -130 : h.x) + pan.x, tz = (tm ? -300 : h.z) + pan.z, a = az * R, e = el * R;
      cam.position.set(tx + Math.sin(a) * Math.cos(e) * dist, by + Math.sin(e) * dist, tz - Math.cos(a) * Math.cos(e) * dist); cam.lookAt(tx, by, tz); if (lift) cam.rotateX(lift * R);
      if (W < 600 && !tm && !lift) cam.setViewOffset(W, Hh, 0, -Hh * .16, W, Hh); // tall screens: more city, less empty foreground
    } else { cam.fov = 40; cam.up.set(0, 0, -1); const x = h.x * .6 + 100 + mx, q = h.z * .6 + my; cam.position.set(x, 2200 / mz, q); cam.lookAt(x, 0, q); }
    s.fog.near = tm ? 2300 : 1100; s.fog.far = st.mode === 'map' ? 99999 : tm ? 8500 : 5200; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position);
    { const p = real(); if (p) { const a = p.az * R, e = p.alt * R; disc.position.set(cam.position.x + Math.sin(a) * Math.cos(e) * 9000, cam.position.y + Math.sin(e) * 9000, cam.position.z - Math.cos(a) * Math.cos(e) * 9000); } }
    r.render(s, cam); const used = [];
    [...T].sort((a, b) => cam.position.distanceTo(a.g3.position) - cam.position.distanceTo(b.g3.position)).forEach(t => { const y = st.mode === 'win' ? Math.min(t.h, eye() + Math.hypot(t.x - h.x, t.z - h.z) * .3) : t.h; put(t.tag, new K.Vector3(t.x, y, t.z), !t.g3.visible || (st.names ? t.hide || !tm && (t.nl || t.ctx) && t.id !== st.home && t !== hov : t !== hov && (tm || t.id !== st.home)), used); });
    L.forEach(l => put(l.e, l.v, false, used, 1)); pins.forEach(l => { l.post.visible = !tm; put(l.e, l.v, tm || !st.names, used); });
  }
  let hov; // the tower under the mouse: its name shows even when names are off
  const paint = () => { if (!queued) queued = requestAnimationFrame(draw); };
  const mod = a => (a % 360 + 360) % 360, turned = () => { onTurn(); paint(); };

  // drag, pinch, wheel, keys
  const pts = new Map(); let pinch = 0, vel = 0, from = 0, hitTag = null;
  // a tap that didn't turn into a drag picks the tower under it, by name or by the building itself
  const ray = new K.Raycaster(), under = e => { const b = stage.getBoundingClientRect(); ray.setFromCamera(new K.Vector2((e.clientX - b.left) / W * 2 - 1, 1 - (e.clientY - b.top) / Hh * 2), cam); const h = ray.intersectObjects(T.filter(t => t.g3.visible).map(t => t.g3), true).find(x => x.object.isMesh && x.object.visible); return h && T.find(t => t.g3 === h.object.parent); };
  stage.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || pts.size || !Hh) return; const t = e.target === r.domElement ? under(e) : T.find(q => q.tag === e.target); stage.classList.toggle('over', !!t); if (t !== hov) { hov = t; paint(); } });
  stage.addEventListener('pointerleave', () => { if (hov) { hov = null; paint(); } });
  const zoomBy = f => { if (st.mode === 'win') zoom = Math.max(.8, Math.min(5, zoom * f)); else if (orb()) dist = Math.max(160, Math.min(3200, dist / f)); else mz = Math.max(.6, Math.min(7, mz * f)); paint(); };
  function move(dx, dy, slide) {
    if (!Hh) return; st.follow = false;
    if (st.mode === 'win') { const k = cam.fov / Hh; st.ang = mod(st.ang - dx * k); pitch = Math.max(-80, Math.min(88, pitch + dy * k)); turned(); }
    else if (orb()) {
      if (slide) { const a = az * R, k = dist / Hh; pan.x += (Math.cos(a) * dx - Math.sin(a) * dy) * k; pan.z += (Math.sin(a) * dx + Math.cos(a) * dy) * k; }
      else { az = mod(az + dx * .28); const q = el - lift + dy * .22, lo = 3; el = Math.max(lo, Math.min(88, lift ? (dy > 0 && lift - dy * .22 < 0 ? el + dy * .22 - lift : el) : el + dy * .22)); lift = st.mode === 'time' ? 0 : Math.max(0, Math.min(88 + el, lift ? lift - dy * .22 : q < lo ? lo - q : 0)); st.ang = mod(az + 180); onTurn(); } paint();
    } else { const k = 2200 / mz * 2 * Math.tan(20 * R) / Hh; mx -= dx * k; my -= dy * k; paint(); }
  }
  stage.onpointerdown = e => { if (e.target.closest('button,a,.br,.tb,.sbar,figure')) return; api.spin(false); gl8++; from = pts.size ? 0 : [e.clientX, e.clientY]; hitTag = T.find(t => t.tag === e.target); pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; vel = 0; stage.setPointerCapture(e.pointerId); stage.classList.add('drag', 'used'); };
  stage.onpointermove = e => {
    const p = pts.get(e.pointerId); if (!p) return; if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 6) from = 0; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomBy(g / pinch); pinch = g; return; }
    vel = dx; move(dx, dy, e.shiftKey || e.buttons === 2);
  };
  stage.onpointerup = stage.onpointercancel = e => { const tap = from && e.type === 'pointerup' && e.button !== 2; from = 0; if (!pts.delete(e.pointerId)) return; if (tap) { vel = 0; const t = hitTag || under(e), f = !hitTag && pins.length && ray.intersectObjects(pins.filter(p => p.post.visible).map(p => p.post), true)[0]; if (f && !t) f.object.userData.go.click(); else if (t) onPick(t); } pinch = 0; if (!pts.size) { stage.classList.remove('drag'); if (!calm && st.mode !== 'map' && Math.abs(vel) > 3 && !e.shiftKey && e.button !== 2) { let q = vel; const go = () => { if (pts.size || Math.abs(q) < .4 || !stage.clientWidth || st.mode === 'map') return; move(q, 0); q *= .92; requestAnimationFrame(go); }; go(); } } };
  stage.oncontextmenu = e => e.preventDefault();
  stage.addEventListener('wheel', e => { e.preventDefault(); stage.classList.add('used'); zoomBy(Math.exp(-e.deltaY * .0012)); }, { passive: false });
  stage.tabIndex = 0; stage.onkeydown = e => { const k = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key]; if (e.target === stage && k) { e.preventDefault(); move(...k); } else if (e.key === '+' || e.key === '=') zoomBy(1.2); else if (e.key === '-') zoomBy(1 / 1.2); };

  const near = () => stage.clientWidth < 600 ? 720 : 950; dist = near();
  let run = 0;
  const api = {
    ready: false, paint, zoomBy, draw,
    // turn and tilt so the sun sits in the upper part of the view, with the city below while it fits
    aim(p, now) { api.spin(false); const id = ++run, fly = st.mode === 'fly', a0 = st.ang, d = ((p.az + (fly ? 14 : 0) - a0 + 540) % 360) - 180, p0 = pitch, l0 = lift, up = Math.max(0, p.alt) - cam.fov * (W < 600 ? .04 : .28), p1 = Math.max(-4, Math.min(88, up)), l1 = Math.max(0, Math.min(88 + el, up + el)), t0 = performance.now();
      const set = k => { st.ang = mod(a0 + d * k); az = mod(st.ang + 180); if (fly) lift = l0 + (l1 - l0) * k; else pitch = p0 + (p1 - p0) * k; turned(); }; if (now || calm) { set(1); return; }
      const step = n => { if (id !== run) return; const k = Math.max(0, Math.min(1, (n - t0) / 700)); set(k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); },
    face(to) { lift = 0; api.spin(false); const id = ++run, from = st.ang, d = ((to - from + 540) % 360) - 180, t0 = performance.now(); if (st.mode === 'win') pitch = -4;
      const step = n => { if (id !== run) return; const k = calm ? 1 : Math.min(1, (n - t0) / 600), e = k * k * (3 - 2 * k); st.ang = mod(from + d * e); az = mod(st.ang + 180); turned(); if (k < 1) requestAnimationFrame(step); }; step(t0); },
    mode(m) { api.spin(false); lift = 0; run++; if (m === 'time') { dist = stage.clientWidth < 600 ? 2700 : 1950; el = 19; az = 160; pan.set(0, 0, 0); } else if (st.mode === 'time') { dist = near(); el = 26; } st.mode = m; if (m === 'fly') { az = mod(st.ang + 180); pan.set(0, 0, 0); } if (m === 'map') mx = my = 0; paint(); },
    spin(on) { spin = on; stage.querySelector('#spin')?.setAttribute('aria-pressed', !!on); if (!on) return; let last = performance.now(); const go = n => { if (!spin || !stage.clientWidth) return; const d = Math.min(50, n - last) * .012; last = n; st.ang = mod(st.ang + d); az = mod(st.ang + 180); turned(); requestAnimationFrame(go); }; requestAnimationFrame(go); },
    get spinning() { return !!spin; },
    shot(id, w, h, a = 222) { const t = T.find(q => q.id === id), was = st.eve; st.eve = st.shot = true; mood(); style(id); light(t.x, t.z); cam.clearViewOffset(); r.setPixelRatio(1); r.setSize(w, h); cam.aspect = w / h; cam.fov = 34; cam.up.set(0, 1, 0); s.fog.far = 5200;
      const D = t.h * 1.75 + 130, e = 9 * R; cam.position.set(t.x + Math.sin(a * R) * Math.cos(e) * D, t.h * .5 + Math.sin(e) * D, t.z - Math.cos(a * R) * Math.cos(e) * D); cam.lookAt(t.x, t.h * .47, t.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position);
      r.render(s, cam); const u = r.domElement.toDataURL('image/jpeg', .86); st.eve = was; st.shot = false; key = ''; r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(1, 1); paint(); return u; }
  };
  if (st.mode === 'time') api.mode('time');
  const ro = new ResizeObserver(paint); ro.observe(stage); mood();
  return api;
}
