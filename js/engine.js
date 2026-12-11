/* =====================================================================
   ENGINE — director (camera + scene-state tweens), HUD, pins,
   presenter controls.
   ===================================================================== */
(async function () {
  const T = THREE, S = STORE, { cues, chapters } = STORY;
  const $ = (s) => document.querySelector(s);
  const bootBar = $('#boot-bar'), bootTxt = $('#boot-txt');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeS = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
  const smooth = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
  const V = (a) => new T.Vector3(a[0], a[1], a[2]);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- boot ---------- */
  bootBar.style.width = '15%';
  try {
    await Promise.race([
      Promise.all(['400 40px "Bodoni Moda"', '400 16px "Inter"', '600 16px "Inter"', '400 12px "JetBrains Mono"'].map((f) => document.fonts.load(f))),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch (e) { /* offline: system fonts */ }
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]); } catch (e) { /* offline: system fonts */ }
  bootBar.style.width = '35%';

  const canvas = $('#gl');
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    bootTxt.innerHTML = 'WEBGL UNAVAILABLE — PLEASE OPEN IN CHROME OR EDGE WITH HARDWARE ACCELERATION ON';
    return;
  }
  let DPR = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(DPR);
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.physicallyCorrectLights = true;      // candela / lux units; intensities are tuned for this (store.js mkSpot, S.lights)
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  await new Promise((r) => setTimeout(r, 30));
  if (window.PEOPLE_GLB && Object.keys(window.PEOPLE_GLB).length) {        // optional rigged people (tools/embed_glb.py); falls back to procedural figures
    bootTxt.textContent = 'LOADING PEOPLE MODELS…';
    try { await S.loadPeople((k) => { bootBar.style.width = (35 + 35 * k) + '%'; }); } catch (e) { console.warn('people models failed, using procedural figures', e); S.glb = null; }
    bootTxt.textContent = 'ASSEMBLING PHOTO-INFORMED STORE MODEL…';
  }
  const scene = S.build(renderer);
  scene.background = new T.Color(0x060606);
  scene.fog = new T.Fog(0x060606, 95, 230);
  S.F1.position.y = 5; S.FB.position.y = -5; S.WFB.position.y = -5; S.WF1.position.y = 5; S.OL['-1'].position.y = -5; S.OL['1'].position.y = 5;
  bootBar.style.width = '75%';

  /* ---------- drifting dust motes: the store catches light ---------- */
  const MOTE = (() => {
    const D = S.dims, N = 900;
    const p = new Float32Array(N * 3), seed = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      p[i * 3] = D.minX + Math.random() * (D.maxX - D.minX);
      p[i * 3 + 1] = -4.6 + Math.random() * 11.2;
      p[i * 3 + 2] = D.minZ + Math.random() * (D.maxZ - D.minZ);
      seed[i * 3] = Math.random(); seed[i * 3 + 1] = Math.random(); seed[i * 3 + 2] = Math.random();
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(p, 3));
    geo.setAttribute('aSeed', new T.BufferAttribute(seed, 3));
    const mat = new T.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uSize: { value: 0.14 }, uColor: { value: new T.Color(0xfff1dd) } },
      vertexShader: `attribute vec3 aSeed; uniform float uTime; uniform float uSize; varying float vFade;
        void main(){
          vec3 pos = position;
          pos.x += sin(uTime * 0.12 + aSeed.x * 6.283) * 0.55;
          pos.y += sin(uTime * 0.19 + aSeed.y * 6.283) * 0.4;
          pos.z += cos(uTime * 0.1 + aSeed.z * 6.283) * 0.55;
          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * (240.0 / max(-mv.z, 1.0));
          vFade = smoothstep(0.0, 2.0, -mv.z) * (1.0 - smoothstep(28.0, 60.0, -mv.z));
        }`,
      fragmentShader: `uniform float uOpacity; uniform vec3 uColor; varying float vFade;
        void main(){
          float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
          gl_FragColor = vec4(uColor, a * uOpacity * vFade);
        }`,
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    });
    const pts = new T.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
    return mat;
  })();

  const camera = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 600);
  camera.position.set(0, 62, 2);
  const curLook = new T.Vector3(0, 0, -10);
  camera.lookAt(curLook);

  /* ---------- states (cascade) ----------
     build: ONE monotonic construction scalar, 0..8. Every stage is a window of it (see apply), so a back-step or a jump
     can never pass through an out-of-order state: 0-1 blueprint, 1-2 setting-out, 2-3 slabs, 3-4 frame,
     4-5 level -1 envelope + fit-out, 5-6 envelope 0/1, 6-7 fit-out 0/1 + people, 7-8 surroundings. */
  const DEF = { build: 0, grid: 0, wire: 0, solid: 0, lights: 0, roof: 0, open: 3, queue: 12, spread: 0, tidy: 0, focusOn: 0, lb: 0, kn: 5 };
  const STATES = []; const CAMS = [];
  let prevSt = { ...DEF, focus: [0, 0, 0] }, prevCam = cues[0].cam;
  cues.forEach((c) => { prevSt = { ...prevSt, ...(c.st || {}) }; STATES.push(prevSt); prevCam = c.cam || prevCam; CAMS.push(prevCam); });

  const P = { ...DEF };
  // panel-aware framing: shift the rendered frame so the look-at subject sits in the free part of the screen
  const vo = { cur: 0, t: 0 }, VO = 0.16;
  const panelShift = (pos) => (/^p-(left|wide-l|xwide-l|top-l)$/.test(pos || '') ? -VO : /^p-(right|wide-r|xwide-r)$/.test(pos || '') ? VO : 0);   // fraction of width; - moves the subject right
  const tw = {};
  const focusCur = new T.Vector3(), focusFrom = new T.Vector3(), focusTo = new T.Vector3();
  let focusT0 = 0;

  /* ---------- pre-compile shaders (avoid hitches) ---------- */
  S.solidGroups.forEach((g) => (g.visible = true));
  S.ROOF.visible = true;
  [S.PLAN, S.setout, S.stakes, S.studs, ...S.columns].forEach((o) => (o.visible = true));
  renderer.compile(scene, camera);
  bootBar.style.width = '100%';

  /* ---------- apply state to scene ---------- */
  let lastShadow = '', lastSolid = -1, lastTidy = -1, lastOpen = -1, lastQueue = -1;
  const CH = S.CH, U = S.bld.u.value;
  const win = (v, a, b) => clamp((v - a) / (b - a));
  const lvW = (li, a, b) => (li === 0 ? [a, b] : li === 1 ? [a * 0.9, b * 0.9] : [a * 0.9 + 0.1, b * 0.9 + 0.1]);   // as STORE.spec
  const fitOf = (li) => U[li ? CH.fit : CH.fitB];
  const lvWin = (li, a, b) => { const w = lvW(li, a, b); return win(fitOf(li), w[0], w[1]); };
  // backdrop arc: blueprint deep blue-black -> neutral studio -> the deck's store black
  const BG = [new T.Color(0x060606), new T.Color(0x171717), new T.Color(0x060606)], bgC = new T.Color();
  const hemiCool = new T.Color(0xe6e6e6), hemiWarm = S.lights.hemi.color.clone();
  let insK = 0;
  const OPEN_ORDER = [3, 4, 2, 5, 1, 6, 0, 7];
  const cOn = new T.Color(0xffffff), cBlack = new T.Color(0x000000), cOff = new T.Color(0x1d1d1d), cDim = new T.Color(0x9a9a9a);
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), s4 = new T.Vector3(1, 1, 1), p4 = new T.Vector3();

  function setSolid(v) {
    if (Math.abs(v - lastSolid) < 0.0005) return;
    lastSolid = v;
    const vis = v > 0.002;
    S.solidGroups.forEach((g) => (g.visible = vis));
    for (const m of S.allMats) {
      if (m.userData.skip) continue;
      m.opacity = m.userData.baseOpacity * v;
      const tr = m.userData.baseTransparent || v < 0.999;
      m.transparent = tr;
      if (!m.userData.baseTransparent) m.depthWrite = v > 0.35;
    }
  }
  function apply(now) {
    // construction channels (shader uniform array, see STORE.bld): every stage is a window of P.build
    const B = P.build;
    U[CH.so] = clamp(B - 1); U[CH.slab] = clamp(B - 2); U[CH.frame] = clamp(B - 3);
    U[CH.envB] = clamp((B - 4) / 0.45); U[CH.fitB] = clamp((B - 4.35) / 0.65);
    U[CH.env] = clamp(B - 5); U[CH.fit] = clamp(B - 6); U[CH.out] = clamp(B - 7);
    // blueprint + setting-out: ground ribbons held at a constant screen width (metres per CSS pixel at the look point)
    const mpp = 2 * camera.position.distanceTo(curLook) * Math.tan(camera.fov * Math.PI / 360) / innerHeight;
    const pu = S.PLAN.material.uniforms, su = S.setout.material.uniforms;
    pu.uP.value = clamp(B);
    pu.uMpp.value = mpp;
    pu.uOp.value = smooth(0, 0.1, B) * (1 - smooth(2.05, 2.6, B));
    S.PLAN.visible = pu.uOp.value > 0.002;
    su.uP.value = U[CH.so]; su.uMpp.value = mpp; su.uOp.value = (B > 1.0005 ? 1 : 0) * (1 - smooth(2.3, 2.9, B)); S.setout.visible = su.uOp.value > 0.002;
    S.stakes.visible = B > 1.0005 && U[CH.envB] < 0.6;                         // stakes end up inside the level -1 walls
    S.contact.material.opacity = 0.85 * ease(clamp(U[CH.slab] / 0.4)); S.contact.visible = S.contact.material.opacity > 0.002;
    S.columns.forEach((c, li) => { const op = 1 - smooth(0, 0.12, fitOf(li)); c.material.opacity = op; c.visible = U[CH.frame] > 0 && op > 0.002; });   // grid is a construction diagram: it clears for the fit-out
    S.studs.visible = U[CH.frame] > 0 && !(U[CH.envB] >= 0.6 && U[CH.env] >= 0.6);   // hidden once clad
    const LV = [0, 1, 2].map((li) => lvWin(li, 0.15, 0.5));                    // store lights per level, inside its fit-out
    S.gridMat.opacity = P.grid * (0.32 + 0.46 * (1 - P.lights));
    S.ringMat.opacity = 0.65 * P.solid * smooth(14, 30, camera.position.y) * U[CH.out];
    S.boundaryMat.opacity = S.ringMat.opacity;
    S.wireMat.opacity = P.wire * 0.8; S.WIRE.visible = P.wire > 0.002;
    setSolid(P.solid);
    S.ROOF.visible = P.roof > 0.5;
    // lights: unlit blueprint -> soft studio daylight (slabs to envelope) -> the store's own lighting
    const L = P.lights, Ls = S.lights, studio = smooth(1.6, 2.6, B), store = smooth(6.2, 7.0, B);
    const amb = Math.max(L, 0.85 * studio * (1 - store));
    Ls.hemi.intensity = Ls.hemi.userData.base * (0.3 + 0.7 * amb);
    Ls.hemi.color.copy(hemiCool).lerp(hemiWarm, Math.max(store, 1 - studio));
    Ls.key.intensity = Ls.key.userData.base * (0.1 + 0.9 * amb);
    // spots 0-2 level 0, 3-5 level 1, 6-7 level -1; each follows its own level's fit-out
    Ls.spots.forEach((p, i) => (p.intensity = p.userData.base * L * (i < 3 ? LV[1] : i < 6 ? LV[2] : LV[0])));
    const mallOn = smooth(0.18, 0.88, U[CH.out]);
    Ls.pOut.intensity = Ls.pOut.userData.base * (0.25 + 0.75 * L) * (0.3 + 0.7 * LV[1]) * (0.75 + 0.25 * mallOn);
    S.mallPracticals.emissiveIntensity = 0.55 * mallOn * L;
    renderer.toneMappingExposure = 1.04 + 0.14 * amb;
    S.rimU.value = 0.16 * L;
    bgC.copy(BG[0]).lerp(BG[1], studio).lerp(BG[2], store); scene.background.copy(bgC);
    // subtle interior haze: shorter fog and a level-tinted colour when the camera is inside the store (falls off toward the far corners).
    // Below level 0 and outside the outline (the level -1 beat) the camera is outdoors.
    const cp = camera.position, D = cp.distanceTo(curLook);
    insK += ((S.inPoly(cp.x, cp.z) ? 1 : smooth(-1.5, 0.5, cp.y)) - insK) * 0.08;
    const ins = (1 - smooth(8, 20, cp.y)) * insK, warm = smooth(4.2, 6.5, cp.y) * (1 - smooth(11, 14, cp.y));
    const fN = 95 + Math.max(0, D - 80), fF = 230 + Math.max(0, D - 80);         // long-lens plan view: fog moves out with the camera
    scene.fog.near = fN + (16 - fN) * ins; scene.fog.far = fF + (95 - fF) * ins;
    scene.fog.color.setRGB(bgC.r + 0.02 * ins + 0.015 * warm * ins, bgC.g + 0.02 * ins + 0.005 * warm * ins, bgC.b + 0.022 * ins - 0.01 * warm * ins);
    S.glow.forEach((g) => (g.m.opacity = g.k * L * LV[g.lvl] * P.solid));
    S.emis.forEach((e) => (e.m.emissiveIntensity = e.k * L * LV[e.lvl]));
    [S.downlightsB, S.downlights, S.leds].forEach((d, k) => {
      const Lv = LV[k], Lq = Math.round(L * 200) * 1000 + Math.round(Lv * 200);
      if (Lq === d.lastL) return;
      d.lastL = Lq;
      // on: the master level scatters (th, e.g. the dimmed debrief) and the fit-out sweeps from the corner (sw)
      for (let i = 0; i < d.n; i++) { const on = L > d.th[i] && (Lv >= 0.999 || Lv > d.sw[i] * 0.97); d.mesh.setColorAt(i, on ? cOn : cOff); d.halo.setColorAt(i, on ? cOn : cBlack); }
      d.mesh.instanceColor.needsUpdate = true; d.halo.instanceColor.needsUpdate = true;
    });
    // shadow window: only the level in view casts, so one level never throws shadows onto another
    const shMode = P.kn >= 50 ? 'B' : P.kn > 20 ? '0' : 'all';
    if (shMode !== lastShadow) {
      lastShadow = shMode;
      const on = { B: shMode === 'B', 0: shMode !== 'B', 1: shMode === 'all' };
      for (const k in S.casters) S.casters[k].forEach((o) => (o.castShadow = on[k]));
      [S.studs, ...S.columns].forEach((o) => (o.castShadow = shMode === 'all'));     // the frame spans all levels: no stripes on level -1 while it is in view
    }
    // counters
    const open = Math.round(P.open);
    if (open !== lastOpen) {
      lastOpen = open;
      S.counters0.forEach((c, i) => {
        const on = OPEN_ORDER.indexOf(i) < open;
        c.scr.material = on ? S.M.screenOn : S.M.screenOff;
        c.staff.visible = on;
        c.cust.visible = on;                       // one customer being served per open counter
        c.on = on;
      });
    }
    S.counters0.forEach((c) => { c.pool.material.opacity = c.on ? 0.07 * L * P.solid : 0; });
    const qn = Math.round(P.queue);
    if (qn !== lastQueue) { lastQueue = qn; S.queue0.forEach((f, i) => (f.visible = i < qn)); }
    // female staff (positions near trial rooms → spread on floor)
    const sp = P.spread;
    S.femaleStaff.forEach((s, i) => {
      const k = smooth(i * 0.12, 0.76 + i * 0.12, sp), pa = S.pathAt(s.path, k);      // follows the routed polyline, never through fixtures
      s.f.position.set(pa.x, 0, pa.z);
      const moving = k > 0.01 && k < 0.99;
      s.f.rotation.y = moving ? pa.yaw : (k >= 0.99 ? Math.PI * 0.85 : Math.PI / 2);
      S.pose(s.f, now * 6.5 + i, moving ? 1 : 0, now);
    });
    // untidy rack
    const td = Math.round(P.tidy * 100) / 100;
    if (td !== lastTidy) {
      lastTidy = td;
      const mess = 1 - td, im = S.gs0.mesh;
      S.messy.forEach((g) => {
        e4.set(g.rx * mess, g.ry, g.rz * mess); q4.setFromEuler(e4); p4.set(g.x, g.y + g.dy * mess, g.z);
        s4.set(1, g.sy || 1, 1); m4.compose(p4, q4, s4); im.setMatrixAt(g.i, m4);
      });
      im.instanceMatrix.needsUpdate = true;
      S.fallen.forEach((f) => (f.visible = mess > 0.5));
    }
    // focus reticle + spot
    const fk = clamp((now - focusT0) / 2.6);
    focusCur.lerpVectors(focusFrom, focusTo, ease(fk));
    const R = S.reticle;
    R.g.position.copy(focusCur); R.g.position.y += 0.015;
    R.mat.opacity = P.focusOn * 0.75 * P.solid;
    R.g.visible = R.mat.opacity > 0.01;
    R.r2.rotation.y = now * 0.4;
    const pulse = 1 + Math.sin(now * 2.2) * 0.04; R.g.scale.set(pulse, 1, pulse);
    Ls.spot.position.set(focusCur.x + 1.5, focusCur.y + 4.3, focusCur.z + 2);
    Ls.spot.target.position.copy(focusCur);
    Ls.spot.intensity = P.focusOn * Ls.spot.userData.base * L;
    document.documentElement.style.setProperty('--lb', P.lb > 0.5 ? '8vh' : '0vh');
    // Preserve the store's natural colours and keep the photographic treatment subtle.
    MOTE.uniforms.uOpacity.value = 0.4 * L * P.solid * smooth(1.4, 3.2, B);
    POST.set({
      bloom: 0.08 + 0.16 * L,
      grain: 0.012 + 0.008 * (1 - L),
      vignette: 0.15,
      scan: 0.08,
      exposure: 1.04,
    });
  }

  /* ---------- walkers ---------- */
  const turn = (f, target, k) => { let d = target - f.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.rotation.y += d * k; };
  function loopPose(w, s, f) {                       // position + heading on a walker's closed loop at arc length s
    s = ((s % w.L) + w.L) % w.L;
    let seg = w.segs[0];
    for (const g of w.segs) if (s >= g.s && s < g.s + g.l) { seg = g; break; }
    f.position.lerpVectors(seg.a, seg.b, (s - seg.s) / seg.l);
    turn(f, Math.atan2(seg.b.x - seg.a.x, seg.b.z - seg.a.z), 0.12);
  }
  function pathPose(c, d, f) {                       // position + heading at distance d along a walk-in route
    let i = 1; while (i < c.cum.length - 1 && c.cum[i] < d) i++;
    const a = c.path[i - 1], b = c.path[i] || a, l = c.cum[i] - c.cum[i - 1], t = l > 0 ? clamp((d - c.cum[i - 1]) / l) : 1;
    f.position.x = a[0] + (b[0] - a[0]) * t; f.position.z = a[1] + (b[1] - a[1]) * t;
    if (l > 0) turn(f, Math.atan2(b[0] - a[0], b[1] - a[1]), 0.2);
  }
  /* People walk in once their level is fitted out (the last 40% of its fit-out window), staggered by distance from the
     entry, scaling in over their first steps. Walkers' loop clocks are anchored when their walk-in ends, and frozen into
     an arc when they walk back out, so neither direction teleports. */
  function updateWalkers(now) {
    // standing people: subtle idle (weight shift, small turns)
    for (const f of S.idlePeople) if (f.visible && f.scale.x > 0 && f.parent && f.parent.visible) S.pose(f, 0, 0, now);
    const G = [lvWin(0, 0.6, 1), lvWin(1, 0.6, 1), lvWin(2, 0.6, 1)];
    for (const c of S.crowd) {
      const f = c.f, w = c.w, k = clamp((G[c.li] - c.key * 0.4) / 0.6), tail = c.cum[c.cum.length - 1];
      if (k <= 0) { f.scale.setScalar(0); if (w) { w.arc = 0; w.t0 = null; } continue; }
      f.scale.setScalar(smooth(0, 0.12, k));
      if (w && k >= 1) {
        if (w.t0 == null) w.t0 = now - (w.arc || 0) / w.speed;
        const s = w.off + (now - w.t0) * w.speed;
        loopPose(w, s, f); S.pose(f, s * 4.6, Math.min(1, 0.25 + w.speed), now);
        continue;
      }
      if (k >= 1) {                                                  // arrived: standing people back on their spot; female staff are placed by apply()
        if (!c.fs) { const e = c.path[c.path.length - 1]; f.position.x = e[0]; f.position.z = e[1]; turn(f, c.ry, 0.15); }
        continue;
      }
      if (w && w.t0 != null) { w.arc = ((now - w.t0) * w.speed) % w.L; w.t0 = null; }
      const d = k * (tail + (w ? w.arc || 0 : 0));
      if (d <= tail) pathPose(c, d, f); else loopPose(w, w.off + d - tail, f);
      S.pose(f, d * 4.6, 1, now);
    }
    S.updateBlobs();
  }

  /* ---------- camera director ---------- */
  /* Rig mode (cam.rig = { l: look-at, fov, tilt, az (deg), r: half-height of the framed subject in metres }).
     The camera sits at distance r / tan(fov/2) from l, so interpolating fov while r is held is a dolly-zoom; a tilt
     just under 90 deg with a long lens (fov ~8) gives a near-orthographic plan. Rig-to-rig moves interpolate these
     parameters instead of positions; the hold-orbit is folded into the rig so the next move starts where the camera is. */
  const D2R = Math.PI / 180;
  const rigPose = (r, pos, look) => {
    look.set(r.l[0], r.l[1], r.l[2]);
    const t = r.tilt * D2R, a = r.az * D2R, d = r.r / Math.tan(r.fov * D2R / 2);
    pos.set(look.x + Math.sin(a) * Math.cos(t) * d, look.y + Math.sin(t) * d, look.z + Math.cos(a) * Math.cos(t) * d);
  };
  let move = null, arriveAt = 0, curCam = CAMS[0], rigCur = null;
  function startMove(c, durOverride) {
    const from = { pos: camera.position.clone(), look: curLook.clone(), fov: camera.fov, rig: c.rig && rigCur ? { ...rigCur, l: rigCur.l.slice() } : null };
    const to = c.rig ? { pos: new T.Vector3(), look: new T.Vector3(), fov: c.rig.fov, rig: c.rig } : { pos: V(c.p), look: V(c.l), fov: c.fov || 42 };
    if (c.rig) rigPose(c.rig, to.pos, to.look);
    const dist = from.pos.distanceTo(to.pos);
    const dur = durOverride !== undefined ? durOverride : c.d !== undefined ? c.d : clamp(2.2 + dist * 0.045, 2.4, 6);
    let curve = null;
    if (c.via && durOverride === undefined && !motion.matches) curve = new T.CatmullRomCurve3([from.pos, ...c.via.map(V), to.pos], false, 'centripetal', 0.5);
    const now = clock.getElapsedTime();
    move = { from, to, t0: now, dur: motion.matches ? 0.25 : Math.max(dur, 0.05), curve };
    arriveAt = now + move.dur;
    curCam = c;
  }
  const tmpA = new T.Vector3(), tmpB = new T.Vector3(), base = new T.Vector3(), baseLook = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  function updateCamera(now) {
    if (!move) return;
    const k = clamp((now - move.t0) / move.dur);
    const e = k * k * (3 - 2 * k);
    const s = Math.max(0, now - arriveAt), c = curCam;
    // Settle into a finite reveal; the framing stays put if the presenter holds the cue.
    const orbit = motion.matches ? 0 : (c.orbit || 0) * 12 * smooth(0, 12, s);
    if (move.to.rig && (move.from.rig || k >= 1)) {
      const A = move.from.rig || move.to.rig, Z = move.to.rig, mix = (a, b) => a + (b - a) * e;
      const azDelta = Math.atan2(Math.sin((Z.az - A.az) * D2R), Math.cos((Z.az - A.az) * D2R)) / D2R;
      const r = { l: [mix(A.l[0], Z.l[0]), mix(A.l[1], Z.l[1]), mix(A.l[2], Z.l[2])], fov: mix(A.fov, Z.fov), tilt: mix(A.tilt, Z.tilt), az: A.az + e * azDelta + orbit / D2R, r: mix(A.r, Z.r) };
      rigPose(r, base, baseLook); camera.fov = r.fov; rigCur = r;
    } else if (move.curve) {
      rigCur = null;
      move.curve.getPointAt(e, base);
      move.curve.getPointAt(Math.min(e + 0.10, 1), tmpA);
      baseLook.lerpVectors(move.from.look, move.to.look, e);
      baseLook.lerp(tmpA, 0.65 * smooth(0, 0.24, k) * (1 - smooth(0.46, 0.92, k)));
    } else {
      rigCur = null;
      base.lerpVectors(move.from.pos, move.to.pos, e);
      baseLook.lerpVectors(move.from.look, move.to.look, e);
    }
    if (!rigCur) camera.fov = move.from.fov + (move.to.fov - move.from.fov) * e;
    // hold behaviour: push-in / orbit / micro-sway (continuous from arrival); rig mode orbits through its azimuth
    if (orbit && !rigCur) {
      tmpB.copy(base).sub(baseLook);
      tmpB.applyAxisAngle(up, orbit);
      base.copy(baseLook).add(tmpB);
    }
    if (c.push && !motion.matches) {
      tmpB.copy(baseLook).sub(base).normalize();
      base.addScaledVector(tmpB, c.push * smooth(0, 12, s));
    }
    camera.position.copy(base);
    curLook.copy(baseLook);
    camera.lookAt(curLook);
    const D = base.distanceTo(baseLook);                 // long-lens plan: pull the clip planes out with the camera (depth precision)
    camera.near = D > 90 ? D * 0.05 : 0.05; camera.far = Math.max(600, D * 2 + 200);
    camera.updateProjectionMatrix();
  }

  /* ---------- tweens ---------- */
  function setTargets(i, quick) {
    const st = STATES[i], cue = cues[i], now = clock.getElapsedTime();
    Object.keys(DEF).forEach((k) => {
      const to = st[k];
      if (to === P[k] && !tw[k]) return;
      const spec = (!quick && cue.tw && cue.tw[k]) || null;
      const dur = quick ? 1.2 : spec ? spec[0] : k === 'roof' ? (move ? move.dur * 0.6 : 1) : 2.4;
      const delay = quick ? 0 : spec ? spec[1] : k === 'roof' && to > P[k] ? (move ? move.dur * 0.35 : 0) : 0;
      tw[k] = { from: P[k], to, t0: now + delay, dur };
    });
    focusFrom.copy(focusCur); focusTo.set(...st.focus); focusT0 = now;
  }
  function updateTweens(now) {
    for (const k in tw) {
      const t = tw[k]; const x = clamp((now - t.t0) / t.dur);
      if (now < t.t0) continue;
      P[k] = t.from + (t.to - t.from) * (k === 'build' ? x : easeS(x));   // build is linear: each element eases itself
      if (x >= 1) { P[k] = t.to; delete tw[k]; }
    }
  }

  /* ---------- HUD ---------- */
  const stage = $('#stage'), pinsEl = $('#pins'), labelsEl = $('#labels'), card = $('#card');
  const photoMatch = $('#photo-match'), matchImage = photoMatch.querySelector('img'), matchCaption = photoMatch.querySelector('figcaption');
  const noteEl = $('#note'), srcEl = $('#src'), notesBody = $('#notes-body');
  const footer = noteEl.parentElement, lbTop = $('#lb-top');
  // panels sit in the band between the top HUD row and the top of the footer note (measured, so a long note never
  // runs under a panel); the gap scales with the viewport like the rest of the type
  // (layout height, not the animated position, so a letterbox change mid-move cannot squeeze the band)
  function fitFooter() {
    stage.style.setProperty('--footer-h', `${footer.offsetHeight}px`);
    stage.querySelectorAll('.panel.in').forEach(fitPanel);
  }
  const panelRO = new ResizeObserver((es) => es.forEach((e) => fitPanel(e.target)));   // band changed (letterbox, footer): refit
  const prog = $('#progress');
  // one segment per slide (cue ch 1..10 -> segment 0..9); the title starter (ch 0) has none. The caption on the
  // current segment is the slide's own title (STORY.chapters is built from the card titles);
  // segments in the right half hang their caption leftwards so it never runs off screen
  chapters.forEach((name, ci) => {
    const seg = document.createElement('div'); seg.className = 'seg'; seg.innerHTML = `<b></b><span>${name}</span>`;
    if (ci >= chapters.length / 2) seg.dataset.side = 'r';
    prog.appendChild(seg);
  });
  let pins = [], labels = [], timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); };
  const SCR = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·—';

  function scramble(el, finalText) {
    // decode towards a known final string; a newer scramble on the same element cancels this one
    const final = finalText || el.textContent, start = performance.now(), dur = 700, token = (el._scr = (el._scr || 0) + 1);
    if (motion.matches) { el.textContent = final; return; }
    function f(t) {
      if (el._scr !== token) return;
      const k = clamp((t - start) / dur), n = Math.floor(final.length * k);
      el.textContent = final.slice(0, n) + final.slice(n).replace(/[^\s]/g, () => SCR[(Math.random() * SCR.length) | 0]);
      if (k < 1) requestAnimationFrame(f); else el.textContent = final;
    }
    requestAnimationFrame(f);
  }
  function countUp(el) {
    const to = +el.dataset.count, fmt = el.dataset.fmt, dec = +(el.dataset.dec || 0), start = performance.now(), dur = 900;
    const out = (v) => (dec ? v.toFixed(dec) : fmt === 'in' ? Math.round(v).toLocaleString('en-IN') : String(Math.round(v)));
    if (motion.matches) { el.textContent = out(to); return; }
    function f(t) {
      const k = clamp((t - start) / dur);
      el.textContent = out(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(f); else el.textContent = out(to);
    }
    requestAnimationFrame(f);
  }
  // shrink a panel's contents until they fit its box: panels never scroll or clip
  function fitPanel(el) {
    const b = el.querySelector('.box'); if (!b) return;
    let w = b.querySelector(':scope > .fit');
    if (!w) { w = document.createElement('div'); w.className = 'fit'; while (b.firstChild) w.appendChild(b.firstChild); b.appendChild(w); }
    let z = 1; w.style.zoom = 1;
    while (z > 0.2 && (b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1)) { z -= 0.04; w.style.zoom = z; }
  }
  function revealPanel(el) {
    el.classList.add('in');
    // rows follow the panel wipe in a fast, even cascade: the last row starts by 0.4 s and has settled by 1.0 s,
    // however many rows the panel has (row transitions are 0.5 s opacity / 0.6 s rise)
    const rows = el.querySelectorAll('.r'), step = Math.min(0.06, 0.3 / Math.max(1, rows.length - 1));
    // title frames: the first line, then the wordmark resolves, then the credits arrive one by one
    const title = el.classList.contains('p-title');
    rows.forEach((r, i) => (r.style.transitionDelay = `${(title ? (i ? 1.25 + i * 0.2 : 0.1) : 0.1 + i * step).toFixed(3)}s`));
    el.querySelectorAll('.zara span').forEach((r, i) => (r.style.transitionDelay = `${0.25 + i * 0.14}s`));
    el.querySelectorAll('.kick').forEach((k) => later(() => scramble(k), 120));
    el.querySelectorAll('[data-count]').forEach((c, i) => later(() => countUp(c), 280 + i * 70));
    el.querySelectorAll('[data-w]').forEach((b, i) => later(() => (b.style.width = b.dataset.w + '%'), 300 + i * 90));
    el.querySelectorAll('.dots').forEach((d, j) => d.querySelectorAll('i').forEach((x, i) => later(() => x.classList.add('on'), 380 + j * 260 + i * 22)));
  }
  function buildPins(list) {
    pinsEl.innerHTML = ''; pins = [];
    (list || []).forEach((p) => {
      const el = document.createElement('div'); el.className = 'pin' + (p.warm ? ' warm' : '');
      const dx = p.dx || 0, dy = p.dy || 0, hasLbl = p.k || p.v;
      // label position is solved every frame in layoutPins (authored dx/dy is the first choice)
      el.innerHTML = `<div class="dot"></div>` + (hasLbl ? `<svg width="1" height="1"><line x1="0" y1="0" x2="${dx}" y2="${dy}"/></svg><div class="pl">${p.k ? `<div class="k">${p.k}</div>` : ''}<div class="v">${p.v}</div></div>` : '');
      pinsEl.appendChild(el);
      pins.push({ el, def: p, pl: el.querySelector('.pl'), line: el.querySelector('line'), sx: 0, sy: 0 });
    });
  }
  function buildLabels(list) {
    labelsEl.innerHTML = ''; labels = [];
    (list || []).filter((l) => l.t).forEach((l, i) => {        // a label with no text keeps its slot in the story but is not drawn
      const el = document.createElement('div'); el.className = 'blabel' + (l.dim ? ' dim' : ''); el.textContent = l.t; labelsEl.appendChild(el);
      labels.push({ el, p: V(l.p), dim: l.dim });
      later(() => el.classList.add('on'), 1800 + i * 350);
    });
  }
  const pv = new T.Vector3();
  function pinWorld(def, out) {
    if (def.follow) {
      const [kind, idx] = def.follow.split(':');
      const f = kind === 'staff0' ? S.staff0[+idx].f : kind === 'female' ? S.femaleStaff[+idx].f : null;
      if (!f) return out.set(0, 0, 0);
      f.getWorldPosition(out); out.y += 1.9; return out;
    }
    return out.set(def.p[0], def.p[1], def.p[2]);
  }
  function projectAll() {
    const W = innerWidth, H = innerHeight;
    const place = (p, w) => {
      const el = p.el;
      pv.copy(w).project(camera);
      if (pv.z > 1 || pv.z < -1 || Math.abs(pv.x) > 1.3 || Math.abs(pv.y) > 1.3) { el.style.visibility = 'hidden'; p.off = true; return; }
      p.off = false; p.sx = (pv.x * 0.5 + 0.5) * W; p.sy = (-pv.y * 0.5 + 0.5) * H;
      el.style.visibility = 'visible';
      el.style.transform = `translate(${p.sx.toFixed(1)}px,${p.sy.toFixed(1)}px)`;
    };
    pins.forEach((p) => place(p, pinWorld(p.def, tmpA)));
    const obs = overlayObstacles();
    layoutPins(W, H, obs);
    layoutLabels(W, H, obs);
  }
  /* everything a pin or a 3D label must keep clear of: the open panel, the HUD text blocks, the photo match.
     Rects are padded so callouts never touch the text they avoid. */
  const hudObs = ['.hud-tl', '.hud-tr', '.hud-bl', '.disclosure', '#progress'].map((s) => $(s));
  function overlayObstacles() {
    const o = [];
    const add = (el, pad, panel) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || +getComputedStyle(el).opacity < 0.05) return;
      o.push({ x: r.left - pad, y: r.top - pad, w: r.width + 2 * pad, h: r.height + 2 * pad, panel });
    };
    add(stage.querySelector('.panel.in .box'), 10, true);
    if (!$('#hud').classList.contains('hidden')) hudObs.forEach((el) => add(el, 6, true));
    if (photoMatch.classList.contains('on')) add(photoMatch, 8, true);
    return o;
  }
  const overlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  /* pins: the authored dx/dy is the first choice; if that callout would leave the safe area or cover the panel, the HUD,
     another callout or another pin's dot, the mirrored / pushed-out alternatives are tried and the cheapest wins.
     A small hysteresis keeps the choice stable while the camera drifts, and offsets are eased so a flip glides.
     A pin whose anchor sits under the panel or the HUD fades out instead of pointing into text. */
  function layoutPins(W, H, obs) {
    if (!pins.length) return;
    const lbH = lbTop.getBoundingClientRect().height, u = Math.min(W / 100, H / 56.25), M = Math.max(10, u * 1.1);
    const L = M, R = W - M, T = lbH + u * 4.6, B = H - lbH - M;       // callouts start below the top HUD row, like the panels
    const dots = pins.filter((p) => !p.off).map((p) => ({ x: p.sx - 10, y: p.sy - 10, w: 20, h: 20, p }));
    const placed = [];
    pins.forEach((p) => {
      if (p.off) return;
      const under = p.sx < L || p.sx > R || p.sy < T || p.sy > B || obs.some((b) => p.sx > b.x && p.sx < b.x + b.w && p.sy > b.y && p.sy < b.y + b.h);
      p.el.classList.toggle('occl', under);
      if (under || !p.pl) return;
      const w = p.pl.offsetWidth, h = p.pl.offsetHeight;
      const dx0 = p.def.dx || 60, dy0 = p.def.dy || -70;
      const cands = [[dx0, dy0], [-dx0, dy0], [dx0, -dy0], [-dx0, -dy0], [dx0 * 1.9, dy0], [-dx0 * 1.9, dy0], [dx0, dy0 * 1.7], [-dx0, dy0 * 1.7], [dx0, -dy0 * 1.7], [-dx0, -dy0 * 1.7]];
      let best = null;
      cands.forEach(([dx, dy], k) => {
        const r = { x: p.sx + (dx < 0 ? dx - w : dx), y: p.sy + dy - h / 2, w, h };
        let cost = k * 3;
        cost += 500 * (Math.max(0, L - r.x) + Math.max(0, r.x + w - R) + Math.max(0, T - r.y) + Math.max(0, r.y + h - B));
        for (const b of obs) cost += 6 * overlap(r, b);
        for (const b of placed) cost += 6 * overlap(r, b);
        for (const d of dots) if (d.p !== p) cost += 6 * overlap(r, d);
        if (k === p.choice) cost -= 240;
        if (!best || cost < best.cost) best = { cost, r, k };
      });
      const r = best.r;
      r.x = Math.min(Math.max(r.x, L), R - w); r.y = Math.min(Math.max(r.y, T), B - h);      // last resort: clamp into the safe area
      p.choice = best.k; placed.push(r);
      const tx = r.x - p.sx, ty = r.y - p.sy;
      if (p.ox === undefined || !p.el.classList.contains('on')) { p.ox = tx; p.oy = ty; } else { p.ox += (tx - p.ox) * 0.3; p.oy += (ty - p.oy) * 0.3; }
      p.pl.style.left = p.ox.toFixed(1) + 'px'; p.pl.style.top = p.oy.toFixed(1) + 'px';
      const ex = p.ox + w / 2 < 0 ? p.ox + w : p.ox, ey = p.oy + h / 2;                    // leader meets the near side, mid-height
      p.line.setAttribute('x2', ex.toFixed(1)); p.line.setAttribute('y2', ey.toFixed(1));
    });
  }
  /* labels: anchor right of the point (flip left near the edge), clamp to viewport, then push clear of
     panel / HUD / pins / other labels. Offsets are lerped so nothing jitters. */
  function layoutLabels(W, H, hudAndPanel) {
    const lbH = lbTop.getBoundingClientRect().height;
    const M = 12, hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const obs = hudAndPanel.slice();
    const add = (el) => { const r = el.getBoundingClientRect(); if (r.width) obs.push({ x: r.left - 4, y: r.top - 4, w: r.width + 8, h: r.height + 8, panel: false }); };
    pinsEl.querySelectorAll('.pin.on:not(.occl) .dot, .pin.on:not(.occl) .pl').forEach(add);
    const L = [];
    labels.forEach((l) => {
      pv.copy(tmpB.copy(l.p).applyMatrix4(S.WF0.matrixWorld)).project(camera);
      if (pv.z > 1 || pv.z < -1 || Math.abs(pv.x) > 1.3 || Math.abs(pv.y) > 1.3) { l.el.style.visibility = 'hidden'; return; }
      const w = l.el.offsetWidth, h = l.el.offsetHeight, sx = (pv.x * 0.5 + 0.5) * W, sy = (-pv.y * 0.5 + 0.5) * H;
      let x = l.dim ? sx - w / 2 : sx + 8; if (!l.dim && x + w > W - M) x = sx - 8 - w;   // dimension strings sit centred on their line
      x = Math.max(M, Math.min(W - M - w, x));
      L.push({ l, w, h, x, y: Math.max(lbH + M, Math.min(H - lbH - M - h, sy - h / 2)) });
    });
    L.sort((a, b) => a.y - b.y);
    const placed = [];
    L.forEach((o) => {
      const r = { x: o.x, y: o.y, w: o.w, h: o.h };           // resolve from the base position each frame (stable target)
      let ok = false;
      for (let it = 0; it < 12 && !ok; it++) {
        const c = obs.concat(placed).find((b) => hit(r, b));
        if (!c) { ok = true; break; }
        if (c.panel) {                                          // smallest move out of the panel that stays on screen
          const cand = [[c.x - M / 2 - r.w, r.y], [c.x + c.w + M / 2, r.y], [r.x, c.y - M / 2 - r.h], [r.x, c.y + c.h + M / 2]]
            .filter(([x, y]) => x >= M && y >= lbH + M && x + r.w <= W - M && y + r.h <= H - lbH - M)
            .sort((a, b) => Math.abs(a[0] - r.x) + Math.abs(a[1] - r.y) - Math.abs(b[0] - r.x) - Math.abs(b[1] - r.y));
          if (!cand.length) break;
          r.x = cand[0][0]; r.y = cand[0][1];
        } else {
          const down = c.y + c.h - r.y + 6, up = r.y + r.h - c.y + 6;   // overlap + 6px
          r.y += (r.y + r.h + down <= H - lbH - M) ? down : -up;
          if (r.y < lbH + M || r.y + r.h > H - lbH - M) break;
        }
      }
      if (!ok) { o.l.el.style.visibility = 'hidden'; return; }
      placed.push({ x: r.x, y: r.y, w: r.w, h: r.h });
      const tx = r.x - o.x, ty = r.y - o.y, l = o.l;
      if (l.ox === undefined || !l.el.classList.contains('on')) { l.ox = tx; l.oy = ty; } else { l.ox += (tx - l.ox) * 0.3; l.oy += (ty - l.oy) * 0.3; }
      l.el.style.visibility = 'visible';
      l.el.style.transform = `translate(${(o.x + l.ox).toFixed(1)}px,${(o.y + l.oy).toFixed(1)}px)`;
    });
  }

  /* ---------- go to cue ---------- */
  let cur = -1;
  function go(i, jump) {
    if (i < 0 || i >= cues.length || i === cur) return;
    const dirFwd = i > cur, adjacent = Math.abs(i - cur) === 1;
    cur = i;
    const c = cues[i];
    document.body.classList.toggle('b-title', !!(c.panel && c.panel.pos === 'p-title'));   // opening and closing title frames: pure black, no HUD
    timers.forEach(clearTimeout); timers = [];
    photoMatch.classList.remove('on');
    if (c.photoMatch && !motion.matches) {
      matchImage.src = `evidence/${c.photoMatch.src}`;
      matchImage.alt = c.photoMatch.label;
      matchCaption.textContent = c.photoMatch.label;
      const hold = c.card ? 2300 : 120;
      later(() => photoMatch.classList.add('on'), hold);
      later(() => photoMatch.classList.remove('on'), hold + 1150);
    }
    // camera
    const camDef = CAMS[i];
    if (!adjacent && cur !== 0) startMove(camDef, Math.min(2.4, camDef.d || 2.4));
    else startMove(camDef);
    setTargets(i, !adjacent || !dirFwd);
    const moveMs = move.dur * 1000;
    // panels
    stage.querySelectorAll('.panel').forEach((p) => { p.classList.add('out'); p.classList.remove('in'); p.style.transition = 'opacity .2s'; p.style.opacity = 0; setTimeout(() => p.remove(), 260); });   // leaving panels (e.g. the title's big ZARA) vanish fast, so no ghost lingers over the 3D view
    card.classList.remove('on', 'exit'); document.body.classList.remove('carding');
    const useCard = c.card && dirFwd && adjacent && !motion.matches;
    if (useCard) POST.hit();
    if (useCard) {
      // shutter in from the left, the slide numeral ticks over from the previous slide, then the card wipes off to the right
      const fm = /^(\w+) (\d+) \/ (\d+)$/.exec(c.card.file), fileEl = card.querySelector('.card-file');
      if (fm) { const n = +fm[2], pad = (v) => String(v).padStart(2, '0'); fileEl.innerHTML = `${fm[1]} <span class="tick"><span class="tk"><i>${pad(Math.max(0, n - 1))}</i><i>${pad(n)}</i></span></span> / ${fm[3]}`; }
      else fileEl.textContent = c.card.file;
      card.querySelector('.card-kicker').textContent = c.card.kicker;
      card.querySelector('.card-title').textContent = c.card.title;
      card.querySelector('.card-sub').textContent = c.card.sub;
      later(() => { card.classList.add('on'); document.body.classList.add('carding'); }, 60);
      later(() => { card.classList.add('exit'); card.classList.remove('on'); document.body.classList.remove('carding'); }, 2050);
      later(() => card.classList.remove('exit'), 2700);
    }
    const pd = motion.matches ? 300 : c.panel?.delay ?? (useCard ? 2200 : Math.min(moveMs * 0.45 + 180, 2000));
    vo.t = useCard ? 0 : c.panel ? panelShift(c.panel.pos) : 0;
    if (c.panel) {
      if (useCard) later(() => (vo.t = panelShift(c.panel.pos)), pd);
      later(() => {
        const el = document.createElement('div'); el.className = 'panel ' + c.panel.pos; el.innerHTML = c.panel.html; stage.appendChild(el); fitPanel(el); panelRO.observe(el);
        el.getBoundingClientRect(); setTimeout(() => revealPanel(el), 40);
      }, (dirFwd && adjacent) ? pd : 300);
    }
    buildPins(c.pins);
    const pinDelay = Math.max(moveMs * 0.9, (dirFwd && adjacent) ? pd + 500 : 600);
    pins.forEach((p, k) => later(() => p.el.classList.add('on'), pinDelay + k * 300));
    buildLabels(c.labels);
    // footer: the old note goes at once (so the panel band is measured against the new one), the new one fades up
    for (const e of [noteEl, srcEl]) { e.style.transition = 'none'; e.style.opacity = 0; }
    noteEl.textContent = c.note || ''; srcEl.textContent = c.src || '';
    noteEl.getBoundingClientRect();
    for (const e of [noteEl, srcEl]) e.style.transition = '';
    fitFooter();
    later(() => { fitFooter(); noteEl.style.opacity = 1; srcEl.style.opacity = 1; }, 600);
    notesBody.innerHTML = (c.notes || '<p>—</p>') + (c.note ? `<p><b>On-screen note:</b> ${c.note}</p>` : '');
    $('#cueno').textContent = c.ch ? `SLIDE ${String(c.ch).padStart(2, '0')} / ${String(chapters.length).padStart(2, '0')}` : 'TITLE';
    const seg = c.ch - 1;                                    // the title starter (ch 0) lights no segment
    [...prog.children].forEach((s, ci) => { s.className = 'seg' + (ci < seg ? ' done' : ci === seg ? ' cur' : ''); s.querySelector('b').style.width = ci === seg ? '100%' : ''; });
    if (c.ch !== lastCh) {                                   // new slide: the rail sweeps warm and its caption decodes
      const s = prog.children[seg];
      if (s && !motion.matches) { s.classList.add('sweep'); scramble(s.querySelector('span'), chapters[seg]); }
      lastCh = c.ch;
    }
  }
  let lastCh = -1;

  /* ---------- film grain ---------- */
  const grain = $('#fx-grain'), gctx = grain.getContext('2d');
  const tile = document.createElement('canvas'); tile.width = tile.height = 160;
  const tctx = tile.getContext('2d'), id = tctx.createImageData(160, 160);
  for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; }
  tctx.putImageData(id, 0, 0);
  const pattern = gctx.createPattern(tile, 'repeat');
  function sizeGrain() { grain.width = Math.ceil(innerWidth / 2); grain.height = Math.ceil(innerHeight / 2); }
  sizeGrain();
  let gf = 0;
  function drawGrain() {
    if ((gf++ & 1) === 0) return;
    gctx.save(); gctx.translate((Math.random() * 160) | 0, (Math.random() * 160) | 0); gctx.fillStyle = pattern; gctx.fillRect(-160, -160, grain.width + 320, grain.height + 320); gctx.restore();
  }

  /* ---------- colour-preserving post-processing ----------
     sRGB scene target → highlight extraction → separable bloom → film texture. */
  const POST = (() => {
    const rtOpts = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, type: T.UnsignedByteType, depthBuffer: false, stencilBuffer: false };
    const sceneRT = new T.WebGLRenderTarget(2, 2, Object.assign({}, rtOpts, { depthBuffer: true }));
    if (renderer.capabilities.isWebGL2) sceneRT.samples = Math.min(2, renderer.capabilities.maxSamples);
    const brightRT = new T.WebGLRenderTarget(2, 2, rtOpts);
    const blurA = new T.WebGLRenderTarget(2, 2, rtOpts);
    const blurB = new T.WebGLRenderTarget(2, 2, rtOpts);
    sceneRT.texture.encoding = T.sRGBEncoding;            // keep the direct-to-canvas look

    const quadScene = new T.Scene();
    const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), null);
    quad.frustumCulled = false;
    quadScene.add(quad);

    const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const mk = (frag, uni) => new T.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: frag, depthTest: false, depthWrite: false, side: T.DoubleSide });

    const brightMat = mk(`
      uniform sampler2D tDiffuse; uniform float uThreshold; uniform float uKnee; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float k = smoothstep(uThreshold, uThreshold + uKnee, l);
        gl_FragColor = vec4(c * k, 1.0);
      }`, { tDiffuse: { value: null }, uThreshold: { value: 0.82 }, uKnee: { value: 0.22 } });

    const blurMat = mk(`
      uniform sampler2D tDiffuse; uniform vec2 uDir; uniform vec2 uTexel; varying vec2 vUv;
      void main(){
        vec2 o = uDir * uTexel;
        vec3 c = texture2D(tDiffuse, vUv).rgb * 0.2270270270;
        c += texture2D(tDiffuse, vUv + o * 1.3846153846).rgb * 0.3162162162;
        c += texture2D(tDiffuse, vUv - o * 1.3846153846).rgb * 0.3162162162;
        c += texture2D(tDiffuse, vUv + o * 3.2307692308).rgb * 0.0702702703;
        c += texture2D(tDiffuse, vUv - o * 3.2307692308).rgb * 0.0702702703;
        gl_FragColor = vec4(c, 1.0);
      }`, { tDiffuse: { value: null }, uDir: { value: new T.Vector2(1, 0) }, uTexel: { value: new T.Vector2(1, 1) } });

    const compMat = mk(`
      precision highp float;
      uniform sampler2D tScene; uniform sampler2D tBloom;
      uniform vec2 uRes; uniform float uTime;
      uniform float uBloom, uGrain, uVignette, uFlash, uScan, uExposure;
      varying vec2 vUv;
      float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
      void main(){
        vec2 uv = vUv, d = uv - 0.5; float r2 = dot(d, d);
        vec3 col = texture2D(tScene, uv).rgb;
        col += texture2D(tBloom, uv).rgb * uBloom;
        col *= uExposure;
        // The renderer already applies ACES and sRGB: avoid crushing its shadows a second time.
        col += uFlash;
        float scan = 0.5 + 0.5 * sin(uv.y * uRes.y * 0.9 + uTime * 1.6);
        col *= 1.0 - uScan * 0.05 * scan;
        col += (hash(uv * uRes + fract(uTime) * 91.7) - 0.5) * uGrain;
        col *= 1.0 - uVignette * smoothstep(0.10, 0.72, r2 * 1.55);
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }`, {
        tScene: { value: null }, tBloom: { value: null },
        uRes: { value: new T.Vector2(1, 1) }, uTime: { value: 0 },
        uBloom: { value: 0.6 }, uGrain: { value: 0.06 },
        uVignette: { value: 0.5 }, uFlash: { value: 0 },
        uScan: { value: 0.5 }, uExposure: { value: 1.0 },
      });

    const sz = new T.Vector2();
    let W = 2, H = 2;
    function resize() {
      renderer.getDrawingBufferSize(sz);
      W = Math.max(2, Math.floor(sz.x)); H = Math.max(2, Math.floor(sz.y));
      sceneRT.setSize(W, H);
      const bw = Math.max(2, W >> 1), bh = Math.max(2, H >> 1);
      brightRT.setSize(bw, bh); blurA.setSize(bw, bh); blurB.setSize(bw, bh);
      compMat.uniforms.uRes.value.set(W, H);
    }
    resize();

    function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); }

    let flash = 0;
    function render(scene, camera, dt) {
      renderer.getDrawingBufferSize(sz);
      if (Math.floor(sz.x) !== W || Math.floor(sz.y) !== H) resize();
      renderer.setRenderTarget(sceneRT); renderer.render(scene, camera);
      brightMat.uniforms.tDiffuse.value = sceneRT.texture; pass(brightMat, brightRT);
      const bw = Math.max(2, W >> 1), bh = Math.max(2, H >> 1);
      blurMat.uniforms.uTexel.value.set(1 / bw, 1 / bh);
      for (let i = 0; i < 2; i++) {
        blurMat.uniforms.tDiffuse.value = (i === 0 ? brightRT : blurB).texture; blurMat.uniforms.uDir.value.set(1, 0); pass(blurMat, blurA);
        blurMat.uniforms.tDiffuse.value = blurA.texture; blurMat.uniforms.uDir.value.set(0, 1); pass(blurMat, blurB);
      }
      flash *= Math.exp(-dt * 6.0);
      compMat.uniforms.tScene.value = sceneRT.texture;
      compMat.uniforms.tBloom.value = blurB.texture;
      compMat.uniforms.uTime.value = performance.now() / 1000;
      compMat.uniforms.uFlash.value = flash * 0.2;
      pass(compMat, null);
    }
    return {
      render, resize,
      hit() { flash = 1; },
      set(o) { for (const k in o) { const u = compMat.uniforms['u' + k.charAt(0).toUpperCase() + k.slice(1)]; if (u) u.value = o[k]; } },
    };
  })();

  /* ---------- input ---------- */
  const next = () => go(cur + 1), prev = () => go(cur - 1);
  addEventListener('keydown', (e) => {
    const k = e.key;
    if (['ArrowRight', ' ', 'PageDown', 'Enter', 'ArrowDown'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp', 'ArrowUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') go(0, true);
    else if (k === 'End') go(cues.length - 1, true);
    else if (/^[0-9]$/.test(k)) { const ch = k === '0' ? 10 : +k; const i = cues.findIndex((c) => c.ch === ch); if (i >= 0) go(i, true); }
    else if (k === 'f' || k === 'F') { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen(); }
    else if (k === 'n' || k === 'N') $('#notes').classList.toggle('on');
    else if (k === 'h' || k === 'H') $('#hud').classList.toggle('hidden');
    else if (k === 'b' || k === 'B' || k === '.') { const b = $('#black'); b.style.opacity = b.style.opacity === '1' ? '0' : '1'; }
  });
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); POST.resize(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); sizeGrain(); fitFooter(); });

  /* ---------- loop ---------- */
  const clock = new T.Clock();
  const tcEl = $('#tc');
  let ema = 16, slowFor = 0, lastT = 0; const STATS = { n: 0, slow: 0, max: 0, sum: 0 };
  function frame() {
    const now = clock.getElapsedTime();
    const dt = (now - lastT) * 1000; lastT = now;
    if (dt > 0 && dt < 3000) { STATS.n++; if (dt > 34) STATS.slow++; if (dt > STATS.max) STATS.max = dt; STATS.sum += dt; }
    if (dt > 0 && dt < 250) { ema = ema * 0.94 + dt * 0.06; slowFor = ema > 24 ? slowFor + dt : 0; }
    if (slowFor > 1500 && DPR > 1) { DPR = Math.max(1, DPR - 0.25); renderer.setPixelRatio(DPR); POST.resize(); slowFor = 0; }
    updateTweens(now);
    apply(now);
    S.camPos.copy(camera.position);
    updateWalkers(now);
    updateCamera(now);
    vo.cur += (vo.t - vo.cur) * (1 - Math.exp(-Math.min(0.1, dt / 1000) * 2.2));
    if (Math.abs(vo.cur) > 0.0005) camera.setViewOffset(innerWidth, innerHeight, vo.cur * innerWidth, 0, innerWidth, innerHeight); else camera.clearViewOffset();
    MOTE.uniforms.uTime.value = now;
    POST.render(scene, camera, dt > 0 ? Math.min(dt, 120) / 1000 : 0.016);
    projectAll();
    drawGrain();
    const f = Math.floor(now * 24);
    tcEl.textContent = [Math.floor(f / 86400), Math.floor(f / 1440) % 60, Math.floor(f / 24) % 60, f % 24].map((x) => String(x).padStart(2, '0')).join(':');
    requestAnimationFrame(frame);
  }
  // expose for testing / debugging
  window.BRIEF = { jump(i) { go(i); const now = clock.getElapsedTime(); move.t0 = now - move.dur - 0.01; arriveAt = now; for (const k in tw) tw[k].t0 = now - tw[k].dur - 1; }, stats: () => { const s = { ...STATS, avg: STATS.sum / STATS.n, calls: renderer.info.render.calls }; Object.assign(STATS, { n: 0, slow: 0, max: 0, sum: 0 }); return s; }, get fps() { return 1000 / ema; }, renderer, go, get cur() { return cur; }, P, camera, cues, vo };
  frame();
  // the title sequence starts once the boot card has faded, so the wordmark resolves in front of the audience
  setTimeout(() => { $('#boot').classList.add('gone'); $('#black').style.opacity = '0'; setTimeout(() => { if (cur < 0) go(0); }, motion.matches ? 0 : 650); setTimeout(() => ($('#boot').style.display = 'none'), 1400); }, 400);
})();
