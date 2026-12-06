/* =====================================================================
   ENGINE — director (camera + scene-state tweens), HUD, pins, audio,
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
  renderer.localClippingEnabled = true;          // rising build plane (P.clip)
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

  const camera = new T.PerspectiveCamera(42, innerWidth / innerHeight, 0.05, 600);
  camera.position.set(0, 62, 2);
  const curLook = new T.Vector3(0, 0, -10);
  camera.lookAt(curLook);

  /* ---------- states (cascade) ---------- */
  const DEF = { clip: 0, plan: 0, planOp: 0, grid: 0, extrude: 0, wire: 0, solid: 0, lights: 0, roof: 0, open: 3, queue: 12, spread: 0, tidy: 0, focusOn: 0, lb: 0, kn: 5 };
  const STATES = []; const CAMS = [];
  let prevSt = { ...DEF, focus: [0, 0, 0] }, prevCam = cues[0].cam;
  cues.forEach((c) => { prevSt = { ...prevSt, ...(c.st || {}) }; STATES.push(prevSt); prevCam = c.cam || prevCam; CAMS.push(prevCam); });

  const P = { ...DEF };
  // panel-aware framing: shift the rendered frame so the look-at subject sits in the free part of the screen
  const vo = { cur: 0, t: 0 }, VO = 0.16;
  const panelShift = (pos) => (/^p-(left|wide-l|top-l)$/.test(pos || '') ? -VO : /^p-(right|wide-r)$/.test(pos || '') ? VO : 0);   // fraction of width; - moves the subject right
  const tw = {};
  const focusCur = new T.Vector3(), focusFrom = new T.Vector3(), focusTo = new T.Vector3();
  let focusT0 = 0;

  /* ---------- pre-compile shaders (avoid hitches) ---------- */
  // build plane: solids show below it, the blueprint wireframe above it (heights set in apply())
  const planeS = new T.Plane(new T.Vector3(0, -1, 0), 99), planeW = new T.Plane(new T.Vector3(0, 1, 0), 99);
  S.allMats.forEach((m) => { m.clippingPlanes = [planeS]; m.clipShadows = true; });
  S.wireMat.clippingPlanes = [planeW];
  S.solidGroups.forEach((g) => (g.visible = true));
  S.ROOF.visible = true;
  renderer.compile(scene, camera);
  bootBar.style.width = '100%';

  /* ---------- apply state to scene ---------- */
  let lastPlan = -1, lastShadow = '', lastSolid = -1, lastTidy = -1, lastOpen = -1, lastQueue = -1;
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
    // 2D plan
    // each segment grows from its start to its end; a sliding window of segments draws at once, spreading from the corner
    if (P.plan !== lastPlan) {
      lastPlan = P.plan;
      const ps = S.planSeg, arr = S.PLAN.geometry.attributes.position.array, o = ps.o, w = ps.w;
      for (let i = 0; i < ps.n; i++) {
        const t = clamp((P.plan - (i / ps.n) * (1 - w)) / w), b = i * 6;
        arr[b + 3] = o[b] + (o[b + 3] - o[b]) * t; arr[b + 4] = o[b + 1]; arr[b + 5] = o[b + 2] + (o[b + 5] - o[b + 2]) * t;
      }
      S.PLAN.geometry.attributes.position.needsUpdate = true;
    }
    S.PLAN.geometry.setDrawRange(0, P.plan > 0 ? S.planSeg.n * 2 : 0);
    S.planMat.opacity = P.planOp; S.PLAN.visible = P.planOp > 0.002 && P.plan > 0;
    // build plane height (m): level -1 floor is y = -5, level 1 roof ~ 10.6
    const built = P.clip >= 0.9995, bh = built ? 99 : -5.4 + 16.4 * P.clip;
    planeS.constant = bh; planeW.constant = built ? 99 : -bh;
    S.ceilB.visible = S.downlightsB.mesh.visible = S.downlightsB.halo.visible = S.downlightsB.trim.visible = bh > 0.2;      // open-topped lower level while cut away
    const sv = !built && P.clip > 0.002;
    S.scan.g.visible = sv; S.scan.g.position.y = bh;
    const sa = sv ? Math.min(1, P.clip / 0.04) * (1 - smooth(0.9, 0.9995, P.clip)) : 0;
    S.scan.mats[0].opacity = 0.95 * sa; S.scan.mats[1].opacity = 0.35 * sa; S.scan.disc.opacity = 0.05 * sa;
    const lf = (y0) => (built ? 1 : smooth(y0, y0 + 5.6, bh)), LV = [lf(-5), lf(0), lf(5)];   // lights come up level by level with the build
    S.gridMat.opacity = P.grid * 0.32;
    // extrusion (level -1 rises first, then level 0, then level 1 stacks)
    const eB = Math.max(0.001, ease(clamp(P.extrude * 3))), e0 = Math.max(0.001, ease(clamp(P.extrude * 3 - 1))), e1 = Math.max(0.001, ease(clamp(P.extrude * 3 - 2)));
    S.WFB.scale.y = eB; S.WF0.scale.y = e0; S.WF1.scale.y = e1;
    S.WF0.visible = P.extrude > 0.33; S.WF1.visible = P.extrude > 0.66;
    S.FB.scale.y = eB; S.F0.scale.y = e0; S.F1.scale.y = e1;
    S.OL['-1'].scale.y = eB; S.OL['0'].scale.y = e0; S.OL['1'].scale.y = e1;
    S.ringMat.opacity = 0.65 * P.solid * smooth(14, 30, camera.position.y);
    S.wireMat.opacity = P.wire * 0.8; S.WIRE.visible = P.wire > 0.002;
    setSolid(P.solid);
    S.ROOF.visible = P.roof > 0.5;
    // lights
    const L = P.lights, Ls = S.lights;
    Ls.hemi.intensity = Ls.hemi.userData.base * (0.3 + 0.7 * L);
    Ls.key.intensity = Ls.key.userData.base * (0.1 + 0.9 * L);
    // spots 0-2 level 0, 3-5 level 1, 6-7 level -1; each follows its own level's build progress
    Ls.spots.forEach((p, i) => (p.intensity = p.userData.base * L * (i < 3 ? LV[1] : i < 6 ? LV[2] : LV[0])));
    Ls.pOut.intensity = Ls.pOut.userData.base * (0.25 + 0.75 * L) * (0.3 + 0.7 * LV[1]);
    renderer.toneMappingExposure = 0.92 + 0.08 * L;
    S.rimU.value = 0.1 * L;
    // subtle interior haze: shorter fog and a level-tinted colour when the camera is inside the store (falls off toward the far corners)
    const ins = 1 - smooth(8, 20, camera.position.y), warm = smooth(4.2, 6.5, camera.position.y) * (1 - smooth(11, 14, camera.position.y));
    scene.fog.near = 95 + (16 - 95) * ins; scene.fog.far = 230 + (95 - 230) * ins;
    scene.fog.color.setRGB(0.024 + 0.02 * ins + 0.015 * warm * ins, 0.024 + 0.02 * ins + 0.005 * warm * ins, 0.024 + 0.022 * ins - 0.01 * warm * ins);
    S.glow.forEach((g) => (g.m.opacity = g.k * L * LV[g.lvl] * P.solid));
    S.emis.forEach((e) => (e.m.emissiveIntensity = e.k * L * LV[e.lvl]));
    [S.downlightsB, S.downlights, S.leds].forEach((d, k) => {
      const Ld = L * LV[k], Lq = Math.round(Ld * 200) / 200;
      if (Lq === d.lastL) return;
      d.lastL = Lq;
      for (let i = 0; i < d.n; i++) { const on = Ld > d.th[i]; d.mesh.setColorAt(i, on ? cOn : cOff); d.halo.setColorAt(i, on ? cOn : cBlack); }
      d.mesh.instanceColor.needsUpdate = true; d.halo.instanceColor.needsUpdate = true;
    });
    // shadow window: only the level in view casts, so one level never throws shadows onto another
    const shMode = P.kn >= 50 ? 'B' : P.kn > 20 ? '0' : 'all';
    if (shMode !== lastShadow) {
      lastShadow = shMode;
      const on = { B: shMode === 'B', 0: shMode !== 'B', 1: shMode === 'all' };
      for (const k in S.casters) S.casters[k].forEach((o) => (o.castShadow = on[k]));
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
  }

  /* ---------- walkers ---------- */
  function updateWalkers(now) {
    for (const w of S.walkers) {
      const s = (now * w.speed + w.off) % w.L;
      let seg = w.segs[0];
      for (const g of w.segs) if (s >= g.s && s < g.s + g.l) { seg = g; break; }
      const k = (s - seg.s) / seg.l;
      w.f.position.lerpVectors(seg.a, seg.b, k);
      const target = Math.atan2(seg.b.x - seg.a.x, seg.b.z - seg.a.z);
      let d = target - w.f.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      w.f.rotation.y += d * 0.12;
      S.pose(w.f, s * 4.6, Math.min(1, 0.25 + w.speed), now);
    }
    // standing people: subtle idle (weight shift, small turns)
    for (const f of S.idlePeople) {
      if (f.visible && f.parent && f.parent.visible) S.pose(f, 0, 0, now);
    }
    S.updateBlobs();
  }

  /* ---------- camera director ---------- */
  let move = null, arriveAt = 0, curCam = CAMS[0];
  function startMove(c, durOverride) {
    const from = { pos: camera.position.clone(), look: curLook.clone(), fov: camera.fov };
    const to = { pos: V(c.p), look: V(c.l), fov: c.fov || 42 };
    const dist = from.pos.distanceTo(to.pos);
    const dur = durOverride !== undefined ? durOverride : c.d !== undefined ? c.d : clamp(2.2 + dist * 0.045, 2.4, 6);
    let curve = null;
    if (c.via && durOverride === undefined) curve = new T.CatmullRomCurve3([from.pos, ...c.via.map(V), to.pos], false, 'centripetal', 0.5);
    const now = clock.getElapsedTime();
    move = { from, to, t0: now, dur: Math.max(dur, 0.05), curve };
    arriveAt = now + move.dur;
    curCam = c;
  }
  const tmpA = new T.Vector3(), tmpB = new T.Vector3(), base = new T.Vector3(), baseLook = new T.Vector3();
  function updateCamera(now) {
    if (!move) return;
    const k = clamp((now - move.t0) / move.dur);
    const e = move.curve ? easeS(k) : ease(k);
    if (move.curve) {
      move.curve.getPoint(e, base);
      move.curve.getPoint(Math.min(e + 0.06, 1), tmpA);
      tmpA.sub(base).normalize().multiplyScalar(6).add(base);
      const lk = smooth(0.55, 1, k);
      baseLook.copy(move.from.look).lerp(tmpA, smooth(0, 0.25, k)).lerp(move.to.look, lk);
    } else {
      base.lerpVectors(move.from.pos, move.to.pos, e);
      baseLook.lerpVectors(move.from.look, move.to.look, e);
    }
    camera.fov = move.from.fov + (move.to.fov - move.from.fov) * e;
    // hold behaviour: push-in / orbit / micro-sway (continuous from arrival)
    const s = Math.max(0, now - arriveAt);
    const c = curCam;
    if (c.orbit) {
      const a = s * c.orbit;
      tmpB.copy(base).sub(baseLook);
      tmpB.applyAxisAngle(new T.Vector3(0, 1, 0), a);
      base.copy(baseLook).add(tmpB);
    }
    if (c.push) {
      tmpB.copy(baseLook).sub(base).normalize();
      base.addScaledVector(tmpB, c.push * (1 - Math.exp(-s / 14)));
    }
    const sw = smooth(0, 3, s) * (base.y > 20 ? 0 : 1);
    base.x += Math.sin(now * 0.23) * 0.05 * sw; base.y += Math.sin(now * 0.31 + 1) * 0.03 * sw;
    camera.position.copy(base);
    curLook.copy(baseLook);
    camera.lookAt(curLook);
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
      P[k] = t.from + (t.to - t.from) * (k === 'plan' ? x : easeS(x));
      if (x >= 1) { P[k] = t.to; delete tw[k]; }
    }
  }

  /* ---------- HUD ---------- */
  const stage = $('#stage'), pinsEl = $('#pins'), labelsEl = $('#labels'), card = $('#card');
  const noteEl = $('#note'), srcEl = $('#src'), notesBody = $('#notes-body');
  const prog = $('#progress');
  chapters.forEach((name, ci) => {
    const seg = document.createElement('div'); seg.className = 'seg'; seg.innerHTML = `<b></b><span>${ci === 0 ? '' : String(ci).padStart(2, '0') + ' '}${name}</span>`;
    seg.onclick = (ev) => { ev.stopPropagation(); go(cues.findIndex((c) => c.ch === ci), true); };
    prog.appendChild(seg);
  });
  let pins = [], labels = [], timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); };
  const SCR = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/·—';

  function scramble(el) {
    const final = el.textContent; const start = performance.now(); const dur = 700;
    function f(t) {
      const k = clamp((t - start) / dur), n = Math.floor(final.length * k);
      el.textContent = final.slice(0, n) + final.slice(n).replace(/[^\s]/g, () => SCR[(Math.random() * SCR.length) | 0]);
      if (k < 1) requestAnimationFrame(f); else el.textContent = final;
    }
    requestAnimationFrame(f);
  }
  function countUp(el) {
    const to = +el.dataset.count, fmt = el.dataset.fmt, start = performance.now(), dur = 1500;
    function f(t) {
      const k = clamp((t - start) / dur), v = Math.round(to * (1 - Math.pow(1 - k, 3)));
      el.textContent = fmt === 'in' ? v.toLocaleString('en-IN') : String(v);
      if (k < 1) requestAnimationFrame(f);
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
    el.querySelectorAll('.r').forEach((r, i) => (r.style.transitionDelay = `${0.08 + i * 0.09}s`));
    el.querySelectorAll('.zara span').forEach((r, i) => (r.style.transitionDelay = `${0.2 + i * 0.22}s`));
    el.querySelectorAll('.kick').forEach((k) => later(() => scramble(k), 120));
    el.querySelectorAll('[data-count]').forEach((c) => later(() => countUp(c), 500));
    el.querySelectorAll('[data-w]').forEach((b, i) => later(() => (b.style.width = b.dataset.w + '%'), 650 + i * 160));
    el.querySelectorAll('.dots').forEach((d, j) => d.querySelectorAll('i').forEach((x, i) => later(() => x.classList.add('on'), 700 + j * 500 + i * 55)));
    AU.blip();
  }
  function buildPins(list) {
    pinsEl.innerHTML = ''; pins = [];
    (list || []).forEach((p) => {
      const el = document.createElement('div'); el.className = 'pin' + (p.warm ? ' warm' : '');
      const dx = p.dx || 0, dy = p.dy || 0, hasLbl = p.k || p.v;
      el.innerHTML = `<div class="dot"></div>` + (hasLbl ? `<svg width="1" height="1"><line x1="0" y1="0" x2="${dx}" y2="${dy}"/></svg><div class="pl" style="left:${dx}px;top:${dy}px;transform:translate(${dx < 0 ? '-100%' : '0'},-50%)">${p.k ? `<div class="k">${p.k}</div>` : ''}<div class="v">${p.v}</div></div>` : '');
      pinsEl.appendChild(el);
      pins.push({ el, def: p });
    });
  }
  function buildLabels(list) {
    labelsEl.innerHTML = ''; labels = [];
    (list || []).forEach((l, i) => {
      const el = document.createElement('div'); el.className = 'blabel'; el.textContent = l.t; labelsEl.appendChild(el);
      labels.push({ el, p: V(l.p) });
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
    const place = (el, w) => {
      pv.copy(w).project(camera);
      if (pv.z > 1 || pv.z < -1 || Math.abs(pv.x) > 1.3 || Math.abs(pv.y) > 1.3) { el.style.visibility = 'hidden'; return; }
      el.style.visibility = 'visible';
      el.style.transform = `translate(${((pv.x * 0.5 + 0.5) * W).toFixed(1)}px,${((-pv.y * 0.5 + 0.5) * H).toFixed(1)}px)`;
    };
    pins.forEach((p) => place(p.el, pinWorld(p.def, tmpA)));
    layoutLabels(W, H);
  }
  /* labels: anchor right of the point (flip left near the edge), clamp to viewport, then push clear of
     panel / pins / other labels. Offsets are lerped so nothing jitters. */
  function layoutLabels(W, H) {
    const M = 12, hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const obs = [];
    const add = (el) => { const r = el.getBoundingClientRect(); if (r.width) obs.push({ x: r.left, y: r.top, w: r.width, h: r.height, panel: false }); };
    const box = stage.querySelector('.panel.in .box');
    if (box) { const r = box.getBoundingClientRect(); obs.push({ x: r.left, y: r.top, w: r.width, h: r.height, panel: true }); }
    pinsEl.querySelectorAll('.pin.on .dot, .pin.on .pl').forEach(add);
    const L = [];
    labels.forEach((l) => {
      pv.copy(tmpB.copy(l.p).applyMatrix4(S.WF0.matrixWorld)).project(camera);
      if (pv.z > 1 || pv.z < -1 || Math.abs(pv.x) > 1.3 || Math.abs(pv.y) > 1.3) { l.el.style.visibility = 'hidden'; return; }
      const w = l.el.offsetWidth, h = l.el.offsetHeight, sx = (pv.x * 0.5 + 0.5) * W, sy = (-pv.y * 0.5 + 0.5) * H;
      let x = sx + 8; if (x + w > W - M) x = sx - 8 - w;
      x = Math.max(M, Math.min(W - M - w, x));
      L.push({ l, w, h, x, y: Math.max(M, Math.min(H - M - h, sy - h / 2)) });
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
            .filter(([x, y]) => x >= M && y >= M && x + r.w <= W - M && y + r.h <= H - M)
            .sort((a, b) => Math.abs(a[0] - r.x) + Math.abs(a[1] - r.y) - Math.abs(b[0] - r.x) - Math.abs(b[1] - r.y));
          if (!cand.length) break;
          r.x = cand[0][0]; r.y = cand[0][1];
        } else {
          const down = c.y + c.h - r.y + 6, up = r.y + r.h - c.y + 6;   // overlap + 6px
          r.y += (r.y + r.h + down <= H - M) ? down : -up;
          if (r.y < M || r.y + r.h > H - M) break;
        }
      }
      if (!ok) { o.l.el.style.visibility = 'hidden'; return; }
      placed.push({ x: r.x, y: r.y, w: r.w, h: r.h });
      const tx = r.x - o.x, ty = r.y - o.y, l = o.l;
      if (l.ox === undefined) { l.ox = tx; l.oy = ty; } else { l.ox += (tx - l.ox) * 0.2; l.oy += (ty - l.oy) * 0.2; }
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
    timers.forEach(clearTimeout); timers = [];
    // camera
    const camDef = CAMS[i];
    if (!adjacent && cur !== 0) startMove(camDef, Math.min(2.4, camDef.d || 2.4));
    else startMove(camDef);
    setTargets(i, !adjacent || !dirFwd);
    const moveMs = move.dur * 1000;
    // panels
    stage.querySelectorAll('.panel').forEach((p) => { p.classList.add('out'); p.classList.remove('in'); p.style.transition = 'opacity .2s'; p.style.opacity = 0; setTimeout(() => p.remove(), 260); });   // leaving panels (e.g. the title's big ZARA) vanish fast, so no ghost lingers over the 3D view
    card.classList.remove('on');
    const useCard = c.card && dirFwd && adjacent;
    if (useCard) {
      card.querySelector('.card-file').textContent = c.card.file;
      card.querySelector('.card-kicker').textContent = c.card.kicker;
      card.querySelector('.card-title').textContent = c.card.title;
      card.querySelector('.card-sub').textContent = c.card.sub;
      later(() => { card.classList.add('on'); AU.hit(); scramble(card.querySelector('.card-file')); }, 60);
      later(() => card.classList.remove('on'), 3300);
    }
    const pd = c.panel && c.panel.delay !== undefined ? c.panel.delay : useCard ? 3700 : Math.min(moveMs * 0.55 + 250, 2600);
    vo.t = useCard ? 0 : c.panel ? panelShift(c.panel.pos) : 0;
    if (c.panel) {
      if (useCard) later(() => (vo.t = panelShift(c.panel.pos)), pd);
      later(() => {
        const el = document.createElement('div'); el.className = 'panel ' + c.panel.pos; el.innerHTML = c.panel.html; stage.appendChild(el); fitPanel(el);
        el.getBoundingClientRect(); setTimeout(() => revealPanel(el), 40);
      }, (dirFwd && adjacent) ? pd : 300);
    }
    buildPins(c.pins);
    const pinDelay = Math.max(moveMs * 0.9, (dirFwd && adjacent) ? pd + 500 : 600);
    pins.forEach((p, k) => later(() => p.el.classList.add('on'), pinDelay + k * 300));
    buildLabels(c.labels);
    // footer
    noteEl.style.opacity = 0; srcEl.style.opacity = 0;
    later(() => { noteEl.textContent = c.note || ''; srcEl.textContent = c.src || ''; noteEl.style.opacity = 1; srcEl.style.opacity = 1; }, 600);
    notesBody.innerHTML = (c.notes || '<p>—</p>') + (c.note ? `<p><b>On-screen note:</b> ${c.note}</p>` : '');
    $('#cueno').textContent = `${String(i + 1).padStart(2, '0')} / ${String(cues.length).padStart(2, '0')}`;
    [...prog.children].forEach((s, ci) => { s.className = 'seg' + (ci < c.ch ? ' done' : ci === c.ch ? ' cur' : ''); const chCues = cues.filter((x) => x.ch === ci), pos = chCues.indexOf(c); s.querySelector('b').style.width = ci === c.ch ? ((pos + 1) / chCues.length) * 100 + '%' : ''; });
    if (move.dur > 1) AU.whoosh(move.dur);
    $('#keys').style.opacity = i === 0 ? 1 : 0;
  }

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

  /* ---------- audio (generative, off by default; M toggles) ---------- */
  const AU = {
    ctx: null, on: false, master: null, sched: 0, step: 0,
    init() {
      const ctx = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
      this.master = ctx.createGain(); this.master.gain.value = 0; this.master.connect(ctx.destination);
      const comp = ctx.createDynamicsCompressor(); comp.connect(this.master); this.bus = comp;
      // drone
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; lp.Q.value = 0.6;
      const dg = ctx.createGain(); dg.gain.value = 0.09; lp.connect(dg); dg.connect(comp);
      [55, 55.35, 82.4, 27.5].forEach((f, i) => { const o = ctx.createOscillator(); o.type = i === 3 ? 'sine' : 'sawtooth'; o.frequency.value = f; const g = ctx.createGain(); g.gain.value = i === 3 ? 0.9 : 0.35; o.connect(g); g.connect(lp); o.start(); });
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05; const lg = ctx.createGain(); lg.gain.value = 120; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.sched = ctx.currentTime + 0.1;
      setInterval(() => this.tick(), 50);
    },
    tick() {
      if (!this.on) return;
      const ctx = this.ctx, spb = 60 / 96 / 2; // 8th notes @ 96 bpm
      const bass = [55, 0, 55, 0, 65.4, 0, 55, 0, 55, 0, 55, 0, 49, 0, 58.3, 0];
      while (this.sched < ctx.currentTime + 0.2) {
        const t = this.sched, s = this.step % 16;
        if (bass[s]) this.pluck(bass[s], t, 0.16);
        if (s % 2 === 1) this.hat(t, 0.018);
        if (s === 0 && (this.step / 16) % 2 === 0) this.kick(t);
        this.sched += spb; this.step++;
      }
    },
    pluck(f, t, v) {
      const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = 'triangle'; o.frequency.value = f * 2; lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(160, t + 0.25);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(lp); lp.connect(g); g.connect(this.bus); o.start(t); o.stop(t + 0.32);
    },
    hat(t, v) {
      const ctx = this.ctx, s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = this.noise; hp.type = 'highpass'; hp.frequency.value = 7000; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.05);
      s.connect(hp); hp.connect(g); g.connect(this.bus); s.start(t, Math.random()); s.stop(t + 0.06);
    },
    kick(t) {
      const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.35);
      g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + 0.5);
    },
    whoosh(d) {
      if (!this.on) return;
      const ctx = this.ctx, t = ctx.currentTime, s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      const D = Math.min(d, 3.2);
      s.buffer = this.noise; s.loop = true; bp.type = 'bandpass'; bp.Q.value = 1.2;
      bp.frequency.setValueAtTime(250, t); bp.frequency.exponentialRampToValueAtTime(2200, t + D * 0.5); bp.frequency.exponentialRampToValueAtTime(300, t + D);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.11, t + D * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + D);
      s.connect(bp); bp.connect(g); g.connect(this.bus); s.start(t); s.stop(t + D + 0.05);
    },
    hit() {
      if (!this.on) return;
      const ctx = this.ctx, t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(30, t + 1.6);
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
      o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + 2.3);
      const s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g2 = ctx.createGain();
      s.buffer = this.noise; lp.type = 'lowpass'; lp.frequency.value = 600; g2.gain.setValueAtTime(0.25, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
      s.connect(lp); lp.connect(g2); g2.connect(this.bus); s.start(t); s.stop(t + 1.5);
    },
    blip() {
      if (!this.on) return;
      const ctx = this.ctx, t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 1650; o.type = 'sine'; g.gain.setValueAtTime(0.025, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + 0.1);
    },
    toggle() {
      if (!this.ctx) this.init();
      this.ctx.resume();
      this.on = !this.on;
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(this.on ? 0.55 : 0, t, 0.6);
      if (this.on) this.sched = t + 0.1;
      toast(this.on ? 'SOUND ON' : 'SOUND OFF');
    },
  };
  let toastT;
  function toast(msg) {
    const k = $('#keys'); k.textContent = msg; k.style.opacity = 1; clearTimeout(toastT);
    toastT = setTimeout(() => { k.style.opacity = cur === 0 ? 1 : 0; k.innerHTML = '→ / SPACE next &nbsp;·&nbsp; ← back &nbsp;·&nbsp; F fullscreen &nbsp;·&nbsp; M sound &nbsp;·&nbsp; N notes &nbsp;·&nbsp; H hide HUD'; }, 1600);
  }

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
    else if (k === 'm' || k === 'M') AU.toggle();
    else if (k === 'n' || k === 'N') $('#notes').classList.toggle('on');
    else if (k === 'h' || k === 'H') $('#hud').classList.toggle('hidden');
    else if (k === 'b' || k === 'B' || k === '.') { const b = $('#black'); b.style.opacity = b.style.opacity === '1' ? '0' : '1'; }
  });
  canvas.addEventListener('click', next);
  canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); prev(); });
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); sizeGrain(); stage.querySelectorAll('.panel.in').forEach(fitPanel); });

  /* ---------- loop ---------- */
  const clock = new T.Clock();
  const tcEl = $('#tc');
  let ema = 16, slowFor = 0, lastT = 0; const STATS = { n: 0, slow: 0, max: 0, sum: 0 };
  function frame() {
    const now = clock.getElapsedTime();
    const dt = (now - lastT) * 1000; lastT = now;
    if (dt > 0 && dt < 3000) { STATS.n++; if (dt > 34) STATS.slow++; if (dt > STATS.max) STATS.max = dt; STATS.sum += dt; }
    if (dt > 0 && dt < 250) { ema = ema * 0.94 + dt * 0.06; slowFor = ema > 24 ? slowFor + dt : 0; }
    if (slowFor > 1500 && DPR > 1) { DPR = Math.max(1, DPR - 0.25); renderer.setPixelRatio(DPR); slowFor = 0; }
    updateTweens(now);
    apply(now);
    S.camPos.copy(camera.position);
    updateWalkers(now);
    updateCamera(now);
    vo.cur += (vo.t - vo.cur) * (1 - Math.exp(-Math.min(0.1, dt / 1000) * 2.2));
    if (Math.abs(vo.cur) > 0.0005) camera.setViewOffset(innerWidth, innerHeight, vo.cur * innerWidth, 0, innerWidth, innerHeight); else camera.clearViewOffset();
    renderer.render(scene, camera);
    projectAll();
    drawGrain();
    const f = Math.floor(now * 24);
    tcEl.textContent = [Math.floor(f / 86400), Math.floor(f / 1440) % 60, Math.floor(f / 24) % 60, f % 24].map((x) => String(x).padStart(2, '0')).join(':');
    requestAnimationFrame(frame);
  }
  // expose for testing / debugging
  window.BRIEF = { jump(i) { go(i); const now = clock.getElapsedTime(); move.t0 = now - move.dur - 0.01; arriveAt = now; for (const k in tw) tw[k].t0 = now - tw[k].dur - 1; }, stats: () => { const s = { ...STATS, avg: STATS.sum / STATS.n, calls: renderer.info.render.calls }; Object.assign(STATS, { n: 0, slow: 0, max: 0, sum: 0 }); return s; }, get fps() { return 1000 / ema; }, renderer, go, get cur() { return cur; }, P, camera, cues, vo };
  go(0);
  frame();
  setTimeout(() => { $('#boot').classList.add('gone'); $('#black').style.opacity = '0'; setTimeout(() => ($('#boot').style.display = 'none'), 1400); }, 400);
})();
