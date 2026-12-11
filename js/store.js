/* =====================================================================
   STORE — a conceptual (not architectural) model of ZARA, Phoenix
   Marketcity, Kurla. Materials follow the group's own visit photos:
   white stone-tile floors, pale grey panelled walls with round
   downlights (floor 0), honey-oak walls/ceilings with linear LED
   panels (floor 1), brushed stainless steel, dimensional lettering.
   Zone placement is illustrative.
   ===================================================================== */
(function () {
  const T = THREE;
  const S = (window.STORE = {});
  const allMats = [];
  let FPL = null;                                   // footprint list of the level being built (see S.FP)
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // separate stream for detail added in the Dec 2026 fidelity pass, so it never reshuffles racks, colours or people
  let dseed = 911;
  const drnd = () => ((dseed = (dseed * 16807) % 2147483647) / 2147483647);
  /* ---------------- PLAN: traced footprint + site parameters ----------------
     Everything geometric that comes from docs/reference/evac-plan-zoom-1000x1075.png
     lives here, in plan-image pixels. Model metres: x = (px - ox) * K, z = (py - oz) * K.
     K is an INFERRED scale (see docs/EVIDENCE-LEDGER.md): change it, and the whole shell,
     the stair and the 50 m surroundings re-scale together. Nothing here is measured.
     Origin (0,0,0) = provisional store reference point (PRP): level-0 floor at the plan's
     frontage mid-point. +x right looking into the store from the mall, -z into the store. */
  const PLAN = {
    K: 0.04, ox: 490, oz: 690,                 // INFERRED m per pixel, origin offset (px)
    H: { floor: 5.0, clear: 4.6 },             // UNKNOWN heights carried over from the briefing
    // closed outline (px): east/north run clockwise from the NW corner of the main block,
    // then the frontage polyline (east -> west), then the west wing back to the start
    east: [[395, 45], [560, 45], [560, 35], [820, 35], [820, 100], [895, 100], [895, 160], [935, 160], [935, 870], [905, 1000], [800, 1000]],
    front: [[800, 1000], [780, 900], [700, 800], [580, 722], [450, 690], [300, 660], [170, 640], [50, 630]],
    west: [[45, 630], [45, 360], [385, 360], [385, 45]],
    doorSeg: 3,                                // frontage segment that carries the level-0 entrance (INFERRED)
    here: [578, 722],                          // "YOU ARE HERE" on the posted plan (level 1)
    // circular stair, INFERRED: centre/radius from the plan; model radius = rPx*K*fit so that it
    // stays inside the traced outline (the plan circle would poke through the frontage)
    stair: { c: [850, 930], rPx: 80, fit: 0.72, col: 0.35, treads: 26, turn: 330, a0: 195 },
    cells: { x: [[390, 420], [460, 490]], y0: 220, y1: 450, pitch: 37 },   // fitting rooms, level 1, INFERRED
    block: [170, 110, 385, 330],               // mall staircase block, OUTSIDE the store, INFERRED
    ringR: 50,                                 // radius of the surroundings (m, horizontal, from the PRP)
    corridorW: { '-1': 7, '0': 7, '1': 3 },    // INFERRED corridor widths; level 1 = gallery out to the dashed void edge (75 px)
    corridorY: { '-1': 0, '0': -0.25, '1': 0 },// corridor top relative to each level's finished floor
    // anonymous neighbouring units: angles (deg) around the fitted mall-court circle. ILLUSTRATIVE
    units: [-102, -115.7, -129, -142.6, -28, -14.6, -1],
  };
  const px = (p) => [(p[0] - PLAN.ox) * PLAN.K, (p[1] - PLAN.oz) * PLAN.K];
  const OUTLINE = [...PLAN.east, ...PLAN.front.slice(1), ...PLAN.west].map(px);
  const FR = PLAN.front.map(px);               // frontage, east -> west, model metres
  const FW = FR.slice().reverse();             // west -> east
  const SC = px(PLAN.stair.c);
  const STAIR_R = PLAN.stair.rPx * PLAN.K * PLAN.stair.fit, HOLE_R = STAIR_R + 0.1;
  const HERE = px(PLAN.here);
  S.plan = PLAN;
  // frontage z for a given x (linear between traced points; extrapolated beyond the ends)
  S.frontZ = function (x) {
    for (let i = 0; i < FW.length - 1; i++) {
      const a = FW[i], b = FW[i + 1];
      if (x <= b[0] || i === FW.length - 2) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    }
  };
  S.stairC = SC; S.stairR = STAIR_R; S.here = HERE;
  // plan extents (model metres at the INFERRED scale K) for the blueprint dimension strings
  {
    const xs = OUTLINE.map((p) => p[0]), zs = OUTLINE.map((p) => p[1]);
    S.dims = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs), stairD: 2 * STAIR_R };
    S.dims.w = S.dims.maxX - S.dims.minX; S.dims.d = S.dims.maxZ - S.dims.minZ;
  }
  // construction sequence: rear-left outline corner = origin of every corner-out sweep
  const CORNER = OUTLINE.reduce((best, p) => (Math.hypot(p[0] - S.dims.minX, p[1] - S.dims.minZ) < Math.hypot(best[0] - S.dims.minX, best[1] - S.dims.minZ) ? p : best), OUTLINE[0]);
  const MAXD = Math.max(...OUTLINE.map((p) => Math.hypot(p[0] - CORNER[0], p[1] - CORNER[1])));
  const dnC = (x, z) => Math.min(1, Math.hypot(x - CORNER[0], z - CORNER[1]) / MAXD);
  S.corner = CORNER;
  /* Construction patch, shared by every material that draws staged geometry (and the shadow depth material).
     aB = (channel, delay, window, mode), aP = pivot in the mesh's own space (post-instance). The engine writes the
     channel progress values into S.bld.u. A mesh without aB reads (0,0,0,1): channel 0, window 0 = always built. */
  S.bld = { u: { value: new Float32Array(9) }, corner: { value: new T.Vector2(CORNER[0], CORNER[1]) }, maxD: { value: MAXD } };
  S.bld.u.value[0] = 1;
  const BLD_V = `
    vec4 mvPosition = vec4( transformed, 1.0 );
    #ifdef USE_INSTANCING
      mvPosition = instanceMatrix * mvPosition;
    #endif
    float bP = uBld[int(aB.x + 0.5)];
    vB = vec4(bP, aB.yzw); vL = mvPosition.xyz; vQ = aP;
    if (aB.w < 1.5) {
      float bk = aB.z > 0.0 ? clamp((bP - aB.y) / aB.z, 0.0, 1.0) : 1.0;
      bk = 1.0 - pow(1.0 - bk, 3.0);                                   // ease-out cubic per element
      vec3 bs = aB.w < 0.5 ? vec3(1.0, bk, 1.0) : vec3(bk);
      if (bk <= 0.0) bs = vec3(0.0);                                   // unbuilt: collapse to a point (no flat sliver to z-fight)
      mvPosition.xyz = aP + (mvPosition.xyz - aP) * bs;
    }
    mvPosition = modelViewMatrix * mvPosition;
    gl_Position = projectionMatrix * mvPosition;`;
  const BLD_F = `
    if (vB.w > 1.5) {                                                   // clad: 1.2 m tiles appear in a sweep and rise to height vQ.x
      vec2 bt = (floor(vL.xz / 1.2) + 0.5) * 1.2, bo = vQ.z > 0.5 ? vec2(0.0) : uCorner;
      float bd = vB.y + vB.z * 0.45 * clamp(length(bt - bo) / (vQ.z > 0.5 ? 50.0 : uMaxD), 0.0, 1.0);
      float bk = clamp((vB.x - bd) / (vB.z * 0.55), 0.0, 1.0);
      bk = 1.0 - pow(1.0 - bk, 3.0);
      if (bk <= 0.0 || vL.y - vQ.y > bk * vQ.x + 0.003) discard;
    }`;
  function bldPatch(sh) {
    sh.uniforms.uBld = S.bld.u; sh.uniforms.uCorner = S.bld.corner; sh.uniforms.uMaxD = S.bld.maxD;
    sh.vertexShader = 'attribute vec4 aB;\nattribute vec3 aP;\nuniform float uBld[9];\nvarying vec4 vB;\nvarying vec3 vL;\nvarying vec3 vQ;\n' + sh.vertexShader.replace('#include <project_vertex>', BLD_V);
    sh.fragmentShader = 'varying vec4 vB;\nvarying vec3 vL;\nvarying vec3 vQ;\nuniform vec2 uCorner;\nuniform float uMaxD;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + BLD_F);
  }
  S.bldDepth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  S.bldDepth.onBeforeCompile = bldPatch;
  // marks every child added to G since index n with a stage tag (pivot / category), unless it carries its own
  const tagSince = (G, n, st) => { for (let i = n; i < G.children.length; i++) if (!G.children[i].userData.st) G.children[i].userData.st = st; };

  /* ---------------- materials ---------------- */
  function reg(m, p) {
    m.userData.baseOpacity = p.opacity !== undefined ? p.opacity : 1;
    m.userData.baseTransparent = !!p.transparent;
    allMats.push(m);
    return m;
  }
  const std = (p) => reg(new T.MeshStandardMaterial(p), p);
  const bas = (p) => reg(new T.MeshBasicMaterial(p), p);

  function canvasTex(w, h, draw, rep) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    draw(g, w, h);
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 8;
    if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    return t;
  }

  const terrazzo = () => canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#e6e3de'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) {
      const x = rnd() * w, y = rnd() * h, r = rnd() * 1.7 + 0.3, v = (140 + rnd() * 90) | 0;
      g.fillStyle = `rgba(${v},${v - 4},${v - 9},${0.18 + rnd() * 0.4})`;
      g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    // faint cloudy veining so large tiles do not read as flat colour in close shots
    for (let i = 0; i < 5; i++) { g.strokeStyle = `rgba(160,156,150,${0.04 + drnd() * 0.05})`; g.lineWidth = 6 + drnd() * 10; g.beginPath(); g.moveTo(drnd() * w, 0); g.bezierCurveTo(drnd() * w, h * .3, drnd() * w, h * .7, drnd() * w, h); g.stroke(); }
    // one 1.2 m texture = two 1.2 x 0.6 m tiles (Exhibit B shows rectangular large-format tiles; size ILLUSTRATIVE)
    g.strokeStyle = 'rgba(150,145,138,.55)'; g.lineWidth = 2.5; g.strokeRect(1, 1, w - 2, h - 2);
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  }, [1 / 1.2, 1 / 1.2]);
  // brushed stainless: fine horizontal streaks (self-checkout units, Exhibits E/F)
  const brushedTex = () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c4c6c8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const v = (170 + drnd() * 70) | 0; g.fillStyle = `rgba(${v},${v + 1},${v + 3},${0.12 + drnd() * 0.25})`; g.fillRect(drnd() * w - 40, drnd() * h, 30 + drnd() * 160, 1); }
  }, [1, 1]);

  const oak = (rx, ry, wall) => canvasTex(512, 512, (g, w, h) => {
    for (let p = 0; p < 4; p++) {
      const x0 = p * 128;
      g.fillStyle = `hsl(33,${36 + rnd() * 8}%,${57 + rnd() * 6}%)`;          // pale honey oak (Exhibits E/F)
      g.fillRect(x0, 0, 128, h);
      for (let i = 0; i < 70; i++) {
        const x = x0 + rnd() * 128;
        g.strokeStyle = `rgba(95,58,25,${0.04 + rnd() * 0.12})`;
        g.lineWidth = rnd() * 1.6 + 0.3;
        g.beginPath(); g.moveTo(x, 0);
        g.bezierCurveTo(x + (rnd() - .5) * 14, h * .33, x + (rnd() - .5) * 14, h * .66, x + (rnd() - .5) * 8, h);
        g.stroke();
      }
      g.fillStyle = 'rgba(70,40,15,.35)'; g.fillRect(x0, 0, 1.5, h);
    }
    if (wall) wallGrad(g, w, h, 0.34);
  }, [rx, ry]);

  // vertical lightmap for walls: bright wash under the ceiling, soft fall-off toward the floor
  const wallGrad = (g, w, h, k) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.3, 'rgba(0,0,0,' + (k * 0.2) + ')'); gr.addColorStop(0.8, 'rgba(0,0,0,' + (k * 0.75) + ')'); gr.addColorStop(1, 'rgba(0,0,0,' + k + ')');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  };
  const panels = (rx, ry) => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#dedcd8'; g.fillRect(0, 0, w, h);
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, 'rgba(255,255,255,.06)'); grd.addColorStop(1, 'rgba(0,0,0,.04)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(120,118,112,.45)'; g.fillRect(0, 0, 2, h);
    wallGrad(g, w, h, 0.3);
  }, [rx, ry]);

  // light stone with fine speckle (counter and table tops)
  const stoneTex = () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f2f0ec'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) { const v = (186 + rnd() * 60) | 0; g.fillStyle = `rgba(${v},${v - 2},${v - 6},${0.1 + rnd() * 0.22})`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.6, 1 + rnd() * 1.6); }
    for (let i = 0; i < 6; i++) { g.strokeStyle = `rgba(170,166,160,${0.05 + rnd() * 0.06})`; g.lineWidth = 1 + rnd(); g.beginPath(); g.moveTo(rnd() * w, 0); g.bezierCurveTo(rnd() * w, h * .3, rnd() * w, h * .7, rnd() * w, h); g.stroke(); }
  }, [1, 1]);
  // soft contact-shadow textures (alpha only; colour comes from material)
  const aoRectTex = () => canvasTex(256, 256, (g, w, h) => {
    g.filter = 'blur(26px)'; g.fillStyle = '#fff'; g.fillRect(56, 56, w - 112, h - 112);
  });
  const aoLinTex = () => canvasTex(16, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  // woven fabric with soft vertical drape folds (tinted per garment)
  const fabricTex = () => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) {
      const x = rnd() * w, fw = 22 + rnd() * 40;
      const gr = g.createLinearGradient(x - fw, 0, x + fw, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, `rgba(0,0,0,${0.08 + rnd() * 0.12})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - fw, 0, fw * 2, h);
    }
    // fine plain weave: alternating warp/weft ticks, only visible in close shots
    for (let y = 0; y < h; y += 2) for (let x = (y >> 1) & 1; x < w; x += 2) { g.fillStyle = `rgba(0,0,0,${0.035 + drnd() * 0.03})`; g.fillRect(x, y, 1, 1); }
  }, [0.8, 0.6]);

  // additive light textures: round halo (downlights), long halo (LED panels), wall scallop (downlight wash)
  const glowTex = (kind) => canvasTex(128, 128, (g, w, h) => {
    if (kind === 'scallop') {
      // teardrop pool: brightest at the top edge (the ceiling), elongated downward
      g.scale(1, 1.6); const gr = g.createRadialGradient(w / 2, 0, 2, w / 2, 0, w * 0.5);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    } else {
      const gr = g.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
  });
  const blobTex = () => canvasTex(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

  function textTex(w, h, draw) {
    const t = canvasTex(w, h, draw);
    return t;
  }

  /* ---------------- geometry helpers ---------------- */
  function box(parent, w, h, d, mat, x, y, z, o = {}) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (o.ry) m.rotation.y = o.ry;
    if (o.rx) m.rotation.x = o.rx;
    if (o.rz) m.rotation.z = o.rz;
    m.castShadow = !!o.cast; m.receiveShadow = o.recv !== false;
    if (o.bp === false) m.userData.bp = false;
    parent.add(m);
    return m;
  }
  function cyl(parent, r, h, mat, x, y, z, o = {}) {
    const m = new T.Mesh(new T.CylinderGeometry(o.r2 !== undefined ? o.r2 : r, r, h, o.seg || 14), mat);
    m.position.set(x, y, z);
    if (o.rz) m.rotation.z = o.rz;
    if (o.rx) m.rotation.x = o.rx;
    m.castShadow = !!o.cast; m.receiveShadow = true;
    if (o.bp === false) m.userData.bp = false;
    parent.add(m); return m;
  }
  function plane(parent, w, h, mat, x, y, z, ry = 0, o = {}) {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); m.rotation.y = ry;
    if (o.rx) m.rotation.x = o.rx;
    m.userData.bp = o.bp === undefined ? false : o.bp;
    m.receiveShadow = !!o.recv;
    parent.add(m); return m;
  }

  // point-in-outline test (x,z)
  function inPoly(x, z) {
    let c = false;
    for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
      const a = OUTLINE[i], b = OUTLINE[j];
      if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  S.inPoly = inPoly;
  const inPolyM = (x, z, m = 0.9) => inPoly(x, z) && inPoly(x + m, z) && inPoly(x - m, z) && inPoly(x, z + m) && inPoly(x, z - m);

  // shape coordinates are (x, -z): extrusion is rotated flat, see slab()
  function footprint(hole) {
    const s = new T.Shape();
    OUTLINE.forEach((p, i) => (i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1])));
    s.closePath();
    if (hole) {
      const p = new T.Path();
      for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, x = SC[0] + HOLE_R * Math.cos(a), z = SC[1] + HOLE_R * Math.sin(a); i ? p.lineTo(x, -z) : p.moveTo(x, -z); }
      s.holes.push(p);
    }
    return s;
  }
  function slab(shape, depth, mats) {
    const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 24 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -depth, 0);
    return new T.Mesh(g, mats);
  }
  function flat(shape, mat, y) {
    const g = new T.ShapeGeometry(shape, 24);
    g.rotateX(-Math.PI / 2);
    const m = new T.Mesh(g, mat);
    m.position.y = y; m.receiveShadow = true; m.userData.bp = false;
    return m;
  }

  // the mall frontage continued past the traced ends along a circle fitted through three frontage
  // points (centre on the mall side). The extension is ILLUSTRATIVE: only the traced part is plan evidence.
  function circle3(a, b, c) {
    const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
    const sa = a[0] * a[0] + a[1] * a[1], sb = b[0] * b[0] + b[1] * b[1], sc = c[0] * c[0] + c[1] * c[1];
    return [(sa * (b[1] - c[1]) + sb * (c[1] - a[1]) + sc * (a[1] - b[1])) / d, (sa * (c[0] - b[0]) + sb * (a[0] - c[0]) + sc * (b[0] - a[0])) / d];
  }
  const CC = circle3(FR[7], FR[4], FR[1]);
  const CR = Math.hypot(FR[4][0] - CC[0], FR[4][1] - CC[1]);
  S.courtC = CC; S.courtR = CR;
  const FCURVE = (function () {
    const ext = (p0, dir) => {
      const r = Math.hypot(p0[0] - CC[0], p0[1] - CC[1]); let a = Math.atan2(p0[1] - CC[1], p0[0] - CC[0]); const out = [];
      for (let i = 1; i <= 80; i++) { a += dir * 0.035; const q = [CC[0] + r * Math.cos(a), CC[1] + r * Math.sin(a)]; if (Math.hypot(q[0], q[1]) > PLAN.ringR + 6) break; out.push(q); }
      return out;
    };
    return [...ext(FW[0], -1).reverse(), ...FW, ...ext(FW[FW.length - 1], 1)];
  })();
  const inward = (p, w) => { const dx = CC[0] - p[0], dz = CC[1] - p[1], l = Math.hypot(dx, dz); return [p[0] + dx / l * w, p[1] + dz / l * w]; };
  const withinRing = (p, m = 0.4) => Math.hypot(p[0], p[1]) <= PLAN.ringR + m;
  // corridor band (outer edge = frontage, inner edge = w metres toward the mall court)
  function corridorShape(w, offset = 0) {
    const outer = [], inner = [];
    FCURVE.forEach((p) => {
      const a = inward(p, offset), b = inward(p, w);
      if (withinRing(p, 0) && withinRing(a, 0) && withinRing(b, 0)) { outer.push(a); inner.push(b); }
    });
    const s = new T.Shape();
    outer.forEach((p, i) => (i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1])));
    inner.reverse().forEach((p) => s.lineTo(p[0], -p[1]));
    s.closePath();
    return s;
  }

  /* ---------------- people ----------------
     Anonymous, procedural shoppers and staff: one SkinnedMesh per person (16 bones,
     soft weights across waist / knee / elbow), vertex-coloured, ~2k triangles.
     Faces carry no detail on purpose. Mannequins stay glossy, faceless and on stands. */
  const matCache = {};
  const cmat = (hex, r = 0.85) => matCache[hex + '_' + r] || (matCache[hex + '_' + r] = std({ color: hex, roughness: r }));
  const CUST = [0xe9e4dc, 0x2b2b2d, 0x8a7d6d, 0x4b5563, 0xc9b8a0, 0x6b6157, 0x1f2a36, 0xa39a8f, 0x7a2e2e, 0x3f4a3a, 0xd8d0c4, 0xb8893a, 0x5b6f86];
  const pick = (a) => a[(rnd() * a.length) | 0];
  // people use their own RNG so tuning them never reshuffles the rest of the build
  let pseed = 4242;
  const prnd = () => ((pseed = (pseed * 16807) % 2147483647) / 2147483647);
  const ppick = (a) => a[(prnd() * a.length) | 0];
  const SKIN = [0x8d5a3b, 0xa06b47, 0xb27c57, 0xc48f69, 0x7a4b30, 0x96633f, 0xc99b76];
  const HAIR = [0x0d0a08, 0x15100c, 0x1d140e, 0x2e2118, 0x3a2a1e];
  const BOTTOMS = [0x2f3f57, 0x26323f, 0x3b4a60, 0x1c1c1e, 0xcbbfa9, 0x5a5048, 0x2b2b2d];
  const SHOES = [0xe9e7e2, 0x1a1a1a, 0x1a1a1a, 0x5e4230, 0xd9d4cc];
  const BAGC = [0xb59a74, 0xe9e4dc, 0x1a1a1a, 0x8d7656, 0x6b6157];

  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3(), _p = new T.Vector3(), _c = new T.Color();
  // merge parts into one geometry with per-vertex colour: [geo, hex, x,y,z, rx,ry,rz, sx,sy,sz, skin]
  // skin (optional): bone index, or fn(x, y) -> [bone, weight, bone, weight]
  function bake(parts, skinned) {
    const pos = [], nor = [], uv = [], col = [], si = [], sw = [];
    parts.forEach(([geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, skin = 0]) => {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      _e.set(rx, ry, rz); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
      g.applyMatrix4(_m);
      _c.setHex(hex).convertSRGBToLinear();
      const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv ? g.attributes.uv.array : null;
      for (let i = 0; i < P.length; i++) { pos.push(P[i]); nor.push(N[i]); }
      for (let i = 0; i < P.length / 3; i++) {
        col.push(_c.r, _c.g, _c.b); uv.push(U ? U[i * 2] : 0, U ? U[i * 2 + 1] : 0);
        if (skinned) {
          const k = typeof skin === 'function' ? skin(P[i * 3], P[i * 3 + 1]) : [skin, 1];
          si.push(k[0], k[2] || 0, 0, 0); sw.push(k[1], k[3] || 0, 0, 0);
        }
      }
      g.dispose();
    });
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    out.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    out.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    if (skinned) { out.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); out.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4)); }
    return out;
  }
  const lathe = (pts, seg = 18) => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), seg);
  const sm = (a, b, y) => { const t = Math.min(1, Math.max(0, (y - a) / (b - a))); return t * t * (3 - 2 * t); };

  // 16-bone rig, absolute bind positions (m, body space: +x = left, +z = forward, y up)
  const BIND = [
    ['hips', -1, 0, 0.92, 0], ['spine', 0, 0, 1.0, 0], ['chest', 1, 0, 1.2, 0], ['neck', 2, 0, 1.5, 0],
    ['thL', 0, 0.085, 0.9, 0], ['shL', 4, 0.085, 0.48, 0], ['ftL', 5, 0.085, 0.08, 0],
    ['thR', 0, -0.085, 0.9, 0], ['shR', 7, -0.085, 0.48, 0], ['ftR', 8, -0.085, 0.08, 0],
    ['saL', 2, 0.2, 1.43, 0], ['elL', 10, 0.205, 1.15, 0], ['wrL', 11, 0.205, 0.9, 0],
    ['saR', 2, -0.2, 1.43, 0], ['elR', 13, -0.205, 1.15, 0], ['wrR', 14, -0.205, 0.9, 0],
  ];
  const B = { hips: 0, spine: 1, chest: 2, neck: 3, thL: 4, shL: 5, ftL: 6, thR: 7, shR: 8, ftR: 9, saL: 10, elL: 11, wrL: 12, saR: 13, elR: 14, wrR: 15 };
  const SKW = {
    torso: (x, y) => (y < 0.98 ? [0, 1] : y < 1.14 ? [0, 1 - sm(0.98, 1.14, y), 1, sm(0.98, 1.14, y)] : y < 1.3 ? [1, 1 - sm(1.14, 1.3, y), 2, sm(1.14, 1.3, y)] : [2, 1]),
    leg: (th, sh) => (x, y) => { const w = sm(0.44, 0.52, y); return [sh, 1 - w, th, w]; },
    arm: (sa, el) => (x, y) => { const w = sm(1.11, 1.19, y); return [el, 1 - w, sa, w]; },
  };
  // rounded limb segment hanging from its origin (top) down by len
  const tube = (len, rt, rb, rm, seg = 9) => lathe([[0, -len], [rb * 0.8, -len + 0.012], [rb, -len + 0.03], [rm, -len * 0.5], [rt, -0.03], [rt * 0.85, -0.008], [0, 0]], seg);
  const PGc = {};
  const PG = (k, f) => PGc[k] || (PGc[k] = f());
  const pg = {
    thigh: () => tube(0.42, 0.082, 0.056, 0.07), shin: () => tube(0.42, 0.056, 0.036, 0.054),
    upper: () => tube(0.28, 0.056, 0.043, 0.05, 8), fore: () => tube(0.25, 0.043, 0.031, 0.04, 8), sleeve: () => tube(0.15, 0.054, 0.05, 0.052, 8),
    delt: () => new T.SphereGeometry(0.056, 7, 5), hand: () => new T.SphereGeometry(1, 7, 5), shoe: () => new T.SphereGeometry(1, 8, 5), sole: () => new T.BoxGeometry(0.088, 0.016, 0.245),
    neck: () => new T.CylinderGeometry(0.044, 0.05, 0.12, 7, 1, true), head: () => lathe([[0, -0.118], [0.045, -0.112], [0.078, -0.085], [0.094, -0.04], [0.1, 0.02], [0.094, 0.07], [0.07, 0.108], [0.035, 0.125], [0, 0.13]], 12),
    cap: () => new T.SphereGeometry(0.114, 12, 8, 0, Math.PI * 2, 0, 1.85), longHair: () => new T.CapsuleGeometry(0.085, 0.2, 3, 8), bun: () => new T.SphereGeometry(0.05, 8, 6), pony: () => tube(0.22, 0.04, 0.012, 0.034, 6),
    nose: () => new T.ConeGeometry(0.014, 0.036, 5), ear: () => new T.SphereGeometry(0.02, 5, 4),
    badge: () => new T.BoxGeometry(0.075, 0.035, 0.01), lanyard: () => new T.BoxGeometry(0.012, 0.2, 0.006), panel: () => new T.BoxGeometry(0.13, 0.3, 0.012),
    strap: () => new T.BoxGeometry(0.022, 0.62, 0.012), sling: () => new T.BoxGeometry(0.27, 0.2, 0.09), bag: () => new T.BoxGeometry(0.26, 0.32, 0.1), handle: () => new T.TorusGeometry(0.05, 0.006, 4, 10, Math.PI),
    torsoM: (bt) => lathe([[0, 0.84], [0.15, 0.84], [0.16, 0.92], [0.15 + 0.02 * bt, 1.04], [0.158 + 0.02 * bt, 1.16], [0.175, 1.3], [0.19, 1.4], [0.18, 1.46], [0.12, 1.51], [0.06, 1.53], [0, 1.535]], 14),
    torsoF: (bt) => lathe([[0, 0.84], [0.16, 0.84], [0.17, 0.92], [0.145, 1.04], [0.134, 1.12], [0.15, 1.25], [0.16, 1.33], [0.165, 1.4], [0.15, 1.46], [0.11, 1.5], [0.055, 1.52], [0, 1.525]], 14),
    dress: () => lathe([[0, 0.46], [0.275, 0.46], [0.26, 0.56], [0.2, 0.76], [0.16, 0.92], [0.15, 1.02], [0, 1.02]], 14),
    kurta: () => lathe([[0, 0.6], [0.215, 0.6], [0.2, 0.7], [0.18, 0.84], [0.158, 1.0], [0, 1.0]], 14),
    jacketHem: () => lathe([[0, 0.8], [0.185, 0.8], [0.178, 0.96], [0, 0.96]], 14),
  };
  const P_ = (k, a) => PG(k + (a === undefined ? '' : a), () => pg[k](a));
  const pplMat = std({ vertexColors: true, roughness: 0.82, metalness: 0 });
  // soft fresnel rim (back light) so figures separate from the walls; strength S.rimU.value is set by the engine (scaled by P.lights)
  S.rimU = { value: 0 };
  pplMat.onBeforeCompile = (sh) => {
    sh.uniforms.uRim = S.rimU;
    sh.fragmentShader = 'uniform float uRim;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vec3(1.0, 0.93, 0.82) * pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 2.6) * uRim;');
  };
  const PLIST = [];

  function person(o = {}) {
    if (S.glb) return glbPerson(o);
    const staff = !!o.staff;
    const fem = o.fem !== undefined ? o.fem : prnd() < 0.55;
    const skin = ppick(SKIN), hair = ppick(HAIR);
    const bt = staff ? 1 : (prnd() * 3) | 0;                   // body type: 0 slim, 1 average, 2 broad
    const lt = [0.92, 1.0, 1.12][bt] * (fem ? 0.93 : 1);       // limb thickness
    const bw = [0.92, 1.0, 1.1][bt];                           // torso width
    const hs = 0.95 + prnd() * 0.1;                            // head size
    const top = staff ? 0x141414 : o.top !== undefined && o.top !== null ? o.top : ppick(CUST);
    let bot = staff ? 0x1b1b1b : o.bot !== undefined && o.bot !== null ? o.bot : ppick(BOTTOMS);
    const shoe = staff ? 0x0f0f0f : ppick(SHOES);
    const sole = staff ? 0x1a1a1a : ppick([0x8f897f, 0x2a2a2a, 0x3a3733]);
    const style = staff ? (prnd() < 0.5 ? 'tee' : 'long') : o.style || ppick(fem ? ['tee', 'tee', 'long', 'jacket', 'dress', 'dress', 'kurta', 'kurta'] : ['tee', 'tee', 'tee', 'long', 'long', 'jacket', 'kurta']);
    if (style === 'kurta') bot = ppick([0xe9e4dc, 0x2b2b2d, 0xc9b8a0, 0x4b5563]);
    const inner = ppick([0xe9e4dc, 0xd8d0c4, 0x2b2b2d]);
    const shortSleeve = style === 'tee' || style === 'dress';
    const legUp = style === 'dress' ? skin : bot, legLo = style === 'dress' ? skin : bot;
    const bagKind = staff ? 0 : prnd() < (o.bagP !== undefined ? o.bagP : 0.3) ? (prnd() < 0.5 ? 1 : 2) : 0;   // 1 sling, 2 shopping bag
    const bagCol = ppick(BAGC);
    const L = 1, R = -1;
    const sh = 1.43;
    const parts = [];
    // torso (soft weights across waist), clothing shell
    const torsoCol = style === 'jacket' ? top : style === 'dress' ? top : top;
    parts.push([P_(fem ? 'torsoF' : 'torsoM', bt), torsoCol, 0, 0, 0, 0, 0, 0, bw, 1, bw * 0.64, SKW.torso]);
    parts.push([P_('neck'), skin, 0, 1.5, 0.005, 0, 0, 0, 1, 1, 1, B.neck]);
    parts.push([P_('head'), skin, 0, 1.665, 0.012, 0, 0, 0, 0.86 * hs, hs, 0.98 * hs, B.neck]);
    parts.push([P_('nose'), skin, 0, 1.655, 0.107 * hs, Math.PI / 2, 0, 0, 1, 1, 1, B.neck]);
    parts.push([P_('ear'), skin, 0.088 * hs, 1.66, 0, 0, 0, 0, 0.5, 1, 0.8, B.neck], [P_('ear'), skin, -0.088 * hs, 1.66, 0, 0, 0, 0, 0.5, 1, 0.8, B.neck]);
    // hair: short, long, bun, ponytail (customers); staff: neat bun / short
    const hairStyle = fem ? (staff ? (prnd() < 0.6 ? 'bun' : 'pony') : ppick(['long', 'long', 'bun', 'pony', 'short'])) : 'short';
    parts.push([P_('cap'), hair, 0, 1.672, -0.016, -0.42, 0, 0, 0.9 * hs, 1.04 * hs, 1.0 * hs, B.neck]);
    if (hairStyle === 'long') parts.push([P_('longHair'), hair, 0, 1.56, -0.06, 0.08, 0, 0, 1.45, 1, 0.6, B.neck]);
    if (hairStyle === 'bun') parts.push([P_('bun'), hair, 0, 1.79, -0.085, 0, 0, 0, 1, 1, 1, B.neck]);
    if (hairStyle === 'pony') parts.push([P_('pony'), hair, 0, 1.74, -0.1, 0.55, 0, 0, 1, 1, 1, B.neck]);
    // skirts / tunics
    if (style === 'dress') parts.push([P_('dress'), top, 0, 0, 0, 0, 0, 0, bw, 1, bw * 0.78, B.hips]);
    if (style === 'kurta') parts.push([P_('kurta'), top, 0, 0, 0, 0, 0, 0, bw, 1, bw * 0.76, B.hips]);
    if (style === 'jacket') {
      parts.push([P_('jacketHem'), top, 0, 0, 0, 0, 0, 0, bw * 1.04, 1, bw * 0.7, B.hips]);
      parts.push([P_('panel'), inner, 0, 1.28, 0.108 * bw, 0, 0, 0, 1, 1, 1, B.chest]);
    }
    // legs, shoes
    [[L, B.thL, B.shL, B.ftL], [R, B.thR, B.shR, B.ftR]].forEach(([sd, th, shn, ft]) => {
      const x = 0.085 * sd, w = SKW.leg(th, shn);
      parts.push([P_('thigh'), legUp, x, 0.9, 0, 0, 0, 0, lt, 1, lt, w]);
      parts.push([P_('shin'), legLo, x, 0.48, 0, 0, 0, 0, lt, 1, lt, w]);
      parts.push([P_('shoe'), shoe, x, 0.042, 0.06, 0, 0, 0, 0.05, 0.046, 0.125, ft]);
      parts.push([P_('sole'), sole, x, 0.01, 0.055, 0, 0, 0, 1, 1, 1, ft]);
    });
    // arms, hands
    [[L, B.saL, B.elL, B.wrL], [R, B.saR, B.elR, B.wrR]].forEach(([sd, sa, el, wr]) => {
      const x = (fem ? 0.188 : 0.203) * sd, w = SKW.arm(sa, el), lk = lt * (fem ? 0.92 : 1);
      parts.push([P_('delt'), shortSleeve ? top : style === 'long' || style === 'jacket' || style === 'kurta' ? top : top, x, sh - 0.01, 0, 0, 0, 0, lk, 1, lk, sa]);
      parts.push([P_('upper'), shortSleeve ? skin : top, x, sh, 0, 0, 0, 0, lk, 1, lk, w]);
      if (shortSleeve) parts.push([P_('sleeve'), top, x, sh + 0.005, 0, 0, 0, 0, lk * 1.04, 1, lk * 1.04, w]);
      parts.push([P_('fore'), shortSleeve ? skin : top, x + 0.003 * sd, 1.15, 0.004, 0, 0, 0, lk, 1, lk, w]);
      parts.push([P_('hand'), skin, x + 0.004 * sd, 0.815, 0.01, 0, 0, 0, 0.034, 0.078, 0.022, wr]);
      parts.push([P_('hand'), skin, x - 0.026 * sd * 0.5 + 0.01 * sd, 0.85, 0.02, 0, 0, 0.2 * sd, 0.011, 0.034, 0.011, wr]);
    });
    if (staff) parts.push([P_('badge'), 0xf2f0ec, 0.075, 1.27, 0.112 * bw, 0, 0, 0, 1, 1, 1, B.chest], [P_('lanyard'), 0x2a2a2a, 0.04, 1.36, 0.108 * bw, 0, 0, 0.35, 1, 1, 1, B.chest]);
    if (bagKind === 1) parts.push([P_('strap'), 0x2a2623, 0, 1.23, 0.112 * bw, 0, 0, -0.72, 1, 1, 1, B.chest], [P_('sling'), bagCol, -0.2 * bw, 0.99, 0.02, 0, 0, 0.05, 1, 1, 1, B.chest]);
    if (bagKind === 2) parts.push([P_('bag'), bagCol, -0.205, 0.64, 0.03, 0, 0, 0, 1, 1, 1, B.wrR], [P_('handle'), 0x2a2623, -0.205, 0.8, 0.03, 0, 0, 0, 1, 1, 1, B.wrR]);

    const g = new T.Group(), root = new T.Group(); g.add(root);
    root.scale.setScalar((fem ? 0.94 : 1.0) * (0.96 + prnd() * 0.08));
    const mesh = new T.SkinnedMesh(bake(parts, true), pplMat);
    const bones = BIND.map(() => new T.Bone());
    BIND.forEach(([n, p, x, y, z], i) => {
      bones[i].name = n;
      const q = p < 0 ? [0, 0, 0] : [BIND[p][2], BIND[p][3], BIND[p][4]];
      bones[i].position.set(x - q[0], y - q[1], z - q[2]);
      if (p >= 0) bones[p].add(bones[i]);
    });
    mesh.add(bones[0]); root.add(mesh);
    mesh.bind(new T.Skeleton(bones));
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.bp = false;
    g.userData.rig = { root, b: bones, bag: bagKind, off: prnd() * 10, fem, base: bones.map((b) => b.position.clone()), kind: style };
    g.userData.body = root; g.userData.noBp = true;
    S.people.push(g);
    return g;
  }
  S.people = [];
  S.makePerson = (o) => person(o);       // test hook
  /* ---------------- GLB people (optional path) ----------------
     If js/people-data.js carries window.PEOPLE_GLB (tools/embed_glb.py), figures are SkeletonUtils clones of those
     rigged models, recoloured per figure through VERTEX COLOURS (one shared material, one draw call per figure), driven by
     one AnimationMixer each. Without it the procedural people above are used. */
  S.glb = null;
  S.GLB_FACING = 0;                    // extra yaw (rad); each model's own facing is auto-detected from its Eyes
  S.GLB_CYCLE_M = 1.37;                // metres travelled per walk-cycle (matches the procedural gait phase = 4.6 rad / m)
  const ROLE = { keep: 0, hair: 1, skin: 2, shoe: 3, bot: 4, top: 5 };
  const roleOf = (nm) => { const n = nm.toLowerCase(); return /hair|brow|beard/.test(n) ? 1 : /eye|teeth|mouth|lip/.test(n) ? 0 : /skin|face|head|hand|flesh/.test(n) ? 2 : /shoe|boot|sneak|foot|sock/.test(n) ? 3 : /pant|trouser|jean|short|skirt|leg|bottom/.test(n) ? 4 : /shirt|top|cloth|jacket|dress|coat|sweat|tee|hoodie|torso|sleeve|body/.test(n) ? 5 : 0; };
  // Merge every skinned mesh of a model (one per material) into ONE SkinnedMesh with per-vertex role + base colour.
  function mergeModel(scene) {
    const sms = []; scene.traverse((n) => { if (n.isSkinnedMesh) sms.push(n); });
    if (sms.length < 2) { if (sms.length === 1) tagRoles(sms[0]); return 1; }
    const m0 = sms[0]; let nv = 0, ni = 0;
    sms.forEach((m) => { nv += m.geometry.attributes.position.count; ni += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; });
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), role = new Float32Array(nv), kc = new Float32Array(nv * 3), idx = new Uint32Array(ni);
    let vo = 0, io = 0, ez = 0, ec = 0, az = 0;
    sms.forEach((m) => {
      const g = m.geometry, a = g.attributes, n = a.position.count, mt = Array.isArray(m.material) ? m.material[0] : m.material, r = roleOf((mt.name || '') + ' ' + m.name);
      const col = _c.setHex(mt.color ? mt.color.getHex() : 0xcccccc).convertSRGBToLinear();
      for (let i = 0; i < n; i++) {
        pos.set([a.position.getX(i), a.position.getY(i), a.position.getZ(i)], (vo + i) * 3); nor.set([a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)], (vo + i) * 3);
        si.set([a.skinIndex.getX(i), a.skinIndex.getY(i), a.skinIndex.getZ(i), a.skinIndex.getW(i)], (vo + i) * 4); sw.set([a.skinWeight.getX(i), a.skinWeight.getY(i), a.skinWeight.getZ(i), a.skinWeight.getW(i)], (vo + i) * 4);
        role[vo + i] = r; kc.set([col.r, col.g, col.b], (vo + i) * 3); az += a.position.getZ(i); if (/eye/i.test(mt.name || '')) { ez += a.position.getZ(i); ec++; }
      }
      const cnt = g.index ? g.index.count : n; for (let k = 0; k < cnt; k++) idx[io + k] = (g.index ? g.index.getX(k) : k) + vo;
      vo += n; io += cnt;
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
    geo.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
    geo.setAttribute('role', new T.BufferAttribute(role, 1)); geo.setAttribute('kc', new T.BufferAttribute(kc, 3)); geo.setIndex(new T.BufferAttribute(idx, 1));
    geo.computeBoundingSphere(); geo.computeBoundingBox();
    const mm = new T.SkinnedMesh(geo, pplMat); mm.name = 'People'; mm.position.copy(m0.position); mm.quaternion.copy(m0.quaternion); mm.scale.copy(m0.scale);
    m0.parent.add(mm); mm.updateMatrixWorld(true); mm.bind(m0.skeleton, m0.bindMatrix);
    sms.forEach((m) => m.parent.remove(m));
    return 1;      // all four Quaternius models face +z (checked in renders); use S.GLB_FACING if another model does not
  }
  function tagRoles(m) { const g = m.geometry, n = g.attributes.position.count, mt = Array.isArray(m.material) ? m.material[0] : m.material; g.setAttribute('role', new T.BufferAttribute(new Float32Array(n).fill(roleOf(mt.name || '')), 1)); }
  S.loadPeople = function (onProgress) {
    const data = window.PEOPLE_GLB, names = data ? Object.keys(data) : [];
    if (!names.length || !T.GLTFLoader) return Promise.resolve(0);
    const loader = new T.GLTFLoader(), out = [];
    return names.reduce((p, name, i) => p.then(() => new Promise((res) => {
      let bin;
      try { const b = atob(data[name]); bin = new Uint8Array(b.length); for (let k = 0; k < b.length; k++) bin[k] = b.charCodeAt(k); } catch (e) { console.warn('people: bad base64 for ' + name); return res(); }
      loader.parse(bin.buffer, '', (gltf) => {
        gltf.scene.updateMatrixWorld(true);
        const bb = new T.Box3().setFromObject(gltf.scene), h = bb.max.y - bb.min.y;
        const clip = (re) => gltf.animations.find((c) => re.test(c.name.split('|').pop()));
        const walk = clip(/walk/i), idle = clip(/idle/i) || clip(/stand/i);
        const face = h > 0 ? mergeModel(gltf.scene) : 1;           // one geometry per model => one draw call per figure
        if (!(h > 0) || !walk) console.warn('people: ' + name + ' skipped (no height or no Walk clip); clips: ' + gltf.animations.map((c) => c.name).join(', '));
        else out.push({ name, scene: gltf.scene, h, walk, idle: idle || null, face, fem: /wom|fem|girl|lady/i.test(name), dress: /dress/i.test(name) });
        if (onProgress) onProgress((i + 1) / names.length);
        res();
      }, (e) => { console.warn('people: could not parse ' + name, e); res(); });
    })), Promise.resolve()).then(() => { S.glb = out.length ? out : null; return out.length; });
  };
  const INDIAN = [0x8a2f45, 0xb8893a, 0x2f5d62, 0x6b3a7a, 0xc96a2b, 0x3b5a8a, 0xe9e4dc, 0x7a2e2e];
  function glbPerson(o) {
    const staff = !!o.staff, fem = o.fem !== undefined ? o.fem : prnd() < 0.55;
    let pool = S.glb.filter((m) => m.fem === fem && !(staff && m.dress));            // staff never wear the dress model
    if (!pool.length) pool = S.glb;
    const m = ppick(pool);
    const skin = ppick(SKIN), hair = ppick(HAIR), shoe = staff ? 0x0f0f0f : ppick(SHOES);
    let top = staff ? 0x141414 : o.top !== undefined && o.top !== null ? o.top : ppick(CUST);
    if (m.dress && !staff && prnd() < 0.6) top = ppick(INDIAN);                      // kurta-like tones for the dress model
    const bot = staff ? 0x1b1b1b : o.bot !== undefined && o.bot !== null ? o.bot : ppick(BOTTOMS);
    const g = new T.Group(), root = new T.Group(); g.add(root);
    const obj = T.SkeletonUtils.clone(m.scene);
    obj.scale.multiplyScalar((fem ? 1.55 + prnd() * 0.15 : 1.68 + prnd() * 0.14) / m.h);    // women 1.55-1.70 m, men 1.68-1.82 m
    obj.rotation.y = S.GLB_FACING + (m.face < 0 ? Math.PI : 0);
    root.add(obj); obj.updateMatrixWorld(true);
    obj.position.y -= new T.Box3().setFromObject(obj).min.y;                                // feet on the floor
    const pal = [null, hair, skin, shoe, bot, top].map((hx) => (hx === null ? null : _c.setHex(hx).convertSRGBToLinear().toArray()));
    obj.traverse((n) => {
      if (!n.isMesh) return;
      n.castShadow = n.receiveShadow = true; n.frustumCulled = false; n.userData.bp = false;
      // per-figure vertex colours (other attributes are shared with the model), single material => one draw call per figure
      const src = n.geometry, a = src.attributes, cnt = a.position.count, cols = new Float32Array(cnt * 3);
      for (let v = 0; v < cnt; v++) { const r = a.role ? a.role.array[v] : 5, c = pal[r]; if (c) { cols[v * 3] = c[0]; cols[v * 3 + 1] = c[1]; cols[v * 3 + 2] = c[2]; } else if (a.kc) { cols[v * 3] = a.kc.array[v * 3]; cols[v * 3 + 1] = a.kc.array[v * 3 + 1]; cols[v * 3 + 2] = a.kc.array[v * 3 + 2]; } else { cols[v * 3] = cols[v * 3 + 1] = cols[v * 3 + 2] = 0.8; } }
      const geo = new T.BufferGeometry(); Object.keys(a).forEach((k) => { if (k !== 'role' && k !== 'kc') geo.setAttribute(k, a[k]); });
      geo.setAttribute('color', new T.BufferAttribute(cols, 3)); if (src.index) geo.setIndex(src.index);
      geo.boundingSphere = src.boundingSphere; geo.boundingBox = src.boundingBox;
      n.geometry = geo; n.material = pplMat;
    });
    const mixer = new T.AnimationMixer(obj);
    const aw = mixer.clipAction(m.walk), ai = m.idle ? mixer.clipAction(m.idle) : null;
    [aw, ai].forEach((a) => { if (a) { a.play(); a.paused = true; } });       // time and weight are set per frame from the gait phase
    const bones = []; obj.traverse((n) => { if (n.isBone) bones.push(n); });
    const chest = bones.find((b) => /chest|upperbody|spine2|torso/i.test(b.name)) || bones.find((b) => /spine/i.test(b.name)) || bones[0];
    if (staff && chest) {
      const tall = new T.Box3().setFromObject(obj).getSize(new T.Vector3()).y, sc = tall / 1.76;
      const bad = new T.Mesh(P_('badge'), glbMat('badge', 0xf2f0ec)), lan = new T.Mesh(P_('lanyard'), glbMat('lanyard', 0x2a2a2a));
      const wq = chest.getWorldQuaternion(new T.Quaternion()).invert(), bs = chest.getWorldScale(new T.Vector3()).x || 1, fz = m.face < 0 ? -1 : 1;
      [[bad, 0.075, 1.27, 0.12], [lan, 0.04, 1.36, 0.115]].forEach(([mesh, x, y, z]) => {
        mesh.position.copy(chest.worldToLocal(root.localToWorld(new T.Vector3(x * sc, y * sc, z * sc)))); mesh.quaternion.copy(wq); mesh.scale.setScalar(sc / bs);
        mesh.castShadow = false; mesh.userData.bp = false; chest.add(mesh);
      });
    }
    g.userData.rig = { glb: true, mixer, aw, ai, dw: m.walk.duration, di: m.idle ? m.idle.duration : 0, off: prnd() * 10, ww: 0, lastT: -1, bones: bones.map((b) => b.name) };
    g.userData.body = root; g.userData.noBp = true;
    S.people.push(g);
    return g;
  }
  const glbMat = (role, hex) => roleMat[role + hex] || (roleMat[role + hex] = std({ color: hex, roughness: 0.8, metalness: 0 }));
  const roleMat = {};
  S.camPos = new T.Vector3(0, 60, 0);
  function glbPose(r, ph, amp, t, f) {
    const dt = r.lastT < 0 ? 0.016 : Math.min(0.1, Math.max(0, t - r.lastT)); r.lastT = t;
    r.ww += ((amp > 0.05 || !r.ai ? 1 : 0) - r.ww) * (1 - Math.exp(-dt * 8));              // crossfade idle <-> walk
    if (f) { const dx = f.position.x - S.camPos.x, dz = f.position.z - S.camPos.z, dy = (f.parent ? f.parent.position.y : 0) - S.camPos.y; if (dx * dx + dz * dz + dy * dy > 2500 && r.ready) return; }   // beyond ~50 m: keep last pose
    r.ready = true;
    const u = (((ph / (Math.PI * 2)) % 1) + 1) % 1;
    r.aw.time = u * r.dw; r.aw.setEffectiveWeight(r.ww);                                      // walk cycle locked to distance travelled
    if (r.ai) { r.ai.time = (t * 0.9 + r.off) % r.di; r.ai.setEffectiveWeight(1 - r.ww); }
    r.mixer.update(0);
  }
  // legacy signature used across the build
  function figure(top, bottom, staff, fem) { return person({ staff, top: staff ? null : top, bot: staff ? null : bottom, fem }); }
  // gait: ph = phase (rad), amp 0 = standing idle, 1 = full walk. Forward = +z, left = +x.
  S.pose = function (f, ph, amp, t) {
    const r = f.userData.rig; if (!r) return;
    if (r.glb) return glbPose(r, ph, amp, t, f);
    const b = r.b, o = r.off, s = Math.sin(ph), c = Math.cos(ph), I = 1 - amp;
    const A = 0.4 * amp, sw = Math.sin(t * 0.55 + o) * I, br = Math.sin(t * 1.6 + o) * I;
    const thL = A * s, thR = -A * s;
    const kL = amp * (0.08 + 0.85 * Math.max(0, -c)), kR = amp * (0.08 + 0.85 * Math.max(0, c));
    b[B.thL].rotation.x = thL; b[B.thR].rotation.x = thR;
    b[B.shL].rotation.x = kL; b[B.shR].rotation.x = kR;
    b[B.ftL].rotation.x = -0.5 * (thL + kL); b[B.ftR].rotation.x = -0.5 * (thR + kR);
    // idle: weight shift onto one leg
    b[B.thL].rotation.z = 0.02 * sw; b[B.thR].rotation.z = 0.02 * sw;
    const hip = b[B.hips];
    hip.position.y = r.base[B.hips].y - 0.84 * (1 - Math.cos(A * Math.abs(s))) - 0.004 * sw;
    hip.position.x = 0.025 * s * amp + 0.025 * sw;
    hip.rotation.y = 0.15 * s * amp; hip.rotation.z = -0.03 * s * amp + 0.03 * sw;
    b[B.spine].rotation.y = -0.1 * s * amp; b[B.chest].rotation.y = -0.1 * s * amp + 0.1 * Math.sin(t * 0.37 + o) * I;
    b[B.chest].rotation.z = -hip.rotation.z * 0.6; b[B.chest].rotation.x = 0.012 * br;
    b[B.neck].rotation.x = 0.03 * Math.sin(2 * ph) * amp + 0.03 * br; b[B.neck].rotation.y = 0.28 * Math.sin(t * 0.4 + o) * I - b[B.chest].rotation.y * 0.5;
    // arms swing opposite the same-side leg; elbows soften
    const shop = r.bag === 2 ? 1 : 0, sling = r.bag === 1 ? 0.55 : 1;
    b[B.saL].rotation.x = -0.9 * A * s + 0.02 * br; b[B.saR].rotation.x = (0.9 * A * s) * (shop ? 0.25 : sling) - 0.02 * br;
    b[B.elL].rotation.x = -(0.12 + 0.5 * amp * Math.max(0, s)) - 0.03 * I;
    b[B.elR].rotation.x = -(0.12 + 0.5 * amp * Math.max(0, -s)) * (shop ? 0.4 : 1) - (shop ? 0.32 : 0.03 * I);
    b[B.saL].rotation.z = 0.07; b[B.saR].rotation.z = -0.07 - (r.bag === 1 ? 0.03 : 0);
    r.root.position.y = 0;
    r.root.rotation.y = Math.sin(t * 0.37 + o) * 0.05 * I;
  };

  /* ---------------- racks & garments ---------------- */
  const GARM = [0x111111, 0x1b1b1d, 0xefebe4, 0xe2dbcf, 0xb8a58a, 0x8c7b66, 0x5d6068, 0x2d3a4a, 0x3c4335, 0x9aa0a6, 0x6e5a48, 0xd7cfc2, 0x2a2622];
  // a hanging garment: shirt/tunic silhouette with drape thickness + hanger
  function garmentGeo() {
    const s = new T.Shape();
    const P = [[0, -0.055], [-0.07, -0.035], [-0.215, -0.085], [-0.245, -0.2], [-0.25, -0.56], [-0.2, -0.575], [-0.198, -0.3], [-0.2, -0.88], [-0.1, -0.905], [0, -0.9], [0.1, -0.905], [0.2, -0.88], [0.198, -0.3], [0.2, -0.575], [0.25, -0.56], [0.245, -0.2], [0.215, -0.085], [0.07, -0.035]];
    s.moveTo(P[0][0], P[0][1]); P.slice(1).forEach((p) => s.lineTo(p[0], p[1])); s.closePath();
    const body = new T.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 2, curveSegments: 2 });
    body.translate(0, 0, -0.011);
    const parts = [[body, 0xffffff, 0, 0, 0, 0, 0, 0, 1, 1, 1]];
    const bar = new T.BoxGeometry(0.2, 0.012, 0.012);
    parts.push([bar, 0x2a2a2a, -0.1, -0.055, 0, 0, 0, 0.24], [bar, 0x2a2a2a, 0.1, -0.055, 0, 0, 0, -0.24]);
    parts.push([new T.TorusGeometry(0.024, 0.0035, 6, 14, Math.PI * 1.3), 0x9a9a9a, 0, 0.0, 0, 0, 0, -0.4]);
    const g = bake(parts);
    g.rotateY(Math.PI / 2);
    // shape UVs are in metres — normalise for the fabric map
    const uv = g.attributes.uv.array; for (let i = 0; i < uv.length; i++) uv[i] *= 1.6;
    return g;
  }
  function aoPatch(parent, M, x, z, w, d, ry = 0, op) {
    const m = new T.Mesh(new T.PlaneGeometry(w, d), M.ao);
    m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(x, 0.004, z); m.userData.bp = false; m.renderOrder = 1;
    parent.add(m);
    // darker core hugging the footprint, so furniture reads as seated on the floor
    const c = new T.Mesh(new T.PlaneGeometry(Math.max(0.3, w - 0.7), Math.max(0.3, d - 0.7)), M.ao);
    c.rotation.set(-Math.PI / 2, 0, ry); c.position.set(x, 0.005, z); c.userData.bp = false; c.renderOrder = 1;
    parent.add(c); return m;
  }
  function aoStrip(parent, M, x, z, len, ry, y = 0.004, depth = 1.5) {
    // ry: direction the strip extends away from the wall
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
    const m = new T.Mesh(new T.PlaneGeometry(len, depth), M.aoLin);
    m.rotation.x = -Math.PI / 2; m.position.z = depth / 2; m.userData.bp = false; m.renderOrder = 1;
    g.add(m); return g;
  }
  function makeGarmentSystem(parent) {
    const list = []; // {pos, ry, color, rail}
    return {
      add(x, y, z, ry, col, tag, px, pz) { list.push({ x, y, z, ry, col, tag, px, pz }); },
      build() {
        const geo = garmentGeo();
        const mat = S.garmentMat || (S.garmentMat = (() => { const ft = fabricTex(); return std({ color: 0xffffff, roughness: 0.93, vertexColors: true, map: ft, bumpMap: ft, bumpScale: 0.02 }); })());
        const im = new T.InstancedMesh(geo, mat, list.length);
        im.castShadow = true; im.receiveShadow = true; im.userData.bp = false;
        const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color();
        list.forEach((g, i) => {
          e.set(0, g.ry, 0); q.setFromEuler(e);
          g.sy = 0.86 + rnd() * 0.2;
          m4.compose(new T.Vector3(g.x, g.y, g.z), q, new T.Vector3(1, g.sy, 1));
          im.setMatrixAt(i, m4);
          im.setColorAt(i, c.setHex(g.col));
          g.i = i;
        });
        parent.add(im);
        this.mesh = im; this.list = list;
        return im;
      },
    };
  }
  function rack(parent, gs, M, x, z, len, alongZ, h = 1.55, palette = GARM, tag) {
    const ry = alongZ ? 0 : Math.PI / 2, n0 = parent.children.length;
    const dx = alongZ ? 0 : len / 2, dz = alongZ ? len / 2 : 0;
    cyl(parent, 0.022, h, M.steel, x - dx, h / 2, z - dz, { cast: true });
    cyl(parent, 0.022, h, M.steel, x + dx, h / 2, z + dz, { cast: true });
    box(parent, alongZ ? 0.035 : len, 0.035, alongZ ? len : 0.035, M.steel, x, h, z, { cast: true });
    box(parent, alongZ ? 0.5 : 0.08, 0.02, alongZ ? 0.08 : 0.5, M.steel, x - dx, 0.01, z - dz);
    box(parent, alongZ ? 0.5 : 0.08, 0.02, alongZ ? 0.08 : 0.5, M.steel, x + dx, 0.01, z + dz);
    // close-shot detail: welded collar where the rail meets each upright, levelling pads under the feet
    [-1, 1].forEach((s) => {
      cyl(parent, 0.03, 0.06, M.darkSteel, x + s * dx, h - 0.005, z + s * dz, { seg: 10, bp: false });
      [-0.22, 0.22].forEach((o) => cyl(parent, 0.022, 0.012, M.black, x + s * dx + (alongZ ? o : 0), 0.006, z + s * dz + (alongZ ? 0 : o), { seg: 8, bp: false }));
    });
    aoPatch(parent, M, x, z, alongZ ? 1.0 : len + 0.5, alongZ ? len + 0.5 : 1.0);
    if (FPL) FPL.push(alongZ ? [x - 0.4, z - len / 2 - 0.1, x + 0.4, z + len / 2 + 0.1] : [x - len / 2 - 0.1, z - 0.4, x + len / 2 + 0.1, z + 0.4]);
    const n = Math.floor((len - 0.3) / 0.085);
    const base = pick(palette), alt = pick(palette);
    for (let i = 0; i < n; i++) {
      const t = -len / 2 + 0.15 + i * 0.085 + 0.009 * Math.sin(i * 2.4);
      const col = rnd() < 0.7 ? base : rnd() < 0.5 ? alt : pick(palette);
      gs.add(x + (alongZ ? 0 : t), h - 0.03, z + (alongZ ? t : 0), (alongZ ? Math.PI / 2 : 0) + (rnd() - 0.5) * 0.12, col, tag, x, z);
    }
    tagSince(parent, n0, { piv: [x, 0, z] });
  }
  // Continuous counter / table: dark recessed toe-kick, body inset 4 cm, overhanging stone top slab, bright lip.
  // Long axis along x (o.alongZ turns it 90 deg). Top surface at height h.
  function slabBox(parent, M, cx, cz, len, d, h, bodyMat, o = {}) {
    const g = new T.Group(); g.position.set(cx, 0, cz); if (o.alongZ) g.rotation.y = Math.PI / 2; g.userData.st = { piv: [cx, 0, cz] }; parent.add(g);
    const topT = 0.035, toe = 0.10, bh = h - toe - topT;
    box(g, len - 0.12, toe, d - 0.12, M.toe, 0, toe / 2, 0);
    box(g, len - 0.08, bh, d - 0.08, bodyMat, 0, toe + bh / 2, 0, { cast: true });
    const top = box(g, len, topT, d, M.stoneTop, 0, h - topT / 2, 0, { cast: true });
    const uv = top.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len, uv.getY(i) * d);
    box(g, len, 0.006, 0.014, M.edgeHi, 0, h + 0.002, d / 2 - 0.01, { bp: false });
    box(g, len, 0.006, 0.014, M.edgeHi, 0, h + 0.002, -d / 2 + 0.01, { bp: false });
    return g;
  }
  // small POS monitor on a stem, facing the staff side (-z), tilted back; returns the face plane (the engine swaps its material)
  function posScreen(parent, M, x, y, z) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.order = 'YXZ'; g.rotation.set(-0.25, Math.PI, 0); g.userData.st = { piv: [x, y, z] }; parent.add(g);
    box(g, 0.32, 0.22, 0.03, M.black, 0, 0.13, 0, { bp: false });
    box(g, 0.05, 0.1, 0.03, M.black, 0, 0.03, -0.01, { bp: false });
    const f = new T.Mesh(new T.PlaneGeometry(0.29, 0.19), M.screenOff); f.position.set(0, 0.13, 0.0165); f.userData.bp = false; f.userData.dyn = true; g.add(f);
    return f;
  }
  function table(parent, M, x, z, w = 1.9, d = 0.95, top = 'stone') {
    if (FPL) FPL.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
    const n0 = parent.children.length;
    slabBox(parent, M, x, z, w, d, 0.78, top === 'oak' ? M.oakT : M.stoneB);
    aoPatch(parent, M, x, z, w + 0.6, d + 0.6);
    const stacks = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const col = pick(GARM), hgt = 4 + ((rnd() * 4) | 0);
      const stackX = x - w / 2 + 0.3 + i * (w - 0.6) / 3, stackZ = z - d / 4 + j * d / 2;
      for (let k = 0; k < hgt; k++) {
        const offset = Math.sin(k * 1.9 + i + j);
        box(parent, 0.36 - k * 0.003, 0.035, 0.3, cmat(col, 0.95), stackX + offset * 0.007, 0.8 + k * 0.037, stackZ,
          { ry: offset * 0.025, bp: false, cast: k === hgt - 1 });
      }
      stacks.push([stackX, stackZ]);
    }
    tagSince(parent, n0, { piv: [x, 0, z] });
    return stacks;
  }
  /* Mannequins: glossy porcelain-white, faceless egg heads, no hair, stiff
     sculpted pose, mounted on a chrome rod and disc — read as fixtures. */
  const manqTorso = lathe([[0, 0], [0.15, 0], [0.128, 0.12], [0.12, 0.2], [0.145, 0.31], [0.152, 0.39], [0.158, 0.46], [0.1, 0.53], [0.045, 0.55], [0, 0.555]], 28);
  function mannequin(parent, M, x, z, ry, garment, dress) {
    const g = new T.Group(); g.position.set(x, 0.2, z); g.rotation.y = ry; g.userData.st = { piv: [x, 0, z] };
    const gl = M.manq, cloth = cmat(garment, 0.9);
    const add = (geo, mat, px, py, pz, o = {}) => { const m = new T.Mesh(geo, mat); m.position.set(px, py, pz); if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; if (o.s) m.scale.set(...o.s); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    // chrome display stand
    add(new T.CylinderGeometry(0.24, 0.25, 0.02, 32), M.steel, 0, 0.01, 0.02);
    add(new T.CylinderGeometry(0.013, 0.013, 0.55, 10), M.steel, 0.075, 0.29, 0.02);
    // glossy legs; left leg forward, right planted — a fixed display pose
    [[0.075, -0.1], [-0.075, 0.08]].forEach(([dx, rx]) => {
      add(new T.CylinderGeometry(0.07, 0.042, 0.88, 18), gl, dx, 0.5 + 0.02, Math.sin(rx) * 0.42, { rx });
      add(new T.ConeGeometry(0.04, 0.2, 12), gl, dx, 0.06, Math.sin(rx) * 0.88 + 0.07, { rx: Math.PI / 2 - 0.5 });
    });
    if (dress) add(new T.CylinderGeometry(0.15, 0.3, 0.62, 28, 1, true), cloth, 0, 0.66, 0, { s: [1, 1, 0.8] });
    else [0.075, -0.075].forEach((dx, i) => add(new T.CylinderGeometry(0.078, 0.06, 0.8, 16), cloth, dx, 0.56, i ? 0.03 : -0.04, { rx: i ? 0.08 : -0.1 }));
    add(manqTorso, cloth, 0, 0.94, 0, { s: [1, 1.05, 0.66] });
    // long neck, egg head tilted up, no features
    add(new T.CylinderGeometry(0.034, 0.042, 0.17, 16), gl, 0, 1.57, 0.01);
    add(new T.SphereGeometry(0.1, 32, 24), gl, 0, 1.74, 0.02, { rx: -0.18, s: [0.8, 1.22, 0.92] });
    // stiff arms: garment sleeve + glossy forearm, one hand on hip
    add(new T.SphereGeometry(0.05, 14, 10), cloth, 0.165, 1.43, 0);
    add(new T.CylinderGeometry(0.045, 0.038, 0.3, 14), cloth, 0.232, 1.3, 0, { rz: 0.46 });
    add(new T.SphereGeometry(0.037, 12, 8), gl, 0.298, 1.172, 0);
    add(new T.CylinderGeometry(0.034, 0.026, 0.25, 14), gl, 0.23, 1.075, 0, { rz: -0.63 });
    add(new T.SphereGeometry(0.03, 12, 8), gl, 0.165, 0.985, 0, { s: [1.3, 0.7, 1.2] });
    add(new T.CylinderGeometry(0.045, 0.038, 0.32, 14), cloth, -0.185, 1.32, 0, { rz: -0.1 });
    add(new T.CylinderGeometry(0.033, 0.024, 0.3, 14), gl, -0.205, 1.03, 0.02, { rz: -0.06 });
    add(new T.SphereGeometry(0.03, 12, 8), gl, -0.21, 0.86, 0.02, { s: [0.6, 1.5, 0.9] });
    parent.add(g); return g;
  }

  /* ---------------- façade: glazing along the traced frontage polyline ---------------- */
  function facade(parent, M, h, door) {
    for (let i = 0; i < FR.length - 1; i++) {
      const a = FR[i], b = FR[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, ry = Math.atan2(-dz, dx);
      const ux = dx / len, uz = dz / len, nx = uz, nz = -ux;          // n = outward (mall side)
      box(parent, 0.09, h, 0.14, M.darkSteel, a[0], h / 2, a[1], { ry }).userData.st = { cat: 'frame' };
      const n0 = parent.children.length;
      if (door && i === PLAN.doorSeg) {
        // entrance portal (INFERRED position)
        box(parent, len, 0.32, 0.22, M.darkSteel, mx, 3.0, mz, { ry });
        plane(parent, len, h - 3.16, M.glass, mx, 3.16 + (h - 3.16) / 2, mz, ry, { bp: true });
        // sliding leaves parked open, set just inside
        [-1, 1].forEach((s) => plane(parent, 1.1, 2.84, M.glass, mx + ux * 1.35 * s - nx * 0.25, 1.42, mz + uz * 1.35 * s - nz * 0.25, ry, { bp: true }));
      } else {
        plane(parent, len, h, M.glass, mx, h / 2, mz, ry, { bp: true });
        box(parent, len, 0.12, 0.05, M.darkSteel, mx, 0.06, mz, { ry });
      }
      tagSince(parent, n0, { cat: 'pane', ord: i / (FR.length - 2), piv: [mx, 0, mz] });     // panes grow in one by one along the frontage
    }
    const e = FR[FR.length - 1];
    box(parent, 0.09, h, 0.14, M.darkSteel, e[0], h / 2, e[1]).userData.st = { cat: 'frame' };
  }

  /* ---------------- signage drawers ---------------- */
  function zaraLogoTex(color, bg) {
    return textTex(2048, 640, (g, w, h) => {
      if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
      g.fillStyle = color;
      g.font = '400 560px "Bodoni Moda", "Didot", "Bodoni MT", Georgia, serif';
      g.textBaseline = 'alphabetic';
      const letters = ['Z', 'A', 'R', 'A'];
      const widths = letters.map((l) => g.measureText(l).width);
      const overlap = [0, -0.12, -0.08, -0.14];
      let total = 0; widths.forEach((wd, i) => (total += wd + overlap[i] * wd));
      let x = (w - total) / 2;
      letters.forEach((l, i) => { x += overlap[i] * widths[i]; g.fillText(l, x, h * 0.84); x += widths[i]; });
    });
  }
  function letteringTex(lines, opt = {}) {
    const w = opt.w || 1024, h = opt.h || 512;
    return textTex(w, h, (g) => {
      if (opt.bg) { g.fillStyle = opt.bg; g.fillRect(0, 0, w, h); }
      lines.forEach((L) => {
        g.font = L.f; g.textAlign = L.a || 'left'; g.textBaseline = 'middle';
        if (opt.shadow) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillText(L.t, L.x + 3, L.y + 5); }
        g.fillStyle = L.c || opt.color || '#555';
        g.fillText(L.t, L.x, L.y);
      });
    });
  }
  /* The posted sign (Exhibit C), redrawn from the same traced PLAN data the model uses, so the board in the scene
     and the shell agree: outline, curved frontage, dashed void edge, circular stair, fitting-room cells, bay lines,
     staircase block, exit arrows toward the west end, "YOU ARE HERE" on the frontage. Schematic: not a copy of the
     sign's linework, and no scale (Exhibit C has none). */
  function evacTex() {
    for (let i = 0; i < 104; i++) rnd();               // keep the main random stream aligned with earlier builds
    return textTex(1024, 1440, (g, w, h) => {
      g.fillStyle = '#e3eed6'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#1d3a26'; g.lineWidth = 9; g.strokeRect(44, 44, w - 88, h - 88);
      g.lineWidth = 3; g.strokeRect(62, 62, w - 124, h - 124);
      g.fillStyle = '#1d2a20'; g.font = '800 46px Arial'; g.textAlign = 'center'; g.fillText('EMERGENCY EVACUATION PLAN', w / 2, 150);
      g.fillRect(150, 162, w - 300, 4);
      // red instruction panel (top left) and fire-equipment legend (top right), as on the sign
      g.strokeStyle = '#1d2a20'; g.lineWidth = 3; g.strokeRect(230, 196, 440, 92);
      g.fillStyle = '#c2342b'; g.font = '700 19px Arial'; g.textAlign = 'left';
      g.fillText('IN CASE OF FIRE USE STAIRCASE', 296, 232); g.fillText('DO NOT USE ELEVATOR / LIFT', 296, 262);
      g.fillStyle = '#c2342b'; g.fillRect(242, 210, 40, 64);
      g.fillStyle = '#c2342b'; g.fillRect(690, 196, 250, 26); g.fillStyle = '#fff'; g.font = '700 16px Arial'; g.textAlign = 'center'; g.fillText('LEGENDS', 815, 215);
      g.fillStyle = '#f6f6f2'; g.fillRect(690, 222, 250, 160);
      for (let r = 0; r < 8; r++) {
        g.fillStyle = '#2a2a2a'; g.fillRect(700, 236 + r * 19, 120 + (r * 37) % 60, 5);
        g.fillStyle = r === 0 ? '#c2342b' : r < 6 ? '#b8322a' : '#1d6b3a'; g.fillRect(900, 231 + r * 19, 22, 12);
      }
      g.strokeStyle = '#1d2a20'; g.lineWidth = 1.5; g.strokeRect(690, 196, 250, 186);
      // plan: plan-image px -> canvas px (uniform, no scale implied)
      const X0 = 45, Y0 = 20, s = 620 / 905, ox = 300, oy = 430;
      const P = (p) => [ox + (p[0] - X0) * s, oy + (p[1] - Y0) * s];
      const Pm = (m) => P([m[0] / PLAN.K + PLAN.ox, m[1] / PLAN.K + PLAN.oz]);          // model metres -> canvas
      const poly = (pts, close) => { g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); if (close) g.closePath(); };
      const outline = [...PLAN.east, ...PLAN.front.slice(1), ...PLAN.west].map(P);
      g.fillStyle = '#eef4e6'; poly(outline, true); g.fill();
      // bay lines and fixture blocks, faint
      g.strokeStyle = 'rgba(44,58,48,.35)'; g.lineWidth = 1.2;
      [600, 810].forEach((x) => { const a = P([x, 40]), b = P([x, 900]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); });
      [250, 500].forEach((y) => { const a = P([400, y]), b = P([930, y]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); });
      g.strokeStyle = 'rgba(44,58,48,.55)';
      for (let k = 0; k < 40; k++) { const p = [430 + drnd() * 480, 80 + drnd() * 760], m = px(p), rw = 10 + drnd() * 22, rh = 6 + drnd() * 12; if (!inPolyM(m[0], m[1], 1.2)) continue; const q = P(p); g.strokeRect(q[0], q[1], rw, rh); }
      // fitting-room cells (two columns) and the long counter
      const c = PLAN.cells; g.strokeStyle = '#2c3a30'; g.lineWidth = 1.4;
      c.x.forEach(([x0, x1]) => { for (let y = c.y0; y < c.y1; y += c.pitch) { const a = P([x0, y]), b = P([x1, y + c.pitch]); g.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); } });
      { const a = P([640, 115]), b = P([780, 140]); g.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
      // staircase block (outside the store) with treads
      { const b = PLAN.block, a = P([b[0], b[1]]), e = P([b[2], b[3]]); g.strokeStyle = '#2c3a30'; g.lineWidth = 1.6; g.strokeRect(a[0], a[1], e[0] - a[0], e[1] - a[1]);
        for (let y = a[1] + 30; y < e[1] - 10; y += 7) { g.beginPath(); g.moveTo(a[0] + 40, y); g.lineTo(a[0] + 70, y); g.stroke(); }
        g.fillStyle = '#2c3a30'; g.font = '700 11px Arial'; g.textAlign = 'center'; g.fillText('STAIRCASE', (a[0] + e[0]) / 2 + 20, e[1] - 22); g.fillText('BLOCK', (a[0] + e[0]) / 2 + 20, e[1] - 10); }
      // outline walls, heavy
      g.strokeStyle = '#1f2c22'; g.lineWidth = 4; poly(outline, true); g.stroke();
      // circular stair at the east end of the frontage
      { const cc = Pm(SC), r = STAIR_R / PLAN.K * s; g.lineWidth = 1.6; g.beginPath(); g.arc(cc[0], cc[1], r, 0, 7); g.stroke(); g.beginPath(); g.arc(cc[0], cc[1], r * 0.25, 0, 7); g.stroke();
        for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; g.beginPath(); g.moveTo(cc[0] + r * 0.25 * Math.cos(a), cc[1] + r * 0.25 * Math.sin(a)); g.lineTo(cc[0] + r * Math.cos(a), cc[1] + r * Math.sin(a)); g.stroke(); } }
      // dashed void / gallery edge outside the curved frontage
      g.setLineDash([10, 7]); g.lineWidth = 1.6; poly(FCURVE.map((p) => Pm(inward(p, PLAN.corridorW['1']))).filter((q) => q[0] > 70 && q[0] < w - 70 && q[1] < 1290), false); g.stroke(); g.setLineDash([]);
      // green exit arrows along the inside of the frontage toward the west end
      g.fillStyle = '#2f8a46';
      for (let i = 1; i < FW.length - 1; i++) {
        const a = Pm(inward(FW[i], -1.4)), b = Pm(inward(FW[i - 1], -1.4)), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        g.save(); g.translate(a[0], a[1]); g.rotate(ang); g.beginPath(); g.moveTo(10, 0); g.lineTo(-2, -7); g.lineTo(-2, -3); g.lineTo(-12, -3); g.lineTo(-12, 3); g.lineTo(-2, 3); g.lineTo(-2, 7); g.closePath(); g.fill(); g.restore();
      }
      // fire equipment markers (red squares), positions schematic
      g.fillStyle = '#c2342b';
      [[400, 120], [560, 230], [700, 160], [905, 300], [905, 620], [470, 560], [640, 480], [760, 820], [200, 520]].forEach((p) => { const q = P(p); g.fillRect(q[0] - 5, q[1] - 5, 10, 10); });
      // EXIT at the west end, with a leader line
      { const q = P([45, 600]); g.strokeStyle = '#1d2a20'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(130, 1060); g.stroke();
        g.fillStyle = '#1d6b3a'; g.fillRect(80, 1062, 160, 58); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(86, 1068, 148, 46); g.fillStyle = '#fff'; g.font = '700 36px Arial'; g.textAlign = 'center'; g.fillText('EXIT', 160, 1104); }
      // YOU ARE HERE: red dot on the frontage + callout
      { const q = Pm(HERE); g.fillStyle = '#c2342b'; g.beginPath(); g.arc(q[0], q[1], 9, 0, 7); g.fill();
        g.beginPath(); g.moveTo(q[0] - 3, q[1] + 6); g.lineTo(q[0] - 40, q[1] + 150); g.lineTo(q[0] - 20, q[1] + 150); g.closePath(); g.fill();
        g.beginPath(); g.ellipse(q[0] - 30, q[1] + 185, 92, 42, 0, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.font = '700 22px Arial'; g.textAlign = 'center'; g.fillText('YOU ARE', q[0] - 30, q[1] + 180); g.fillText('HERE', q[0] - 30, q[1] + 205); }
      g.fillStyle = '#1d2a20'; g.font = '800 46px Arial'; g.textAlign = 'center'; g.fillText('EMERGENCY ROUTE', w / 2, h - 110);
    });
  }
  function posterTex() {
    return textTex(512, 768, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a1a12'); gr.addColorStop(1, '#4a2a16');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#d9a441'; g.lineWidth = 10; g.strokeRect(24, 24, w - 48, h - 48);
      for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? '#e08a2a' : '#f2c14e'; g.beginPath(); g.arc(48 + i * 24.5, 52, 10, 0, 7); g.fill(); }
      // diya
      g.fillStyle = '#c5732b'; g.beginPath(); g.ellipse(w / 2, 470, 90, 34, 0, 0, Math.PI); g.fill();
      const fl = g.createRadialGradient(w / 2, 395, 4, w / 2, 395, 80); fl.addColorStop(0, 'rgba(255,230,160,1)'); fl.addColorStop(1, 'rgba(255,170,60,0)');
      g.fillStyle = fl; g.beginPath(); g.arc(w / 2, 395, 80, 0, 7); g.fill();
      g.fillStyle = '#fff3d6'; g.beginPath(); g.ellipse(w / 2, 420, 14, 34, 0, 0, 7); g.fill();
      g.fillStyle = '#f6e7c8'; g.textAlign = 'center';
      g.font = 'italic 400 62px "Bodoni Moda", Georgia, serif'; g.fillText('Happy', w / 2, 200); g.fillText('Diwali', w / 2, 270);
      g.font = '400 26px "Bodoni Moda", Georgia, serif'; g.fillText('Z A R A', w / 2, 640);
    });
  }

  /* =====================================================================
     BUILD
     ===================================================================== */
  S.build = function (renderer) {
    const scene = new T.Scene();
    /* ---- per-level reflection environments (PMREM): a box room whose ceiling carries emissive
       fixtures laid out like the photos. The floor mirrors these. Colour temperature is INFERRED
       from the photos: level 0 neutral ~4500 K, level 1 warmer ~3300 K (oak), level -1 neutral. */
    const pm = new T.PMREMGenerator(renderer);
    function mkEnv(o) {
      const env = new T.Scene(), col = (c, k) => new T.Color(c).multiplyScalar(k);
      const room = new T.Mesh(new T.BoxGeometry(40, 4.6, 52), new T.MeshBasicMaterial({ color: col(o.wall, o.wallK), side: T.BackSide })); room.position.set(0, 0.8, -6); env.add(room);
      const fl = new T.Mesh(new T.PlaneGeometry(40, 52), new T.MeshBasicMaterial({ color: col(o.floor, 0.7) })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -1.49, -6); env.add(fl);
      const g = o.kind === 'strip' ? new T.PlaneGeometry(1.25, 0.32) : new T.CircleGeometry(0.3, 16); g.rotateX(Math.PI / 2);
      const pts = []; const sx = o.kind === 'strip' ? 3.6 : 3, sz = o.kind === 'strip' ? 3.4 : 3;
      for (let x = -18; x <= 18; x += sx) for (let z = -30; z <= 18; z += sz) pts.push([x, z]);
      const im = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: col(o.panel, o.panelK) }), pts.length);
      const m4 = new T.Matrix4(); pts.forEach((p, i) => { m4.makeTranslation(p[0], 3.08, p[1]); im.setMatrixAt(i, m4); }); env.add(im);
      const t = pm.fromScene(env, 0.02).texture;
      env.traverse((q) => { if (q.geometry) q.geometry.dispose(); if (q.material) q.material.dispose(); });
      return t;
    }
    const E0 = mkEnv({ wall: 0xd8d8d6, wallK: 0.85, floor: 0xd0d0cc, panel: 0xfff1e6, panelK: 26, kind: 'disc' });
    const E1 = mkEnv({ wall: 0xb07a43, wallK: 0.8, floor: 0xcfc8bc, panel: 0xffd8ae, panelK: 18, kind: 'strip' });
    S.envs = { E0, E1 };
    const phy = (p) => reg(new T.MeshPhysicalMaterial(p), p);
    const flr = (env, col, ei) => phy({ map: terrazzo(), color: col, roughness: 0.3, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.12, envMap: env, envMapIntensity: ei });
    const M = {
      floor: flr(E0, 0xcfcfcd, 0.45),                              // level 0: pale large-format tile, neutral reflections
      floor1: flr(E1, 0xcbc4b8, 0.45),                             // level 1: lighter tile, warm reflections
      floorB: flr(E0, 0xcdcdcb, 0.45),                             // level -1: finish UNVERIFIED
      wallP: std({ map: panels(24, 1), color: 0xe4e4e4, roughness: 0.9 }),
      wallPs: std({ map: panels(18, 1), color: 0xe4e4e4, roughness: 0.9 }),
      wall: std({ color: 0xe2e0dc, roughness: 0.92 }),
      wallB: std({ color: 0xe6e4e0, roughness: 0.95 }),          // level -1: neutral pale, finish UNVERIFIED
      ceil: std({ color: 0xe0dedb, roughness: 1, side: T.DoubleSide, emissive: 0x7a7872, emissiveIntensity: 0 }),
      oakW: std({ map: oak(9, 1, true), roughness: 0.62 }),
      oakWs: std({ map: oak(7, 1, true), roughness: 0.62 }),
      oakC: std({ map: oak(12, 9), roughness: 0.7, side: T.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 }),
      oakT: std({ map: oak(1, 1), roughness: 0.55 }),
      steel: std({ color: 0xc9ccd0, metalness: 1, roughness: 0.26 }),
      darkSteel: std({ color: 0x7b7f84, metalness: 1, roughness: 0.34 }),
      glass: std({ color: 0x9fb0b8, metalness: 0.85, roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide }),
      stone: std({ color: 0xe9e6e1, roughness: 0.55 }),
      fascia: std({ color: 0x19191a, roughness: 0.56 }),
      black: std({ color: 0x121212, roughness: 0.55 }),
      rope: std({ color: 0x151515, roughness: 0.6 }),
      corridor: flr(E0, 0xd7d2ca, 0.28),
      mall: std({ color: 0xaaa6a0, roughness: 0.8, envMapIntensity: 0.15 }),
      unit: std({ color: 0x77736e, roughness: 0.85, envMapIntensity: 0.15 }),
      manq: std({ color: 0xf6f4f0, roughness: 0.12, metalness: 0.0, envMapIntensity: 1.35 }),
      ao: bas({ color: 0x000000, map: aoRectTex(), transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      aoLin: bas({ color: 0x000000, map: aoLinTex(), transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      screenOff: std({ color: 0x0d0f12, roughness: 0.2, metalness: 0.5 }),
      screenOn: bas({ color: 0x2c3d4f }),                      // dim cool glow, tone-mapped (no blow-out)
      screenSC: bas({ color: 0x607a92 }),
      stoneTop: std({ map: stoneTex(), color: 0xf4f2ee, roughness: 0.36 }),
      stoneB: std({ color: 0xdcd9d3, roughness: 0.6 }),
      toe: std({ color: 0x1b1b1c, roughness: 0.7 }),
      edgeHi: std({ color: 0xfbfaf8, roughness: 0.3 }),
      curtain: std({ color: 0xcdbfa9, roughness: 1, side: T.DoubleSide }),
      red: std({ color: 0xb3221c, roughness: 0.35 }),
      light: bas({ color: 0xffffff }),
      warmLight: bas({ color: 0xfff1dc }),
      prp: bas({ color: 0xd9bf98 }),
      court: std({ color: 0x85817b, roughness: 1, envMapIntensity: 0.05 }),
      // fidelity pass (Dec 2026): brushed stainless for self-checkout (E/F), a matt plinth top that does not blow out under
      // the spots, a flat black stanchion belt (B), and a pale wall-bay finish (R2/R5)
      brushed: std({ map: brushedTex(), color: 0xd2d4d6, metalness: 0.85, roughness: 0.36, envMapIntensity: 0.7 }),
      plinth: std({ color: 0xd8d5cf, roughness: 0.62 }),
      belt: std({ color: 0x111111, roughness: 0.75, side: T.DoubleSide }),
      bay: std({ color: 0xe9e7e2, roughness: 0.8 }),
    };
    // close-shot surface depth: tile joints and speckle as a faint bump on the floors
    [M.floor, M.floor1, M.floorB].forEach((m) => { m.bumpMap = m.map; m.bumpScale = 0.012; });
    M.oakC.emissiveMap = M.oakC.map;
    S.emis = [{ m: M.ceil, k: 0.55, lvl: 1 }, { m: M.oakC, k: 0.3, lvl: 2 }];     // ceilings glow with the fixtures (scaled by P.lights)
    S.glow = [];                                                  // additive light decals, faded by engine: opacity = k * lights * solid
    const glowMat = (kind, tint, k, lvl) => { const m = bas({ map: glowTex(kind), color: tint, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }); m.userData.skip = true; S.glow.push({ m, k, lvl }); return m; };
    M.unitGlow = bas({ color: 0x3a2a1a });
    M.unitFascia = std({ color: 0x2f2b27, roughness: 0.8 });
    S.M = M;

    const root = new T.Group(); scene.add(root);
    const FB = new T.Group(), F0 = new T.Group(), F1 = new T.Group(), ROOF = new T.Group(), OUT = new T.Group();
    const OB = new T.Group(), O0 = new T.Group(), O1 = new T.Group();
    root.add(FB, F0, F1, OUT); OUT.add(OB, O0, O1); F1.add(ROOF);
    S.FB = FB; S.F0 = F0; S.F1 = F1; S.ROOF = ROOF; S.OUT = OUT; S.OL = { '-1': OB, '0': O0, '1': O1 };
    const gsB = makeGarmentSystem(FB), gs0 = makeGarmentSystem(F0), gs1 = makeGarmentSystem(F1);
    const CX = 5.5;                                   // centre of the level-0/1 back-wall zone (illustrative)
    const H = PLAN.H.clear, FLOOR = PLAN.H.floor;
    // fixture footprints per level: [xmin, zmin, xmax, zmax] in level-local metres (people are kept clear of them)
    const FP = { '-1': [], '0': [], '1': [] }; S.FP = FP;

    /* ---------- shared shell pieces ---------- */
    const WALLS = [];
    const addRun = (arr) => { for (let i = 0; i < arr.length - 1; i++) WALLS.push([px(arr[i]), px(arr[i + 1])]); };
    addRun(PLAN.east); addRun(PLAN.west); WALLS.push([px(PLAN.west[PLAN.west.length - 1]), px(PLAN.east[0])]);
    // sc = additive scallop material: light pools from recessed downlights washing the wall (positions ILLUSTRATIVE)
    function walls(G, mat, sc) {
      WALLS.forEach(([a, b]) => {
        const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        let nx = dz / len, nz = -dx / len;
        if (!inPoly(mx + nx * 0.6, mz + nz * 0.6)) { nx = -nx; nz = -nz; }
        box(G, len + 0.3, H, 0.3, mat, mx, H / 2, mz, { ry: Math.atan2(-dz, dx) }).userData.st = { cat: 'wall' };
        const n0 = G.children.length;
        aoStrip(G, M, mx + nx * 0.15, mz + nz * 0.15, len, Math.atan2(nx, nz));
        if (sc && len > 1.8) {
          const n = Math.max(1, Math.round(len / 2.8)), ux = dx / len, uz = dz / len;
          for (let i = 0; i < n; i++) {
            const t = (i + 0.5) * len / n;
            plane(G, 1.9, 2.5, sc, a[0] + ux * t + nx * 0.158, 4.58 - 1.25, a[1] + uz * t + nz * 0.158, Math.atan2(nx, nz));
          }
        }
        tagSince(G, n0, { cat: 'wallx' });
      });
    }
    // circular stair (INFERRED): one continuous helix, a0 = start angle (deg, x = cos, z = sin)
    function stair(G, a0) {
      const st = PLAN.stair, n = st.treads, turn = st.turn * Math.PI / 180, a0r = a0 * Math.PI / 180, rise = FLOOR / n;
      const da = turn / (n - 1) + 0.03;
      for (let i = 1; i <= n; i++) {
        const a = a0r + turn * (i - 1) / (n - 1), sh = new T.Shape(), seg = 3;
        for (let k = 0; k <= seg; k++) { const t = a - da / 2 + da * k / seg, x = STAIR_R * Math.cos(t), z = STAIR_R * Math.sin(t); k ? sh.lineTo(x, -z) : sh.moveTo(x, -z); }
        for (let k = seg; k >= 0; k--) { const t = a - da / 2 + da * k / seg; sh.lineTo(st.col * Math.cos(t), -st.col * Math.sin(t)); }
        const g = new T.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false });
        g.rotateX(-Math.PI / 2);
        const m = new T.Mesh(g, M.stone); m.position.set(SC[0], i * rise - 0.16, SC[1]); m.castShadow = true; m.receiveShadow = true; m.userData.st = { cat: 'stair', ord: (i - 1) / (n - 1), piv: [SC[0], i * rise - 0.16, SC[1]] }; G.add(m);
      }
      cyl(G, st.col, FLOOR, M.stone, SC[0], FLOOR / 2, SC[1], { seg: 24 }).userData.st = { cat: 'frame' };
      const pts = [];
      for (let i = 0; i <= 90; i++) { const u = i / 90, a = a0r + turn * u; pts.push(new T.Vector3(SC[0] + (STAIR_R - 0.05) * Math.cos(a), rise + u * (FLOOR - rise) + 0.95, SC[1] + (STAIR_R - 0.05) * Math.sin(a))); }
      const rail = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 120, 0.022, 6), M.steel); rail.userData.bp = false; rail.castShadow = true; rail.userData.st = { cat: 'rail' }; G.add(rail);
    }
    // glass balustrade around the stair opening with a gap where the stair lands (gap centre in deg)
    function holeRail(G, gap) {
      const half = 17, rr = HOLE_R - 0.02;
      const gl = new T.Mesh(new T.CylinderGeometry(rr, rr, 1.05, 48, 1, true, (90 - gap + half) * Math.PI / 180, (360 - 2 * half) * Math.PI / 180), M.glass);
      gl.position.set(SC[0], 0.53, SC[1]); gl.userData.bp = false; gl.userData.st = { cat: 'rail' }; G.add(gl);
      const pts = [];
      for (let i = 0; i <= 40; i++) { const a = (gap + half + (360 - 2 * half) * i / 40) * Math.PI / 180; pts.push(new T.Vector3(SC[0] + rr * Math.cos(a), 1.08, SC[1] + rr * Math.sin(a))); }
      const r = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, 0.025, 6), M.steel); r.userData.bp = false; r.userData.st = { cat: 'rail' }; G.add(r);
    }
    function downlights(G) {
      const dl = [];
      for (let x = -16.5; x <= 17.5; x += 3) for (let z = -24; z <= 12; z += 3) {
        if (!inPolyM(x, z, 0.9) || Math.hypot(x - SC[0], z - SC[1]) < HOLE_R + 0.7) continue;
        dl.push([x, z]);
      }
      const dlGeo = new T.CircleGeometry(0.18, 24); dlGeo.rotateX(Math.PI / 2);
      const trGeo = new T.RingGeometry(0.18, 0.235, 24); trGeo.rotateX(Math.PI / 2);
      const trm = new T.InstancedMesh(trGeo, bas({ color: 0x4d4b48 }), dl.length); trm.userData.bp = false;
      const dlMat = reg(new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), {});
      const dlm = new T.InstancedMesh(dlGeo, dlMat, dl.length); dlm.userData.bp = false;
      const hg = new T.PlaneGeometry(1.9, 1.9); hg.rotateX(Math.PI / 2);
      const hm = new T.InstancedMesh(hg, reg(new T.MeshBasicMaterial({ map: glowTex(), color: 0xfff1e6, transparent: true, opacity: 0.62, blending: T.AdditiveBlending, depthWrite: false }), { opacity: 0.62, transparent: true }), dl.length);
      hm.userData.bp = false; hm.renderOrder = 2;
      const m4 = new T.Matrix4(), blk = new T.Color(0x000000);
      dl.forEach((p, i) => { m4.makeTranslation(p[0], 4.565, p[1]); dlm.setMatrixAt(i, m4); dlm.setColorAt(i, new T.Color(0x222222)); m4.makeTranslation(p[0], 4.566, p[1]); trm.setMatrixAt(i, m4); m4.makeTranslation(p[0], 4.55, p[1]); hm.setMatrixAt(i, m4); hm.setColorAt(i, blk); });
      G.add(dlm, hm, trm);
      return { mesh: dlm, halo: hm, trim: trm, n: dl.length, pts: dl, th: dl.map(() => rnd() * 0.85), sw: dl.map((p) => dnC(p[0], p[1])) };      // th: dimmed-scene scatter (seeded draw kept), sw: build sweep from the corner
    }
    function liftUnit(parent) {         // position ILLUSTRATIVE: on the back wall of the left wing
      const z = -13.0, n0 = parent.children.length;
      FPL.push([-16.2, -13.2, -13.8, -12.8]);
      box(parent, 2.3, 2.75, 0.08, M.darkSteel, -15, 1.375, z);
      box(parent, 0.79, 2.45, 0.04, M.steel, -15.4, 1.225, z + 0.06, { cast: true });
      box(parent, 0.79, 2.45, 0.04, M.steel, -14.6, 1.225, z + 0.06, { cast: true });
      box(parent, 0.08, 0.3, 0.03, M.steel, -13.7, 1.15, z + 0.02);
      tagSince(parent, n0, { cat: 'frame', piv: [-15, 0, z] });
    }
    const labelTex = (t, w = 1024, h = 128, f = '500 44px "JetBrains Mono", monospace', c = '#b8c4cc') => letteringTex([{ t, f, x: w / 2, y: h / 2, a: 'center', c }], { w, h });

    /* ---------- surroundings (OUT): per level ---------- */
    const unitLabelMat = bas({ map: labelTex('NEIGHBOURING UNIT · tenant unverified'), transparent: true });
    const blockLabelMat = bas({ map: labelTex('STAIRCASE BLOCK', 1024, 128, '500 56px "JetBrains Mono", monospace', '#c4ced5'), transparent: true });
    const bohLabelMat = bas({ map: labelTex('BACK-OF-HOUSE · SERVICE STRIP · inferred (Exhibit C)', 1024, 128, '500 30px "JetBrains Mono", monospace', '#3d4247'), transparent: true, depthWrite: false });
    const ringMat = new T.LineBasicMaterial({ color: 0xc8c8c8, transparent: true, opacity: 0, depthWrite: false });
    S.ringMat = ringMat;
    const boundaryMat = new T.MeshBasicMaterial({ color: 0x242424, side: T.DoubleSide, transparent: true, opacity: 0, depthWrite: false });
    S.boundaryMat = boundaryMat;
    const mallPracticals = std({ color: 0xeee9e0, emissive: 0xeef3ff, emissiveIntensity: 0, roughness: 0.65, side: T.DoubleSide });
    S.mallPracticals = mallPracticals;
    function surroundings(G, lvl) {
      const cy = PLAN.corridorY[lvl], w = PLAN.corridorW[lvl];
      const cs = slab(corridorShape(w), 0.25, [M.corridor, M.mall]); cs.position.y = cy; cs.receiveShadow = true; cs.userData.st = { cat: 'out', ord: 0, piv: [0, cy - 1.75, 0] }; G.add(cs);
      if (lvl === 0) {                                    // mall court floor (UNKNOWN extent), clipped at the 50 m ring
        // R1 (2018): dark inlay and a curved overhead ring follow the frontage.
        // The band widths, height and lighting positions are illustrative.
        const mallStart = G.children.length;
        G.add(flat(corridorShape(1.08, 0.94), M.black, cy + 0.008));
        G.add(flat(corridorShape(1.44, 1.39), M.black, cy + 0.008));
        const soffit = slab(corridorShape(1.6, 0.9), 0.16, M.stone);
        soffit.position.y = cy + H - 0.12;
        soffit.userData.bp = false;
        G.add(soffit);
        G.add(flat(corridorShape(1.35, 1.28), mallPracticals, soffit.position.y - 0.162));
        tagSince(G, mallStart, { cat: 'out', piv: [0, cy, 0] });
        const courtY = cy - 0.06, segments = 180;
        const d = new T.Mesh(new T.CircleGeometry(PLAN.ringR, segments).rotateX(-Math.PI / 2), M.court); d.position.y = courtY; d.receiveShadow = true; d.userData.bp = false; d.userData.st = { cat: 'court', piv: [0, courtY, 1] }; G.add(d);
        // Draw a single radius outline on the court plane. Rings on the other
        // floors project to different screen positions in the oblique view.
        const points = [], ringY = courtY + 0.005, inset = 1 - 0.28 / PLAN.ringR;
        for (let k = 0; k < segments; k++) {
          const a = k * 2 * Math.PI / segments, b = (k + 1) * 2 * Math.PI / segments;
          const x = PLAN.ringR * Math.cos(a), z = -PLAN.ringR * Math.sin(a);
          const endX = x + 0.6 * (PLAN.ringR * Math.cos(b) - x);
          const endZ = z + 0.6 * (-PLAN.ringR * Math.sin(b) - z);
          points.push(x, ringY, z, endX, ringY, endZ, x * inset, ringY, z * inset,
            endX, ringY, endZ, endX * inset, ringY, endZ * inset, x * inset, ringY, z * inset);
        }
        const ringGeo = new T.BufferGeometry();
        ringGeo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
        const boundary = new T.Mesh(ringGeo, boundaryMat);
        boundary.userData.bp = false;
        boundary.userData.st = d.userData.st;
        G.add(boundary);
        // provisional reference point marker
        const n0 = G.children.length;
        cyl(G, 0.025, 2.4, M.prp, 0, 1.2, 0, { bp: false, seg: 8 });
        const ball = new T.Mesh(new T.SphereGeometry(0.1, 14, 10), M.prp); ball.position.set(0, 2.45, 0); ball.userData.bp = false; G.add(ball);
        const disc = new T.Mesh(new T.RingGeometry(0.18, 0.24, 32), M.prp); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.02; disc.userData.bp = false; G.add(disc);
        tagSince(G, n0, { cat: 'prp', piv: [0, 0, 0] });
      }
      // anonymous neighbouring units (positions ILLUSTRATIVE, tenants UNKNOWN)
      PLAN.units.forEach((deg) => {
        const a = deg * Math.PI / 180, r = CR + 6.5, ux = CC[0] + r * Math.cos(a), uz = CC[1] + r * Math.sin(a);
        if (Math.hypot(ux, uz) > PLAN.ringR + 2) return;
        const ug = new T.Group(); ug.position.set(ux, cy, uz); ug.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); ug.userData.st = { cat: 'out', piv: [ux, cy, uz] }; G.add(ug);
        box(ug, 9, H, 12, M.unit, 0, H / 2, 0, { bp: true });
        plane(ug, 7, 3.0, M.unitGlow, 0, 1.55, 6.02, 0, { bp: false });
        plane(ug, 7, 3.0, M.glass, 0, 1.55, 6.03, 0, { bp: false });
        plane(ug, 7, 0.08, M.warmLight, 0, 3.3, 6.04, 0);
        box(ug, 7.2, 0.85, 0.12, M.unitFascia, 0, 3.9, 6.06, { bp: false });                // fascia plate on the shopfront, facing the corridor
        plane(ug, 4.8, 0.6, unitLabelMat, 0, 3.9, 6.125, 0);
        // Generic facade divisions only: neighbour identity and actual fit-out are unknown.
        [-3.45, 0, 3.45].forEach((x) => box(ug, 0.08, 3.1, 0.09, M.steel, x, 1.55, 6.13, { bp: false }));
        box(ug, 7, 0.08, 0.09, M.steel, 0, 0.08, 6.13, { bp: false });
        // Shallow stone surrounds give the placeholder frontage some depth without modelling a tenant interior.
        [-3.73, 3.73].forEach((x) => box(ug, 0.29, 3.48, 0.34, M.stone, x, 1.74, 6.11, { bp: false }));
        box(ug, 7.75, 0.16, 0.36, M.stone, 0, 3.43, 6.11, { bp: false });
        box(ug, 7.15, 0.1, 0.26, M.darkSteel, 0, 0.06, 6.16, { bp: false });
      });
      // mall staircase block, outside the store (INFERRED)
      const b = PLAN.block, p0 = px([b[0], b[1]]), p1 = px([b[2], b[3]]), nb = G.children.length;
      box(G, p1[0] - p0[0], H, p1[1] - p0[1], M.unit, (p0[0] + p1[0]) / 2, cy + H / 2, (p0[1] + p1[1]) / 2, { bp: true });
      plane(G, 6, 0.75, blockLabelMat, (p0[0] + p1[0]) / 2, cy + 2.3, p1[1] + 0.03, 0);
      tagSince(G, nb, { cat: 'out', piv: [(p0[0] + p1[0]) / 2, cy, (p0[1] + p1[1]) / 2] });
      /* back-of-house / service strip behind the rear wall: Exhibit C shows a corridor band along the top (rear) of the
         unit. INFERRED topology only; its depth, doors and use are UNKNOWN, so it is an empty grey band with a label. */
      {
        const nr = G.children.length, zR0 = px([0, 35])[1] - 0.16, zL0 = px([0, 45])[1] - 0.16, dep = 2.4;
        const xa = px([395, 0])[0], xb = px([560, 0])[0], xc = px([820, 0])[0];
        [[xa, xb, zL0], [xb, xc, zR0]].forEach(([x0, x1, z1]) => box(G, x1 - x0, 0.25, dep, M.mall, (x0 + x1) / 2, -0.125, z1 - dep / 2, { bp: true }));
        box(G, xc - xa + 0.3, H, 0.2, M.unit, (xa + xc) / 2, H / 2, zR0 - dep - 0.1, { bp: true });
        [xa - 0.1, xc + 0.1].forEach((x) => box(G, 0.2, H, dep + 0.3, M.unit, x, H / 2, (x < xb ? zL0 : zR0) - dep / 2, { bp: true }));
        const bl = new T.Mesh(new T.PlaneGeometry(8, 1.0), bohLabelMat); bl.rotation.x = -Math.PI / 2; bl.position.set((xb + xc) / 2, 0.02, zR0 - dep / 2); bl.userData.bp = false; G.add(bl);
        tagSince(G, nr, { cat: 'out', piv: [(xa + xc) / 2, 0, zR0 - dep / 2] });
      }
      // mall void / gallery edge, from the dashed arc on the plan (INFERRED)
      const edge = FCURVE.map((p) => inward(p, PLAN.corridorW['1'])).filter((p) => withinRing(p));
      if (lvl === 1) {
        for (let i = 0; i < edge.length - 1; i++) {
          const a = edge[i], c = edge[i + 1], dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
          plane(G, len, 1.05, M.glass, (a[0] + c[0]) / 2, cy + 0.53, (a[1] + c[1]) / 2, Math.atan2(-dz, dx), { bp: true });
          box(G, len, 0.05, 0.07, M.steel, (a[0] + c[0]) / 2, cy + 1.08, (a[1] + c[1]) / 2, { ry: Math.atan2(-dz, dx) });
        }
      } else {
        const ep = [];
        for (let i = 0; i < edge.length - 1; i += 2) ep.push(edge[i][0], cy + 0.04, edge[i][1], edge[i + 1][0], cy + 0.04, edge[i + 1][1]);
        const eg = new T.BufferGeometry(); eg.setAttribute('position', new T.Float32BufferAttribute(ep, 3));
        const el = new T.LineSegments(eg, ringMat); el.frustumCulled = false; G.add(el);
      }
    }
    surroundings(OB, -1); surroundings(O0, 0); surroundings(O1, 1);

    /* =========================== LEVEL 0 (ground, mall entry) =========================== */
    FPL = FP['0'];
    const SLAB = (d) => ({ cat: 'slab', piv: [0, -d - 1.5, 0] });       // slabs rise from 1.5 m below their final level
    const s0 = slab(footprint(true), 0.25, [M.floor, M.stone]); s0.receiveShadow = true; s0.userData.st = SLAB(0.25); F0.add(s0);
    walls(F0, M.wallP, glowMat('scallop', 0xfff1e6, 0.42, 1));
    const c0 = flat(footprint(true), M.ceil, 4.58); c0.userData.st = { cat: 'ceil', piv: [0, 4.58, 0] }; F0.add(c0);
    facade(F0, M, H, true);
    S.downlights = downlights(F0); S.downlights.lvl = 1;
    stair(F0, PLAN.stair.a0); holeRail(F0, PLAN.stair.a0);
    // entrance ramp (INFERRED) + handrails, aligned with the door segment
    {
      const a = FR[PLAN.doorSeg], b = FR[PLAN.doorSeg + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      const rg = new T.Group(); rg.position.set((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2); rg.rotation.y = Math.atan2(dz / len, -dx / len); F0.add(rg);
      S.door = [rg.position.x, rg.position.z];
      box(rg, 4.2, 0.06, 3.3, M.stone, 0, -0.125, 1.9, { rx: 0.076 });
      [-2.1, 2.1].forEach((x) => { box(rg, 0.04, 0.04, 3.3, M.steel, x, 0.82, 1.9, { rx: 0.076, cast: true }); cyl(rg, 0.025, 0.9, M.steel, x, 0.35, 3.35); cyl(rg, 0.025, 0.9, M.steel, x, 0.45, 0.45); });
    }
    // mannequin plinth near the frontage
    // low display plinth: recessed dark shadow-gap base under a matt stone top with a pale arris (size ILLUSTRATIVE)
    box(F0, 4.3, 0.05, 1.8, M.toe, -2.4, 0.025, -3.2);
    box(F0, 4.4, 0.15, 1.9, M.plinth, -2.4, 0.125, -3.2, { cast: true });
    box(F0, 4.4, 0.006, 0.014, M.edgeHi, -2.4, 0.2, -3.2 + 0.943, { bp: false });
    aoPatch(F0, M, -2.4, -3.2, 5.0, 2.5);
    FPL.push([-4.6, -4.15, -0.2, -2.25]);
    S.mannequins = [
      mannequin(F0, M, -3.8, -3.2, 0.25, 0x111111, true),
      mannequin(F0, M, -2.4, -3.3, 0, 0xe4ddd1, false),
      mannequin(F0, M, -1.0, -3.2, -0.25, 0x9c8463, true),
    ];
    // WOMAN racks: west wing + near the entrance hall. MAN racks east. (zone placement ILLUSTRATIVE)
    [-15, -11.5, -8].forEach((x) => rack(F0, gs0, M, x, -7.6, 3.6, true, 1.55, GARM, x === -11.5 ? 'messy' : null));
    [2.5, 6.5].forEach((x) => rack(F0, gs0, M, x, -7, 3.6, true));
    [12.5, 15.8].forEach((x) => [-5, -11].forEach((z) => rack(F0, gs0, M, x, z, 3.6, true)));
    const SALE = [0x6b6157, 0x9c8463, 0x2d3a4a, 0xd7cfc2, 0x7a2e2e, 0x3c4335, 0xb8a58a, 0x1b1b1d];
    [-17, -19.6].forEach((z) => rack(F0, gs0, M, 14.2, z, 3.8, false, 1.4, SALE));
    S.tables0 = [table(F0, M, 0.2, -12.5), table(F0, M, 9.6, -12.5)];
    // cash desk wall + 8 staffed counters
    const zl = new T.Mesh(new T.PlaneGeometry(2.6, 0.81), bas({ map: zaraLogoTex('#6f6c68'), transparent: true, toneMapped: true }));
    zl.position.set(CX, 3.15, -26.03); zl.userData.bp = false; F0.add(zl);
    S.counters0 = [];
    slabBox(F0, M, CX, -23.2, 15.0, 0.8, 1.05, M.stoneB);                // one continuous counter run
    FPL.push([CX - 7.5, -23.6, CX + 7.5, -22.8]);
    aoPatch(F0, M, CX, -23.2, 16.2, 1.5);
    // customer face split into panels by shadow reveals, as in Exhibit B (panel count ILLUSTRATIVE)
    for (let i = 1; i < 8; i++) box(F0, 0.014, 0.88, 0.012, cmat(0x8e8c88, 0.7), CX - 7.46 + i * 14.92 / 8, 0.1 + 0.44, -22.836, { bp: false });
    for (let i = 0; i < 8; i++) {
      const x = CX - 6.65 + i * 1.9;
      const scr = posScreen(F0, M, x - 0.4, 1.05, -23.4);
      const staff = figure(0x141414, 0x1d1d1d, true); staff.position.set(x - 0.1, 0, -24.35); staff.rotation.y = 0; F0.add(staff);
      const pool = new T.Mesh(new T.CircleGeometry(1.2, 32), bas({ color: 0xffe2b8, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
      pool.material.userData.skip = true; pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.012, -22.2); pool.userData.bp = false; F0.add(pool);
      scr.userData.dyn = true; pool.userData.dyn = true; S.counters0.push({ x, scr, staff, pool });
    }
    // Queue: ONE serpentine lane (rope lines at z = -20, -18, -16; gaps at alternating ends), single file, ~0.85 m apart,
    // everybody facing the person ahead; the front person waits 1.5 m from the counters. Layout ILLUSTRATIVE.
    [[-20, 'R'], [-18, 'L'], [-16, null]].forEach(([z, gap]) => {
      for (let k = 0; k < 6; k++) {
        const x = -5 + k * 2;
        // belt stanchion (Exhibit B): brushed post, belt cassette head, domed weighted base
        cyl(F0, 0.03, 0.95, M.steel, CX + x, 0.475, z, { cast: true, seg: 12 });
        cyl(F0, 0.036, 0.07, M.steel, CX + x, 0.93, z, { seg: 12 });
        cyl(F0, 0.03, 0.02, M.steel, CX + x, 0.975, z, { seg: 12, r2: 0.016 });
        cyl(F0, 0.17, 0.035, M.steel, CX + x, 0.0175, z, { seg: 24, r2: 0.1 });
        if (k < 5 && !((gap === 'L' && k === 0) || (gap === 'R' && k === 4))) {
          box(F0, 1.94, 0.05, 0.006, M.belt, CX + x + 1, 0.9, z, { cast: true });
          FPL.push([CX + x + 0.05, z - 0.06, CX + x + 1.95, z + 0.06]);
        }
      }
    });
    const QP = [[4.5, -21.3], [9.6, -21.3], [9.6, -19.0], [1.4, -19.0], [1.4, -17.0], [10.0, -17.0]];     // from the front of the queue backwards
    S.queueSlots = [];
    {
      let d = 0, seg = 0, segStart = 0; const lens = QP.slice(1).map((p, i) => Math.hypot(p[0] - QP[i][0], p[1] - QP[i][1]));
      for (let k = 0; k < 30; k++) {
        const s = k * 0.85; while (seg < lens.length - 1 && s > segStart + lens[seg]) { segStart += lens[seg]; seg++; }
        const t = Math.min(1, (s - segStart) / lens[seg]), a = QP[seg], b = QP[seg + 1];
        S.queueSlots.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    S.queue0 = S.queueSlots.map((s, i) => {
      const f = figure(pick(CUST), pick([0x2b2b2d, 0x3a3e45, 0x8a7d6d, 0xd8d0c4, 0x1f2a36]), false);
      const ahead = i ? S.queueSlots[i - 1] : [s[0], s[1] - 1];                                // front person faces the counters
      f.position.set(s[0], 0, s[1]); f.rotation.y = Math.atan2(ahead[0] - s[0], ahead[1] - s[1]);
      f.visible = false; F0.add(f); return f;
    });
    // one customer per OPEN counter, being served, facing the staff
    S.counters0.forEach((c) => {
      const f = figure(pick(CUST), pick([0x2b2b2d, 0x3a3e45, 0x8a7d6d, 0xd8d0c4, 0x1f2a36]), false);
      f.position.set(c.x - 0.1, 0, -22.35); f.rotation.y = Math.PI; f.visible = false; F0.add(f); c.cust = f;
    });
    liftUnit(F0);
    const liftSign = new T.Mesh(new T.PlaneGeometry(1.5, 2.0), bas({
      transparent: true, map: letteringTex([
        { t: 'ELEVATOR', f: '600 112px "Inter", Arial', x: 80, y: 150, c: '#6c6a66' },
        { t: 'MAN', f: '700 50px "Inter", Arial', x: 210, y: 300 },
        { t: 'WOMAN', f: '700 50px "Inter", Arial', x: 210, y: 400 },
        { t: 'WOMAN', f: '700 50px "Inter", Arial', x: 210, y: 500 },
        { t: 'FITTING ROOMS', f: '700 34px "Inter", Arial', x: 210, y: 560 },
        { t: 'RETURNS', f: '700 34px "Inter", Arial', x: 210, y: 605 },
        { t: 'SELF CHECKOUT', f: '700 34px "Inter", Arial', x: 210, y: 650 },
        { t: 'KIDS', f: '700 50px "Inter", Arial', x: 210, y: 760 },
      ], { w: 768, h: 1024, color: '#6f6d69', shadow: true }),
    }));
    // sign sits left of the lift doors, as in Exhibit A
    liftSign.position.set(-17.0, 2.0, -13.03); liftSign.userData.bp = false; F0.add(liftSign);
    // walkers
    S.walkers = [];
    function walker(parent, path, speed, staff) {
      const f = staff ? figure(0x121212, 0x1a1a1a, true) : figure(pick(CUST), pick([0x2b2b2d, 0x3a3e45, 0x8a7d6d, 0xd8d0c4]), false);
      parent.add(f);
      const { segs, L } = mkSegs(path);
      const w = { f, segs, L, speed, off: rnd() * L, staff, path, parent };
      S.walkers.push(w); return w;
    }
    function mkSegs(path) {                       // closed loop of straight legs
      const pts = path.map((p) => new T.Vector3(p[0], 0, p[1]));
      let L = 0; const segs = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const l = a.distanceTo(b); segs.push({ a, b, l, s: L }); L += l; }
      return { segs, L };
    }
    const shopper = (parent, spd) => {            // a slow browser somewhere on the floor
      let x, z; do { x = -16 + rnd() * 32; z = -22 + rnd() * 20; } while (!inPolyM(x, z, 1.6) || Math.hypot(x - SC[0], z - SC[1]) < 4);
      walker(parent, [[x, z], [x + (rnd() - 0.5) * 2, z - 2], [x + (rnd() - 0.5) * 2.5, z - 0.8]], spd, false);
    };
    S.staff0 = [
      walker(F0, [[-13.2, -3.5], [-13.2, -12], [-9.7, -12], [-9.7, -3.5]], 0.9, true),
      walker(F0, [[14.2, -2], [14.2, -12], [10.4, -12], [10.4, -2]], 0.85, true),
      walker(F0, [[0.2, -3.2], [9, -3.2], [9, -10], [0.2, -10]], 1.0, true),
      walker(F0, [[11.2, -15], [16.8, -15], [16.8, -21], [11.2, -21]], 0.7, true),
    ];
    for (let i = 0; i < 6; i++) shopper(F0, 0.35);
    // clothes on the floor beside the untidy rack (shown when untidy)
    S.fallen = [];
    [[-12.6, -5.4, 0.4], [-13.4, -9.7, 1.2], [-12.7, -9.2, 2.2]].forEach(([x, z, r]) => {
      const g = box(F0, 0.5, 0.03, 0.42, cmat(pick(GARM), 0.95), x, 0.016, z, { ry: r, bp: false, cast: true }); g.userData.dyn = true; S.fallen.push(g);
    });
    // Diwali poster outside, on an easel in the corridor
    {
      const ez = S.frontZ(6.2) + 2.3;
      const ep = new T.Group(); ep.position.set(6.2, -0.25, ez); ep.rotation.y = -0.45; F0.add(ep);
      cyl(ep, 0.02, 1.7, M.darkSteel, -0.32, 0.8, -0.12, { rx: 0.12 }); cyl(ep, 0.02, 1.7, M.darkSteel, 0.32, 0.8, -0.12, { rx: 0.12 }); cyl(ep, 0.02, 1.6, M.darkSteel, 0, 0.75, -0.32, { rx: -0.25 });
      const pst = new T.Mesh(new T.PlaneGeometry(0.7, 1.05), bas({ map: posterTex() })); pst.position.set(0, 1.12, -0.06); pst.rotation.x = -0.12; pst.userData.bp = false; ep.add(pst);
      S.poster = [6.2, 1.0, ez];
    }

    /* =========================== LEVEL 1 (built at local y=0; lifted to y=5) =========================== */
    FPL = FP['1'];
    const s1 = slab(footprint(true), 0.4, [M.floor1, M.stone]); s1.receiveShadow = true; s1.userData.st = SLAB(0.4); F1.add(s1);
    walls(F1, M.oakW, glowMat('scallop', 0xffcf98, 0.4, 2));
    facade(F1, M, H, false);
    holeRail(F1, PLAN.stair.a0 + PLAN.stair.turn);
    // façade fascia + ZARA lettering
    for (let i = 0; i < FR.length - 1; i++) {
      const a = FR[i], b = FR[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      box(F1, len + 0.02, 1.3, 0.3, M.fascia, (a[0] + b[0]) / 2 + dz / len * 0.05, 5.25, (a[1] + b[1]) / 2 - dx / len * 0.05, { ry: Math.atan2(-dz, dx), cast: true }).userData.st = { cat: 'fascia', ord: i / (FR.length - 2), piv: [(a[0] + b[0]) / 2, 4.6, (a[1] + b[1]) / 2] };
    }
    {
      const a = FR[PLAN.doorSeg], b = FR[PLAN.doorSeg + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      const logo = new T.Mesh(new T.PlaneGeometry(3.9, 1.22), bas({ map: zaraLogoTex('#f2f0eb'), transparent: true, toneMapped: false }));
      logo.position.set((a[0] + b[0]) / 2 + dz / len * 0.22, 5.23, (a[1] + b[1]) / 2 - dx / len * 0.22); logo.rotation.y = Math.atan2(dz / len, -dx / len); logo.userData.bp = false; logo.userData.st = { cat: 'logo', piv: [logo.position.x, 5.23, logo.position.z] }; F1.add(logo);
      S.logo = logo;
    }
    // roof (oak ceiling with linear LED panels) — hidden for the cut-away model
    const c1 = flat(footprint(false), M.oakC, 4.6); c1.userData.st = { cat: 'ceil', piv: [0, 4.6, 0] }; ROOF.add(c1);
    const ledGeo = new T.BoxGeometry(1.25, 0.03, 0.32);
    const leds = [];
    for (let x = -15; x <= 17; x += 3.6) for (let z = -23; z <= 11; z += 3.4) if (inPolyM(x, z, 1.2)) leds.push([x, z]);
    const ledm = new T.InstancedMesh(ledGeo, reg(new T.MeshBasicMaterial({ color: 0xfff0d8, toneMapped: false }), {}), leds.length); ledm.userData.bp = false;
    const lhg = new T.PlaneGeometry(2.6, 1.1); lhg.rotateX(Math.PI / 2);
    const lhm = new T.InstancedMesh(lhg, reg(new T.MeshBasicMaterial({ map: glowTex(), color: 0xffd8ae, transparent: true, opacity: 0.45, blending: T.AdditiveBlending, depthWrite: false }), { opacity: 0.45, transparent: true }), leds.length);
    lhm.userData.bp = false; lhm.renderOrder = 2;
    const m4 = new T.Matrix4(), blk = new T.Color(0x000000);
    leds.forEach((p, i) => { m4.makeTranslation(p[0], 4.58, p[1]); ledm.setMatrixAt(i, m4); ledm.setColorAt(i, new T.Color(0x222222)); m4.makeTranslation(p[0], 4.56, p[1]); lhm.setMatrixAt(i, m4); lhm.setColorAt(i, blk); });
    ROOF.add(ledm, lhm);
    S.leds = { lvl: 2, mesh: ledm, halo: lhm, n: leds.length, pts: leds, th: leds.map(() => 0.1 + rnd() * 0.85), sw: leds.map((p) => dnC(p[0], p[1])) };
    const roofTop = flat(footprint(false), M.mall, 5.92); roofTop.userData.st = { cat: 'ceil', piv: [0, 5.92, 0] }; ROOF.add(roofTop);

    liftUnit(F1);
    // fire extinguisher beside the lift (stainless sleeve)
    cyl(F1, 0.17, 0.62, M.steel, -13.25, 0.31, -12.85, { cast: true });
    cyl(F1, 0.12, 0.6, M.red, -13.25, 0.66, -12.85, { cast: true });
    cyl(F1, 0.05, 0.12, M.red, -13.25, 1.0, -12.85);
    const fes = new T.Mesh(new T.PlaneGeometry(0.22, 0.22), bas({ map: textTex(128, 128, (g) => { g.fillStyle = '#9fd28a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#b3221c'; g.fillRect(8, 8, 112, 112); g.fillStyle = '#fff'; g.fillRect(40, 30, 22, 70); g.fillRect(70, 40, 30, 8); g.fillRect(70, 60, 30, 8); }) }));
    fes.position.set(-13.25, 2.0, -13.03); fes.userData.bp = false; F1.add(fes);
    S.extinguisher = [-13.25, 5.7, -12.85];
    FPL.push([-13.5, -13.1, -13.0, -12.6]);
    // evacuation plan: wall-mounted at "YOU ARE HERE", on a solid pier in the frontage, facing into the store
    {
      const a = FR[PLAN.doorSeg - 1], b = FR[PLAN.doorSeg + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      const ry = Math.atan2(-dz, dx), ix = -dz / len, iz = dx / len;        // ix,iz: unit vector into the store
      const iy = Math.atan2(ix, iz);
      box(F1, 1.1, H, 0.16, M.oakW, HERE[0], H / 2, HERE[1], { ry });
      FPL.push([HERE[0] - 0.6, HERE[1] - 0.6, HERE[0] + 0.6, HERE[1] + 0.6]);
      box(F1, 0.72, 0.98, 0.03, M.glass, HERE[0] + ix * 0.11, 1.6, HERE[1] + iz * 0.11, { ry });
      const evac = new T.Mesh(new T.PlaneGeometry(0.62, 0.87), bas({ map: evacTex() })); evac.position.set(HERE[0] + ix * 0.13, 1.6, HERE[1] + iz * 0.13); evac.rotation.y = iy; evac.userData.bp = false; F1.add(evac);
      // four brushed standoff bolts through the acrylic corners, as in Exhibit C
      const so = new T.Group(); so.position.set(HERE[0], 1.6, HERE[1]); so.rotation.y = iy; F1.add(so);
      [[-0.336, 0.466], [0.336, 0.466], [-0.336, -0.466], [0.336, -0.466]].forEach(([x, y]) => cyl(so, 0.018, 0.07, M.steel, x, y, 0.13, { rx: Math.PI / 2, seg: 12, bp: false }));
      S.evac = [HERE[0] + ix * 0.13, FLOOR + 1.6, HERE[1] + iz * 0.13];
    }
    // self-checkout wall (oak + stainless), on the back wall
    const scSign = new T.Mesh(new T.PlaneGeometry(4, 0.5), bas({ transparent: true, map: letteringTex([{ t: 'SELF CHECKOUT', f: '500 96px "Inter", Arial', x: 512, y: 64, a: 'center', c: '#4a3520' }], { w: 1024, h: 128, shadow: true }) }));
    scSign.position.set(9, 2.75, -26.02); scSign.userData.bp = false; F1.add(scSign);
    S.selfCheck = [];
    [6.6, 9, 11.4].forEach((x) => {
      // brushed stainless unit (Exhibits E/F): recessed toe, two stacked front panels split by a shadow reveal,
      // a top with a sunken bagging well and a card terminal. Proportions ILLUSTRATIVE.
      box(F1, 1.5, 0.1, 0.62, M.toe, x, 0.05, -25.64);
      box(F1, 1.6, 0.4, 0.72, M.brushed, x, 0.3, -25.6, { cast: true });
      box(F1, 1.6, 0.012, 0.7, M.toe, x, 0.506, -25.6, { bp: false });
      box(F1, 1.6, 0.4, 0.72, M.brushed, x, 0.712, -25.6, { cast: true });
      box(F1, 1.64, 0.03, 0.76, M.brushed, x, 0.927, -25.6, { cast: true });
      box(F1, 0.62, 0.012, 0.42, M.toe, x - 0.22, 0.937, -25.62, { bp: false });                    // bagging well (dark recess)
      box(F1, 0.58, 0.004, 0.38, M.darkSteel, x - 0.22, 0.944, -25.62, { bp: false });
      box(F1, 0.09, 0.03, 0.16, M.black, x + 0.38, 0.955, -25.55, { rx: -0.25, bp: false });         // card terminal
      FPL.push([x - 0.8, -25.96, x + 0.8, -25.24]);
      aoPatch(F1, M, x, -25.5, 2.1, 1.1);
      box(F1, 0.62, 0.4, 0.04, M.black, x, 1.7, -26.0, { bp: false });
      plane(F1, 0.56, 0.34, M.screenSC, x, 1.7, -25.975, 0);
      box(F1, 0.12, 0.18, 0.06, M.stone, x + 0.5, 1.07, -25.65, { rx: -0.4, bp: false });
      S.selfCheck.push(x);
    });
    // staffed counters on level 1 (6)
    S.counters1 = [];
    slabBox(F1, M, 0.75, -23.2, 8.8, 0.8, 1.05, M.oakT);
    FPL.push([-3.65, -23.6, 5.15, -22.8]);
    aoPatch(F1, M, 0.75, -23.2, 9.6, 1.5);
    for (let i = 0; i < 6; i++) {
      const x = -3.0 + i * 1.5;
      const scr = posScreen(F1, M, x - 0.3, 1.05, -23.4);
      if (i === 2 || i === 3) { scr.material = M.screenOn; const st = figure(0x141414, 0x1d1d1d, true); st.position.set(x, 0, -24.3); F1.add(st); }
      S.counters1.push({ x, scr });
    }
    // fitting rooms (INFERRED from the two rows of cells on the plan): two back-to-back columns facing a central aisle
    {
      const c = PLAN.cells, K = PLAN.K, z0 = (c.y0 - PLAN.oz) * K, pitch = c.pitch * K, n = Math.round((c.y1 - c.y0) / c.pitch);
      const colA = [(c.x[0][0] - PLAN.ox) * K, (c.x[0][1] - PLAN.ox) * K], colB = [(c.x[1][0] - PLAN.ox) * K, (c.x[1][1] - PLAN.ox) * K];
      [[colA, 1], [colB, -1]].forEach(([col, face]) => {
        const xc = (col[0] + col[1]) / 2, back = face > 0 ? col[0] - 0.05 : col[1] + 0.05, front = face > 0 ? col[1] : col[0];
        box(F1, 0.08, 2.5, n * pitch, M.oakT, back, 1.25, z0 + n * pitch / 2, { cast: true });
        FPL.push([col[0] - 0.1, z0 - 0.05, col[1] + 0.05, z0 + n * pitch + 0.05]);
        for (let j = 0; j <= n; j++) box(F1, col[1] - col[0], 2.5, 0.06, M.oakT, xc, 1.25, z0 + j * pitch, { cast: true });
        for (let k = 0; k < n; k++) {
          const cur = new T.Mesh(new T.PlaneGeometry(pitch - 0.08, 2.3, 8, 1), M.curtain);
          const p = cur.geometry.attributes.position;
          for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 14) * 0.035);
          cur.geometry.computeVertexNormals();
          cur.position.set(front - face * 0.02, 1.2, z0 + (k + 0.5) * pitch); cur.rotation.y = face * Math.PI / 2; cur.userData.bp = false; cur.castShadow = true; F1.add(cur);
        }
      });
      const hx = (colA[1] + colB[0]) / 2;
      box(F1, colB[0] - colA[1] + 0.2, 0.5, 0.2, M.oakT, hx, 2.75, z0 + n * pitch + 0.1);
      const frSign = new T.Mesh(new T.PlaneGeometry(3.2, 0.4), bas({ transparent: true, map: letteringTex([{ t: 'FITTING ROOMS', f: '500 80px "Inter", Arial', x: 512, y: 64, a: 'center', c: '#2c2016' }], { w: 1024, h: 128 }) }));
      frSign.position.set(hx, 2.75, z0 + n * pitch + 0.22); frSign.userData.bp = false; F1.add(frSign);
      S.fitting = [hx, z0 + n * pitch];
    }
    // returns & exchange desk, on the east wall
    slabBox(F1, M, 15.4, -6.5, 3.2, 1.0, 1.05, M.oakT, { alongZ: true });
    FPL.push([14.9, -8.1, 15.9, -4.9]);
    aoPatch(F1, M, 15.4, -6.5, 1.5, 3.7);
    const rtSign = new T.Mesh(new T.PlaneGeometry(2.4, 0.4), bas({ transparent: true, map: letteringTex([{ t: 'RETURNS', f: '500 84px "Inter", Arial', x: 512, y: 64, a: 'center', c: '#2c2016' }], { w: 1024, h: 128 }) }));
    rtSign.position.set(17.63, 2.7, -6.5); rtSign.rotation.y = -Math.PI / 2; rtSign.userData.bp = false; F1.add(rtSign);
    const rtStaff = figure(0x141414, 0x1d1d1d, true); rtStaff.position.set(16.7, 0, -6.2); rtStaff.rotation.y = -Math.PI / 2; F1.add(rtStaff);
    // racks (WOMAN; MAN per crew recollection — zone placement ILLUSTRATIVE)
    [-14.5, -11, -7.5].forEach((x) => rack(F1, gs1, M, x, -7.5, 3.6, true));
    [3.2, 6.6].forEach((x) => rack(F1, gs1, M, x, -6.5, 3.6, true));
    [[10, -9], [6.6, -18], [10, -18]].forEach(([x, z]) => rack(F1, gs1, M, x, z, 3.6, true));
    S.tteeTable = table(F1, M, 5.2, -13.2, 2.6, 1.1, 'oak');
    table(F1, M, 9.4, -13.2, 1.9, 0.95, 'oak');
    S.femaleStaff = [
      { a: [-3.1, -8.4], b: [-9.5, -6.0] },
      { a: [-0.9, -8.4], b: [1.5, -17.0] },
      { a: [0.9, -9.4], b: [9.4, -10.8] },
    ].map((p) => { const f = figure(0x121212, 0x1a1a1a, true, true); f.position.set(p.a[0], 0, p.a[1]); f.rotation.y = Math.PI / 2; F1.add(f); return { f, ...p }; });
    S.staff1 = [walker(F1, [[1.0, -4], [1.0, -12], [12.5, -12], [12.5, -4]], 0.8, true)];
    for (let i = 0; i < 5; i++) shopper(F1, 0.3);
    [[6.6, -24.6], [9.3, -24.7]].forEach(([x, z]) => { const f = figure(pick(CUST), 0x2b2b2d, false); f.position.set(x, 0, z); f.rotation.y = Math.PI; F1.add(f); });
    [[2.4, -21.4], [2.6, -20.4], [2.3, -19.4], [1.0, -22]].forEach(([x, z]) => { const f = figure(pick(CUST), pick([0x2b2b2d, 0x8a7d6d]), false); f.position.set(x, 0, z); f.rotation.y = Math.PI; F1.add(f); });

    /* =========================== LEVEL -1 (lower; INFERRED from crew recollection) =========================== */
    FPL = FP['-1'];
    const sB = slab(footprint(false), 0.25, [M.floorB, M.stone]); sB.receiveShadow = true; sB.userData.st = SLAB(0.25); FB.add(sB);
    walls(FB, M.wallB, glowMat('scallop', 0xfff1e6, 0.38, 0));
    S.ceilB = flat(footprint(true), M.ceil, 4.58); S.ceilB.userData.st = { cat: 'ceil', piv: [0, 4.58, 0] }; FB.add(S.ceilB);
    facade(FB, M, H, false);
    S.downlightsB = downlights(FB); S.downlightsB.lvl = 0;
    stair(FB, PLAN.stair.a0 - PLAN.stair.turn);
    liftUnit(FB);
    const zlB = new T.Mesh(new T.PlaneGeometry(4.2, 1.05), bas({ transparent: true, map: letteringTex([
      { t: 'WOMAN · KIDS', f: '600 64px "Inter", Arial', x: 512, y: 96, a: 'center', c: '#6f6d69' },
      { t: 'FINISH UNVERIFIED', f: '500 40px "JetBrains Mono", monospace', x: 512, y: 190, a: 'center', c: '#8a8782' }], { w: 1024, h: 256 }) }));
    zlB.position.set(CX, 2.6, -26.03); zlB.userData.bp = false; FB.add(zlB);
    /* KIDS back wall, after R2 (Google Maps photo, undated; which level it shows is UNKNOWN): "ZARA KIDS" wordmark above
       pale wall bays with low rails and a shelf, two small mannequins on a low plinth, a linear ceiling slot light.
       Placed on level -1 because the crew recalled KIDS there; positions and sizes ILLUSTRATIVE. */
    {
      const n0 = FB.children.length, KX = 10.6, WZ = -26.03;
      const kw = new T.Mesh(new T.PlaneGeometry(3.4, 0.68), bas({ transparent: true, map: textTex(2048, 410, (g, w, h) => {
        g.fillStyle = '#3b3a38'; g.textBaseline = 'alphabetic';
        g.font = '400 330px "Bodoni Moda", "Didot", Georgia, serif'; const zw = g.measureText('ZARA').width;
        g.font = '300 150px "Inter", Arial'; const kwid = g.measureText('KIDS').width, gap = 70, x0 = (w - zw - gap - kwid) / 2;
        g.font = '400 330px "Bodoni Moda", "Didot", Georgia, serif'; g.fillText('ZARA', x0, h * 0.82);
        g.font = '300 150px "Inter", Arial'; g.fillText('KIDS', x0 + zw + gap, h * 0.82);
      }) }));
      kw.position.set(KX, 3.45, WZ); kw.userData.bp = false; FB.add(kw);
      const KG = [0xe2dbcf, 0xb8a58a, 0x9aa0a6, 0x2d3a4a, 0xd7cfc2, 0x8c7b66, 0xefebe4, 0x6e5a48];
      [KX - 1.05, KX + 1.05].forEach((bx) => {
        box(FB, 2.0, 2.3, 0.04, M.bay, bx, 1.15, WZ + 0.02, { cast: false });                              // pale back panel
        [-0.98, 0.98].forEach((o) => box(FB, 0.03, 2.3, 0.05, M.darkSteel, bx + o, 1.15, WZ + 0.045, { bp: false }));   // slotted uprights
        [-0.9, 0.9].forEach((o) => box(FB, 0.02, 0.03, 0.34, M.steel, bx + o, 1.22, WZ + 0.2, { bp: false }));        // rail brackets
        cyl(FB, 0.013, 1.86, M.steel, bx, 1.22, WZ + 0.36, { rz: Math.PI / 2, seg: 10 });
        box(FB, 1.9, 0.025, 0.34, M.bay, bx, 1.78, WZ + 0.19, { cast: true });                             // shelf
        for (let s = 0; s < 4; s++) { const col = KG[(drnd() * KG.length) | 0], n = 3 + ((drnd() * 3) | 0); for (let k = 0; k < n; k++) box(FB, 0.3, 0.03, 0.24, cmat(col, 0.95), bx - 0.7 + s * 0.47, 1.808 + k * 0.032, WZ + 0.18, { bp: false }); }
        for (let i = 0; i < 18; i++) { const t = -0.8 + i * 0.094; gsB.add(bx + t, 1.2, WZ + 0.36, (drnd() - 0.5) * 0.1, KG[(drnd() * KG.length) | 0], null, bx, WZ + 0.36); }
        aoStrip(FB, M, bx, WZ + 0.05, 2.0, 0, 0.004, 1.0);
      });
      FPL.push([KX - 2.1, WZ, KX + 2.1, WZ + 0.6]);
      // low plinth with two child-scale mannequins
      box(FB, 2.3, 0.04, 0.86, M.toe, KX, 0.02, -24.4);
      box(FB, 2.4, 0.1, 0.95, M.plinth, KX, 0.08, -24.4, { cast: true });
      aoPatch(FB, M, KX, -24.4, 2.9, 1.4);
      FPL.push([KX - 1.25, -24.9, KX + 1.25, -23.9]);
      [[KX - 0.55, 0.2, 0xd7cfc2, false], [KX + 0.55, -0.2, 0x2d3a4a, true]].forEach(([x, ry, c, d]) => { const m = mannequin(FB, M, x, -24.4, ry, c, d); m.scale.setScalar(0.66); m.position.y = 0.13; });
      tagSince(FB, n0, { piv: [KX, 0, -25] });
      // linear recessed slot light in the white ceiling (R2/R5): shadow reveal + glowing diffuser, faded with the store lights
      const slot = new T.Group(); FB.add(slot);
      const rv = new T.Mesh(new T.PlaneGeometry(11, 0.16), cmat(0x8f8d89, 1)); rv.rotation.x = Math.PI / 2; rv.position.set(8.5, 4.572, -19.5); rv.userData.bp = false; slot.add(rv);
      const core = bas({ color: 0xfff6ea, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }); core.userData.skip = true; S.glow.push({ m: core, k: 1.0, lvl: 0 });
      const cm = new T.Mesh(new T.PlaneGeometry(10.9, 0.09), core); cm.rotation.x = Math.PI / 2; cm.position.set(8.5, 4.568, -19.5); cm.userData.bp = false; cm.renderOrder = 2; slot.add(cm);
      const hm = new T.Mesh(new T.PlaneGeometry(12.5, 1.4), glowMat('halo', 0xfff1e6, 0.35, 0)); hm.rotation.x = Math.PI / 2; hm.position.set(8.5, 4.56, -19.5); hm.userData.bp = false; hm.renderOrder = 2; slot.add(hm);
      slot.userData.st = { cat: 'dl', piv: [8.5, 4.57, -19.5] };
    }
    [-14.5, -11, -7.5].forEach((x) => rack(FB, gsB, M, x, -7.6, 3.6, true));
    [2.5, 6.5].forEach((x) => rack(FB, gsB, M, x, -7, 3.6, true));
    const KIDS = [0xe2dbcf, 0xb8a58a, 0x9aa0a6, 0x2d3a4a, 0xd7cfc2, 0x8c7b66];
    [[4, -16], [7.5, -16], [11, -16], [14.5, -12], [14.5, -8]].forEach(([x, z]) => rack(FB, gsB, M, x, z, 2.6, true, 1.15, KIDS));
    table(FB, M, 3.5, -12); table(FB, M, 9, -12);
    walker(FB, [[1, -4], [1, -11], [12, -11], [12, -4]], 0.8, true);
    for (let i = 0; i < 3; i++) shopper(FB, 0.3);

    gsB.build(); gs0.build(); gs1.build();
    S.gs0 = gs0; S.gs1 = gs1;
    S.messy = gs0.list.filter((g) => g.tag === 'messy').filter((g, i) => i % 3 === 0).map((g) => ({ ...g, rx: (rnd() - 0.5) * 0.32, rz: (rnd() - 0.5) * 0.28, dy: -rnd() * 0.12 }));

    /* ---------- keep people out of fixtures ----------
       Every fixture has a footprint (S.FP). Walker loops, shopper loops and female-staff routes are re-routed
       around footprints + a 0.35 m margin with A* on a 0.25 m grid; stationary figures are checked at build time. */
    {
      const LV = new Map([[F0, '0'], [F1, '1'], [FB, '-1']]);
      const blocked = (lv, x, z, m, walker) => {
        if (!inPolyM(x, z, 0.5)) return true;
        if (walker && lv === '0' && x > -0.4 && x < 11.8 && z > -24 && z < -15.2) return true;       // checkout block: queue and served customers only
        if (Math.hypot(x - SC[0], z - SC[1]) < HOLE_R + 0.25 + m) return true;
        const L = FP[lv];
        for (let i = 0; i < L.length; i++) { const b = L[i]; if (x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m) return true; }
        return false;
      };
      const GX0 = -20, GZ0 = -28, CS = 0.25, NX = 160, NZ = 170, MP = 0.5;
      const grids = {};
      const grid = (lv) => grids[lv] || (grids[lv] = (() => { const g = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) g[j * NX + i] = blocked(lv, GX0 + (i + 0.5) * CS, GZ0 + (j + 0.5) * CS, MP, true) ? 1 : 0; return g; })());
      const clear = (lv, a, b, m) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1); for (let k = 0; k <= n; k++) if (blocked(lv, a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, m, true)) return false; return true; };
      const cell = (p) => [Math.min(NX - 1, Math.max(0, Math.floor((p[0] - GX0) / CS))), Math.min(NZ - 1, Math.max(0, Math.floor((p[1] - GZ0) / CS)))];
      const centre = (c) => [GX0 + (c[0] + 0.5) * CS, GZ0 + (c[1] + 0.5) * CS];
      const snap = (lv, p) => {                       // nearest free cell centre
        const g = grid(lv), c = cell(p);
        if (!g[c[1] * NX + c[0]] && !blocked(lv, p[0], p[1], MP, true)) return p;
        for (let r = 1; r < 40; r++) { let best = null, bd = 1e9; for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const i = c[0] + di, j = c[1] + dj; if (i < 0 || j < 0 || i >= NX || j >= NZ || g[j * NX + i]) continue; const q = centre([i, j]), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = q; } } if (best) return best; }
        return p;
      };
      const astar = (lv, a, b) => {
        const g = grid(lv), s = cell(a), e = cell(b), key = (c) => c[1] * NX + c[0];
        const open = [[0, s]], came = new Map(), cost = new Map([[key(s), 0]]);
        const h = (c) => Math.hypot(c[0] - e[0], c[1] - e[1]);
        while (open.length) {
          let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
          const cur = open.splice(bi, 1)[0][1];
          if (cur[0] === e[0] && cur[1] === e[1]) { const out = []; let k = key(cur), c = cur; while (c) { out.push(centre(c)); const pk = came.get(key(c)); c = pk ? pk : null; } return out.reverse(); }
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            if (!di && !dj) continue; const n = [cur[0] + di, cur[1] + dj];
            if (n[0] < 0 || n[1] < 0 || n[0] >= NX || n[1] >= NZ || g[key(n)]) continue;
            if (di && dj && (g[cur[1] * NX + n[0]] || g[n[1] * NX + cur[0]])) continue;       // no corner cutting
            const nc = cost.get(key(cur)) + (di && dj ? 1.414 : 1);
            if (!cost.has(key(n)) || nc < cost.get(key(n))) { cost.set(key(n), nc); came.set(key(n), cur); open.push([nc + h(n), n]); }
          }
        }
        return [a, b];
      };
      // route a -> b (exclusive of a, inclusive of b), simplified by line of sight
      const route = (lv, a, b) => {
        if (clear(lv, a, b, MP)) return [b];
        const raw = astar(lv, a, b), out = []; let i = 0;
        while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !clear(lv, raw[i], raw[j], MP)) j--; out.push(raw[j]); i = j; }
        return out.length ? out : [b];
      };
      S.routeFix = (lv, pts, closed) => {
        const P_ = pts.map((p) => snap(lv, p)), out = [P_[0]];
        const n = closed ? P_.length : P_.length - 1;
        for (let i = 0; i < n; i++) { const r = route(lv, P_[i], P_[(i + 1) % P_.length]); r.forEach((q, k) => { if (!(closed && i === n - 1 && k === r.length - 1)) out.push(q); }); }
        return out;
      };
      S.walkers.forEach((w) => {
        const lv = LV.get(w.parent); w.path = S.routeFix(lv, w.path, true);
        const m = mkSegs(w.path); w.segs = m.segs; w.L = m.L; w.off = w.off % m.L;
      });
      S.femaleStaff.forEach((s) => { s.path = S.routeFix('1', [s.a, s.b], false); s.a = s.path[0]; s.b = s.path[s.path.length - 1]; s.f.position.set(s.a[0], 0, s.a[1]); });
      // polyline lookup for the engine: k in 0..1 along the path -> position + heading
      S.pathAt = (path, k) => {
        let L = 0; const ls = []; for (let i = 0; i < path.length - 1; i++) { const l = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]); ls.push(l); L += l; }
        let d = k * L, i = 0; while (i < ls.length - 1 && d > ls[i]) { d -= ls[i]; i++; }
        const a = path[i], b = path[i + 1] || a, t = ls[i] ? Math.min(1, d / ls[i]) : 0;
        return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
      };
      // self-check: nothing intersects a footprint (walkers at 0.3 m margin, stationary figures at 0.2 m)
      let bad = 0; const report = [];
      S.walkers.forEach((w, wi) => { const lv = LV.get(w.parent); w.segs.forEach((g) => { const n = Math.ceil(g.l / 0.1); for (let k = 0; k <= n; k++) { const x = g.a.x + (g.b.x - g.a.x) * k / n, z = g.a.z + (g.b.z - g.a.z) * k / n; if (blocked(lv, x, z, 0.42, true)) { bad++; report.push(['walker', wi, lv, +x.toFixed(2), +z.toFixed(2)]); break; } } }); });
      S.femaleStaff.forEach((s, si) => { for (let i = 0; i < s.path.length - 1; i++) if (!clear('1', s.path[i], s.path[i + 1], 0.42)) { bad++; report.push(['female', si]); } });
      const moving = new Set([...S.walkers.map((w) => w.f), ...S.femaleStaff.map((s) => s.f)]);
      S.people.forEach((f) => { if (moving.has(f) || !f.parent || !LV.has(f.parent)) return; if (blocked(LV.get(f.parent), f.position.x, f.position.z, 0.2)) { bad++; report.push(['idle', LV.get(f.parent), +f.position.x.toFixed(2), +f.position.z.toFixed(2)]); } });
      S.fpReport = { violations: bad, walkers: S.walkers.length, female: S.femaleStaff.length, idle: S.people.length - moving.size, items: report };
      if (bad) console.warn('footprint self-check: ' + bad + ' figure(s) intersect a fixture', report);

      /* walk-in routes for the construction sequence: one breadth-first flow field per level from its entry
         (level 0: just inside the INFERRED entrance; levels -1 and 1: beside the stair). The checkout block is open here. */
      const da = FR[PLAN.doorSeg], db = FR[PLAN.doorSeg + 1], dl_ = Math.hypot(db[0] - da[0], db[1] - da[1]);
      const ENTRY = { '0': [S.door[0] - (db[1] - da[1]) / dl_ * 1.4, S.door[1] + (db[0] - da[0]) / dl_ * 1.4], '1': [SC[0] - HOLE_R - 1.2, SC[1]], '-1': [SC[0] - HOLE_R - 1.2, SC[1]] };
      const fields = {};
      const field = (lv) => fields[lv] || (fields[lv] = (() => {
        const fr = new Uint8Array(NX * NZ), par = new Int32Array(NX * NZ).fill(-2), q = new Int32Array(NX * NZ);
        for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) fr[j * NX + i] = blocked(lv, GX0 + (i + 0.5) * CS, GZ0 + (j + 0.5) * CS, 0.4, false) ? 0 : 1;
        const s = cell(ENTRY[lv]); let h = 0, t = 0; q[t++] = s[1] * NX + s[0]; par[q[0]] = -1;
        while (h < t) {
          const c = q[h++], ci = c % NX, cj = (c / NX) | 0;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            const i = ci + di, j = cj + dj; if ((!di && !dj) || i < 0 || j < 0 || i >= NX || j >= NZ) continue;
            const k = j * NX + i; if (par[k] !== -2 || !fr[k] || (di && dj && (!fr[cj * NX + i] || !fr[j * NX + ci]))) continue;
            par[k] = c; q[t++] = k;
          }
        }
        return par;
      })());
      // the last `len` metres of the route entry -> target, as [[x,z]...] ending exactly on the target
      const walkIn = (lv, tg, len) => {
        const par = field(lv), c = cell(tg); let k = c[1] * NX + c[0];
        if (par[k] === -2) {                       // target cell not reachable (inside a footprint margin): nearest reached cell
          let bd = 1e9; k = -1;
          for (let dj = -12; dj <= 12; dj++) for (let di = -12; di <= 12; di++) { const i = c[0] + di, j = c[1] + dj; if (i < 0 || j < 0 || i >= NX || j >= NZ || par[j * NX + i] === -2) continue; const d = Math.hypot(di, dj); if (d < bd) { bd = d; k = j * NX + i; } }
        }
        const pts = [[tg[0], tg[1]]]; let L = 0;
        while (k >= 0 && L < len) { const p = centre([k % NX, (k / NX) | 0]), q = pts[pts.length - 1]; L += Math.hypot(p[0] - q[0], p[1] - q[1]); pts.push(p); k = par[k]; }
        return pts.reverse();
      };
      const loopAt = (w, s) => { s = ((s % w.L) + w.L) % w.L; for (const g of w.segs) if (s <= g.s + g.l) { const k = (s - g.s) / g.l; return [g.a.x + (g.b.x - g.a.x) * k, g.a.z + (g.b.z - g.a.z) * k]; } return [w.segs[0].a.x, w.segs[0].a.z]; };
      S.loopAt = loopAt;
      const wOf = new Map(S.walkers.map((w) => [w.f, w])), fOf = new Map(S.femaleStaff.map((s) => [s.f, s]));
      S.crowd = [];
      S.people.forEach((f) => {
        const lv = LV.get(f.parent); if (!lv) return;
        const w = wOf.get(f) || null, fs = fOf.get(f) || null;
        const tg = w ? loopAt(w, w.off) : fs ? fs.a : [f.position.x, f.position.z];
        const path = walkIn(lv, tg, 4.5), cum = [0];
        for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
        S.crowd.push({ f, li: lv === '-1' ? 0 : lv === '0' ? 1 : 2, path, cum, key: Math.min(1, Math.hypot(tg[0] - ENTRY[lv][0], tg[1] - ENTRY[lv][1]) / 34), w, fs, ry: f.rotation.y });
      });
    }

    /* ---------- blueprint line work ---------- */
    root.updateMatrixWorld(true);
    function edges(group) {
      const arr = [];
      const v = new T.Vector3();
      group.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || o.userData.bp === false) return;
        let p = o.parent; while (p) { if (p.userData.noBp) return; p = p.parent; }
        const eg = new T.EdgesGeometry(o.geometry, 28);
        const pos = eg.attributes.position;
        for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); arr.push(v.x, v.y, v.z); }
        eg.dispose();
      });
      return arr;
    }
    [...S.queue0, ...S.walkers.map((w) => w.f), ...S.femaleStaff.map((s) => s.f), ...S.counters0.map((c) => c.staff), ...S.counters0.map((c) => c.cust)].forEach((f) => (f.userData.noBp = true));
    ROOF.userData.noBp = true;
    { const moving = new Set([...S.walkers.map((w) => w.f), ...S.femaleStaff.map((s) => s.f)]); S.idlePeople = S.people.filter((f) => !moving.has(f)); }
    const eB = edges(FB).concat(edges(OB)), e0f = edges(F0), e0o = edges(O0), e1 = edges(F1).concat(edges(O1));
    const e0 = e0f.concat(e0o);
    const lineMat = new T.LineBasicMaterial({ color: 0xc8c8c8, transparent: true, opacity: 0, depthWrite: false });
    const mk = (arr, mat) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(arr, 3)); const l = new T.LineSegments(g, mat); l.frustumCulled = false; return l; };
    const WIRE = new T.Group(), WFB = new T.Group(), WF0 = new T.Group(), WF1 = new T.Group();
    WFB.add(mk(eB, lineMat)); WF0.add(mk(e0, lineMat)); WF1.add(mk(e1, lineMat)); WIRE.add(WFB, WF0, WF1); scene.add(WIRE);
    S.WIRE = WIRE; S.WFB = WFB; S.WF0 = WF0; S.WF1 = WF1; S.wireMat = lineMat;
    // 2D plan: level-0 floor-level segments (store + corridor/units/block at the corridor level), flattened.
    // Drawn line by line from the rear-left corner of the outline (vertex nearest min-x/min-z): outline walls first,
    // then interior fixtures, then the surroundings; each group spreads out from the same corner.
    const grp = [[], [], [], []];
    const dSeg = (px_, pz, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px_ - a[0]) * dx + (pz - a[1]) * dz) / l2)); return Math.hypot(px_ - a[0] - t * dx, pz - a[1] - t * dz); };
    const dOutline = (x, z) => { let d = 1e9; for (let i = 0; i < OUTLINE.length; i++) d = Math.min(d, dSeg(x, z, OUTLINE[i], OUTLINE[(i + 1) % OUTLINE.length])); return d; };
    for (let i = 0; i < e0f.length; i += 6) {
      const y0 = e0f[i + 1], y1 = e0f[i + 4];
      if (Math.abs(y0) < 0.03 && Math.abs(y1) < 0.03) { const sg = [e0f[i], e0f[i + 2], e0f[i + 3], e0f[i + 5]]; grp[dOutline((sg[0] + sg[2]) / 2, (sg[1] + sg[3]) / 2) < 0.3 ? 0 : 1].push(sg); }
    }
    for (let i = 0; i < e0o.length; i += 6) {
      const y0 = e0o[i + 1], y1 = e0o[i + 4], cy = PLAN.corridorY['0'];
      if (Math.abs(y0 - cy) < 0.03 && Math.abs(y1 - cy) < 0.03) grp[2].push([e0o[i], e0o[i + 2], e0o[i + 3], e0o[i + 5]]);
    }
    const arcSeg = (g, r, c, a0, a1, n, dash) => { for (let k = 0; k < n; k++) { const t0 = a0 + (a1 - a0) * k / n, t1 = a0 + (a1 - a0) * (k + (dash ? 0.6 : 1)) / n; grp[g].push([c[0] + r * Math.cos(t0), c[1] + r * Math.sin(t0), c[0] + r * Math.cos(t1), c[1] + r * Math.sin(t1)]); } };
    arcSeg(1, STAIR_R, SC, 0, Math.PI * 2, 36); arcSeg(1, PLAN.stair.col, SC, 0, Math.PI * 2, 12);
    for (let i = 0; i < FCURVE.length - 1; i += 2) { const a = inward(FCURVE[i], 3), b = inward(FCURVE[i + 1], 3); if (withinRing(a) && withinRing(b)) grp[2].push([a[0], a[1], b[0], b[1]]); }
    // dimension lines with end ticks (lengths at the INFERRED scale; the engine labels them "inferred scale")
    {
      const D = S.dims, lz = D.minZ - 2.6, lx = D.minX - 2.6; D.lineZ = lz; D.lineX = lx;
      grp[3].push([D.minX, lz, D.maxX, lz], [D.minX, lz - 0.7, D.minX, lz + 0.7], [D.maxX, lz - 0.7, D.maxX, lz + 0.7],
        [lx, D.minZ, lx, D.maxZ], [lx - 0.7, D.minZ, lx + 0.7, D.minZ], [lx - 0.7, D.maxZ, lx + 0.7, D.maxZ]);
    }
    const dC = (x, z) => Math.hypot(x - CORNER[0], z - CORNER[1]);
    // weighted strokes (px): walls > fixtures > surroundings; [ax, az, bx, bz, weight px, intensity, delay]
    const W8 = [[3.2, 1], [1.6, 0.74], [1.1, 0.5], [1.1, 0.62]], psegs = [];
    grp.forEach((g, gi) => {
      g.forEach((sg) => { if (dC(sg[0], sg[1]) > dC(sg[2], sg[3])) { const t0 = sg[0], t1 = sg[1]; sg[0] = sg[2]; sg[1] = sg[3]; sg[2] = t0; sg[3] = t1; } });   // grow away from the corner
      g.sort((a, b) => dC(a[0], a[1]) - dC(b[0], b[1]));
      g.forEach((sg) => psegs.push([...sg, W8[gi][0], W8[gi][1]]));
    });
    /* Ground ribbons: WebGL lines are 1 px, so strokes are quads whose width the engine keeps constant in screen pixels
       (uMpp = metres per pixel). Each stroke grows from its start once uP passes its delay (window uW). */
    const GY = -5.3;                                   // drawing ground, just under the level -1 slab: slabs cover the drawing as they rise
    S.GY = GY;
    const ribbonMat = (col, w) => new T.ShaderMaterial({
      uniforms: { uP: { value: 0 }, uW: { value: w }, uMpp: { value: 0.05 }, uOp: { value: 0 }, uC: { value: new T.Color(col) } },
      vertexShader: `attribute vec3 aE; attribute vec4 aS; attribute float aI; uniform float uP, uW, uMpp; varying float vI;
        void main() {
          float k = clamp((uP - aS.w) / uW, 0.0, 1.0), on = step(0.0001, k);
          vec2 d = aE.xz - position.xz; float l = max(length(d), 1e-4); d /= l;
          float hw = 0.5 * aS.z * uMpp;
          vec2 p = position.xz + d * (l * k * aS.x + (aS.x * 2.0 - 1.0) * hw * on) + vec2(-d.y, d.x) * aS.y * hw;
          vI = aI * on;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, position.y, p.y, 1.0);
        }`,
      fragmentShader: 'uniform float uOp; uniform vec3 uC; varying float vI; void main() { if (vI <= 0.0) discard; gl_FragColor = vec4(uC, uOp * vI); }',
      transparent: true, depthWrite: false, side: T.DoubleSide,
    });
    function ribbon(segs, y, mat) {
      const n = segs.length, P = new Float32Array(n * 12), E = new Float32Array(n * 12), A = new Float32Array(n * 16), I = new Float32Array(n * 4), idx = new Uint32Array(n * 6);
      segs.forEach((s, i) => {
        for (let v = 0; v < 4; v++) { const k = i * 4 + v; P.set([s[0], y, s[1]], k * 3); E.set([s[2], y, s[3]], k * 3); A.set([v >> 1, v & 1 ? 1 : -1, s[4], s[6]], k * 4); I[k] = s[5]; }
        idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
      });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('aE', new T.BufferAttribute(E, 3));
      g.setAttribute('aS', new T.BufferAttribute(A, 4)); g.setAttribute('aI', new T.BufferAttribute(I, 1)); g.setIndex(new T.BufferAttribute(idx, 1));
      const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; scene.add(m);
      return m;
    }
    // blueprint: corner-out, line by line (a sliding window of strokes draws at once)
    {
      const w = Math.min(0.08, 60 / psegs.length);
      psegs.forEach((s, i) => s.push((i / psegs.length) * (1 - w)));
      S.PLAN = ribbon(psegs, GY + 0.02, ribbonMat(0xeeeeee, w));
    }
    // setting-out (ILLUSTRATIVE): dashed outline from the corner, then the dashed 50 m ring; stakes at outline corners + the PRP
    {
      const segs = [], ci = OUTLINE.indexOf(CORNER), loop = [...OUTLINE.slice(ci), ...OUTLINE.slice(0, ci), CORNER], stakes = [];
      let per = 0; for (let i = 0; i < loop.length - 1; i++) per += Math.hypot(loop[i + 1][0] - loop[i][0], loop[i + 1][1] - loop[i][1]);
      let acc = 0;
      for (let i = 0; i < loop.length - 1; i++) {
        const a = loop[i], b = loop[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        stakes.push([a[0], a[1], acc / per]);
        for (let s = 0; s < l; s += 1.5) { const t0 = s / l, t1 = Math.min(l, s + 0.9) / l; segs.push([a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0, a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1, 2.4, 1, ((acc + s) / per) * 0.5]); }
        acc += l;
      }
      const R = PLAN.ringR;
      for (let k = 0; k < 160; k++) { const t0 = k / 160 * Math.PI * 2, t1 = (k + 0.55) / 160 * Math.PI * 2; segs.push([R * Math.cos(t0), R * Math.sin(t0), R * Math.cos(t1), R * Math.sin(t1), 1.8, 0.85, 0.42 + 0.5 * k / 160]); }
      S.setout = ribbon(segs, GY + 0.03, ribbonMat(0xbdbdbd, 0.06));
      // survey stakes: instanced, grown by the setting-out channel as the dashes reach each corner
      const sg = new T.BoxGeometry(0.16, 1, 0.16); sg.translate(0, 0.5, 0);
      const pts = stakes.concat([[0, 0, -1]]), im = new T.InstancedMesh(sg, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }), pts.length);
      const aB = new Float32Array(pts.length * 4), aP = new Float32Array(pts.length * 3), mm = new T.Matrix4(), c = new T.Color();
      pts.forEach(([x, z, f], i) => {
        const prp = f < 0;
        mm.makeScale(1, prp ? 1.7 : 0.85, 1).setPosition(x, GY, z); im.setMatrixAt(i, mm); im.setColorAt(i, c.setHex(prp ? 0xc9ab80 : 0xdddddd));
        aB.set([1, prp ? 0.9 : f * 0.5 + 0.02, 0.08, 1], i * 4); aP.set([x, GY, z], i * 3);
      });
      sg.setAttribute('aB', new T.InstancedBufferAttribute(aB, 4)); sg.setAttribute('aP', new T.InstancedBufferAttribute(aP, 3));
      im.castShadow = true; im.frustumCulled = false; im.visible = false; scene.add(im); S.stakes = im;
    }
    // frame (ILLUSTRATIVE): a column grid on the plan's bay lines (Exhibit C shows lines near x 600/810 px, y 250/500 px;
    // repeated here at the same pitch) + perimeter studs every 1.25 m inside the wall line. Instanced, one level after another.
    {
      const cols = [], studs = [], LY = [-5, 0, 5];
      [180, 390, 600, 810].forEach((x) => [250, 500, 750].forEach((y) => { const p = px([x, y]); if (inPolyM(p[0], p[1], 0.8) && Math.hypot(p[0] - SC[0], p[1] - SC[1]) > HOLE_R + 1) cols.push(p); }));
      WALLS.forEach(([a, b]) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.25)); for (let i = 0; i < n; i++) studs.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); });
      const mk_ = (w, pts, levels, mat) => {
        const geo = new T.BoxGeometry(w, H, w); geo.translate(0, H / 2, 0);
        const n = pts.length * levels.length, im = new T.InstancedMesh(geo, mat, n), aB = new Float32Array(n * 4), aP = new Float32Array(n * 3), mm = new T.Matrix4();
        let i = 0;
        levels.forEach((li) => pts.forEach((p) => { mm.makeTranslation(p[0], LY[li], p[1]); im.setMatrixAt(i, mm); aB.set([3, li * 0.25 + 0.25 * dnC(p[0], p[1]), 0.25, 0], i * 4); aP.set([p[0], LY[li], p[1]], i * 3); i++; }));
        geo.setAttribute('aB', new T.InstancedBufferAttribute(aB, 4)); geo.setAttribute('aP', new T.InstancedBufferAttribute(aP, 3));
        im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.visible = false; scene.add(im);
        return im;
      };
      S.columns = [0, 1, 2].map((li) => mk_(0.42, cols, [li], new T.MeshStandardMaterial({ color: 0xb4b4b4, roughness: 0.5, metalness: 0.3, transparent: true })));
      S.studs = mk_(0.1, studs, [0, 1, 2], new T.MeshStandardMaterial({ color: 0xa0a0a0, roughness: 0.6, metalness: 0.4 }));
    }
    // soft contact shadow on the ground under the building (fades in with the level -1 slab)
    {
      const D = S.dims, m = new T.Mesh(new T.PlaneGeometry(D.w + 12, D.d + 12), new T.MeshBasicMaterial({ color: 0x000000, map: aoRectTex(), transparent: true, opacity: 0, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set((D.minX + D.maxX) / 2, GY - 0.02, (D.minZ + D.maxZ) / 2); m.renderOrder = 1; scene.add(m); S.contact = m;
    }
    // blueprint grid
    const gl = [];
    for (let i = -60; i <= 60; i += 2) { gl.push(i, GY - 0.03, -60, i, GY - 0.03, 60, -60, GY - 0.03, i, 60, GY - 0.03, i); }
    const gridMat = new T.LineBasicMaterial({ color: 0x626262, transparent: true, opacity: 0, depthWrite: false });
    const GRID = mk(gl, gridMat); scene.add(GRID); S.gridMat = gridMat;

    /* ---------- construction sequence: stage tags ----------
       Every mesh of a level / surroundings group gets a stage spec: channel (S.bld.u, set by the engine from P.build),
       delay d and window w inside that channel, mode (0 rise in y, 1 grow in xyz, 2 clad: revealed per 1.2 m tile in
       the fragment shader) and a pivot. Stagger keys run from the rear-left corner (dnC), or from the PRP outside. */
    const CH = { so: 1, slab: 2, frame: 3, envB: 4, fitB: 5, env: 6, fit: 7, out: 8 };
    S.CH = CH;
    function spec(cat, li, p, ord) {
      const env = li ? CH.env : CH.envB, fit = li ? CH.fit : CH.fitB;
      const W = (a, b) => (li === 0 ? [a, b] : li === 1 ? [a * 0.9, b * 0.9] : [a * 0.9 + 0.1, b * 0.9 + 0.1]);   // level 1 trails level 0
      let ch, a, b, sp = 0.5, mode = 1;
      switch (cat) {
        case 'slab': ch = CH.slab; a = li * 0.3; b = a + 0.4; sp = 0; mode = 0; break;
        case 'frame': ch = CH.frame; a = li * 0.25; b = a + 0.5; mode = 0; break;
        case 'stair': ch = CH.frame; a = li * 0.25 + 0.2; b = a + 0.3; sp = 0.7; break;
        case 'wall': [a, b] = W(0, 0.55); return { ch: env, d: a, w: b - a, mode: 2, piv: [H, 0, 0] };
        case 'ceil': [a, b] = W(0, 0.3); return { ch: fit, d: a, w: b - a, mode: 2, piv: [0, p[1], 0] };
        case 'court': return { ch: CH.out, d: 0.05, w: 0.7, mode: 2, piv: [0, p[1], 1] };
        case 'wallx': ch = env; [a, b] = W(0.3, 0.6); sp = 0.3; break;
        case 'pane': ch = env; [a, b] = W(0.45, 0.85); sp = 0.6; break;
        case 'rail': ch = env; [a, b] = W(0.55, 0.85); break;
        case 'fascia': ch = env; [a, b] = W(0.78, 0.95); mode = 0; break;
        case 'logo': ch = env; [a, b] = W(0.9, 1); sp = 0; break;
        case 'dl': ch = fit; [a, b] = W(0.05, 0.35); break;
        case 'out': ch = CH.out; a = 0.1; b = 1; sp = 0.55; mode = 0; if (ord === undefined) ord = Math.min(1, Math.hypot(p[0], p[2]) / PLAN.ringR); break;
        case 'prp': ch = CH.out; a = 0; b = 0.2; sp = 0; break;
        default: ch = fit; [a, b] = W(0.3, 0.75);                  // fixtures: racks, tables, counters, mannequins, signs
      }
      const k = ord === undefined ? dnC(p[0], p[2]) : ord;
      return { ch, d: a + (b - a) * sp * k, w: (b - a) * (1 - sp), mode, piv: p };
    }
    S.spec = spec;
    root.updateMatrixWorld(true);
    {
      const LI = new Map([[FB, 0], [F0, 1], [F1, 2], [OB, 0], [O0, 1], [O1, 2]]), ppl = new Set(S.people), bb = new T.Box3();
      LI.forEach((li, G) => G.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh) return;
        let p = o, st = null;
        while (p && p !== G) { if (ppl.has(p)) return; if (!st && p.userData.st) st = p.userData.st; p = p.parent; }
        st = st || {};
        let piv = st.piv;
        if (!piv) { bb.setFromObject(o); piv = [(bb.min.x + bb.max.x) / 2, bb.min.y, (bb.min.z + bb.max.z) / 2]; }
        o.userData.bs = spec(st.cat || (G.parent === OUT ? 'out' : 'fix'), li, piv, st.ord);
      }));
      // instanced: downlights / LED panels per instance, garments with their rack
      const inst = (im, specs) => {
        const aB = new Float32Array(specs.length * 4), aP = new Float32Array(specs.length * 3);
        specs.forEach((s, i) => { aB.set([s.ch, s.d, s.w, s.mode], i * 4); aP.set(s.piv, i * 3); });
        im.geometry.setAttribute('aB', new T.InstancedBufferAttribute(aB, 4)); im.geometry.setAttribute('aP', new T.InstancedBufferAttribute(aP, 3));
      };
      [[S.downlightsB, 0, 4.565], [S.downlights, 1, 4.565], [S.leds, 2, 4.58]].forEach(([d, li, y]) => {
        const specs = d.pts.map((p) => spec('dl', li, [p[0], y, p[1]]));
        [d.mesh, d.halo, d.trim].forEach((im) => im && inst(im, specs));
      });
      [[gsB, 0], [gs0, 1], [gs1, 2]].forEach(([gs, li]) => inst(gs.mesh, gs.list.map((g) => spec('fix', li, [g.px, 0, g.pz]))));
    }

    /* ---------- merge static meshes per material (draw-call budget) ---------- */
    function mergeStatic(group) {
      group.updateMatrixWorld(true);
      const buckets = new Map();
      group.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.userData.dyn) return;
        let p = o.parent; while (p && p !== group) { if (p.userData.noBp) return; p = p.parent; }
        const key = o.material.uuid + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0);
        if (!buckets.has(key)) buckets.set(key, []);
        buckets.get(key).push(o);
      });
      let saved = 0;
      buckets.forEach((list) => {
        if (list.length < 2) return;
        const pos = [], nor = [], uv = [], sB = [], sP = [];
        list.forEach((o) => {
          const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
          pos.push(g.attributes.position.array); nor.push(g.attributes.normal.array);
          uv.push(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2));
          const n = g.attributes.position.count, s = o.userData.bs, b4 = new Float32Array(n * 4), p3 = new Float32Array(n * 3);   // stage spec per vertex
          if (s) for (let i = 0; i < n; i++) { b4.set([s.ch, s.d, s.w, s.mode], i * 4); p3.set(s.piv, i * 3); }
          sB.push(b4); sP.push(p3);
          g.dispose();
        });
        const cat = (arrs) => { let n = 0; arrs.forEach((a) => (n += a.length)); const out = new Float32Array(n); let k = 0; arrs.forEach((a) => { out.set(a, k); k += a.length; }); return out; };
        const mg = new T.BufferGeometry();
        mg.setAttribute('position', new T.BufferAttribute(cat(pos), 3));
        mg.setAttribute('normal', new T.BufferAttribute(cat(nor), 3));
        mg.setAttribute('uv', new T.BufferAttribute(cat(uv), 2));
        mg.setAttribute('aB', new T.BufferAttribute(cat(sB), 4)); mg.setAttribute('aP', new T.BufferAttribute(cat(sP), 3));
        const mm = new T.Mesh(mg, list[0].material);
        mm.castShadow = list[0].castShadow; mm.receiveShadow = list[0].receiveShadow; mm.userData.bp = false;
        list.forEach((o) => o.parent.remove(o));
        group.add(mm); saved += list.length - 1;
      });
      return saved;
    }
    S.merged = [FB, F0, F1, OB, O0, O1].reduce((n, g) => n + mergeStatic(g), 0);
    // shadow casters per level (the engine switches them so one level never shadows another)
    S.casters = { B: [], 0: [], 1: [] };
    [[FB, 'B'], [F0, 0], [F1, 1]].forEach(([g, k]) => g.traverse((o) => { if ((o.isMesh || o.isInstancedMesh) && o.castShadow) S.casters[k].push(o); }));

    /* ---------- soft contact shadow under every person (one instanced quad set per level group) ---------- */
    {
      const bm = bas({ color: 0x000000, map: blobTex(), transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const bg = new T.PlaneGeometry(0.9, 0.7); bg.rotateX(-Math.PI / 2);
      const by = new Map();
      S.people.forEach((f) => { if (f.parent) { if (!by.has(f.parent)) by.set(f.parent, []); by.get(f.parent).push(f); } });
      S.blobs = [];
      by.forEach((list, par) => { const im = new T.InstancedMesh(bg, bm, list.length); im.userData.bp = false; im.frustumCulled = false; im.renderOrder = 1; par.add(im); S.blobs.push({ im, list }); });
      const bm4 = new T.Matrix4(), bp = new T.Vector3(), bs = new T.Vector3(), bq = new T.Quaternion();
      S.updateBlobs = () => S.blobs.forEach(({ im, list }) => {
        list.forEach((f, i) => { const v = f.visible && f.parent.visible ? f.scale.x : 0; bm4.compose(bp.set(f.position.x, 0.006, f.position.z), bq, bs.set(v, v, v)); im.setMatrixAt(i, bm4); });
        im.instanceMatrix.needsUpdate = true;
      });
    }

    /* ---------- stage specs onto meshes the merge left alone (pivot -> object space), then patch their materials ---------- */
    root.updateMatrixWorld(true);
    {
      const v = new T.Vector3();
      [FB, F0, F1, OB, O0, O1].forEach((G) => G.traverse((o) => {
        const s = o.userData.bs; if (!o.isMesh || o.isInstancedMesh || !s || o.geometry.attributes.aB) return;
        const g = (o.geometry = o.geometry.clone()), n = g.attributes.position.count, b4 = new Float32Array(n * 4), p3 = new Float32Array(n * 3);
        const lp = s.mode === 2 ? [s.piv[0], o.worldToLocal(v.set(0, s.piv[1], 0)).y, s.piv[2]] : o.worldToLocal(v.set(...s.piv)).toArray();
        for (let i = 0; i < n; i++) { b4.set([s.ch, s.d, s.w, s.mode], i * 4); p3.set(lp, i * 3); }
        g.setAttribute('aB', new T.BufferAttribute(b4, 4)); g.setAttribute('aP', new T.BufferAttribute(p3, 3));
      }));
      const mats = new Set([M.screenOn, M.screenOff]);
      scene.traverse((o) => {
        if (!o.isMesh || !o.geometry.attributes.aB) return;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => mats.add(m));
        if (o.castShadow) o.customDepthMaterial = S.bldDepth;
      });
      mats.forEach((m) => { m.onBeforeCompile = bldPatch; m.needsUpdate = true; });
    }

    /* ---------- lighting ---------- */
    scene.environment = E0;
    /* Physically based set-up (renderer.physicallyCorrectLights): spots in candela, hemisphere ~pi x legacy.
       Everything below is fed through S.lights base values; the engine scales them by P.lights. */
    const hemi = new T.HemisphereLight(0xfffaf5, 0xb3ada4, 0); hemi.userData.base = 1.45; scene.add(hemi);       // ground colour = floor bounce
    const key = new T.DirectionalLight(0xfff8ef, 0.0); key.userData.base = 0.85; key.position.set(14, 40, 20); key.target.position.set(0, 0, -11);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 5, far: 90 });
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; key.shadow.radius = 4;
    scene.add(key, key.target);
    // a few wide, soft ceiling spots per level (cone 60 deg, full penumbra, decay 2); range stops them reaching the next level
    const mkSpot = (col, x, y, z, base) => { const l = new T.SpotLight(col, 0, 11, 1.05, 1, 2); l.position.set(x, y, z); l.target.position.set(x, y - 4, z); l.userData.base = base; scene.add(l, l.target); return l; };
    const NEU = 0xfff6ee, WARM = 0xffe7cf;
    const spots = [
      mkSpot(NEU, -8, 4.4, -9, 32), mkSpot(NEU, 8, 4.4, -3, 32), mkSpot(NEU, CX, 4.4, -20, 32),
      mkSpot(WARM, -6, 9.4, -8, 30), mkSpot(WARM, 8, 9.4, -12, 30), mkSpot(WARM, CX, 9.4, -21, 30),
      mkSpot(NEU, -6, -0.6, -8, 30), mkSpot(NEU, 8, -0.6, -13, 30),
    ];
    const pOut = new T.PointLight(0xf0f4ff, 0, 36, 2); pOut.userData.base = 150; pOut.position.set(-2, 7, 8); scene.add(pOut);
    const spot = new T.SpotLight(0xfff2de, 0, 22, 0.42, 0.6, 2); spot.position.set(0, 12, 0); spot.userData.base = 110; scene.add(spot, spot.target);
    S.lights = { hemi, key, spots, pOut, spot };

    // focus reticle
    const ret = new T.Group();
    const rm = new T.MeshBasicMaterial({ color: 0xd9bf98, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide });
    const r1 = new T.Mesh(new T.RingGeometry(0.9, 0.93, 64), rm); r1.rotation.x = -Math.PI / 2;
    const r2g = new T.RingGeometry(1.15, 1.17, 64, 1, 0, Math.PI * 0.4);
    const r2 = new T.Group();
    for (let k = 0; k < 3; k++) { const a = new T.Mesh(r2g, rm); a.rotation.x = -Math.PI / 2; a.rotation.z = k * Math.PI * 2 / 3; r2.add(a); }
    ret.add(r1, r2); scene.add(ret);
    S.reticle = { g: ret, r2, mat: rm };

    allMats.forEach((m) => { if (m.isMeshStandardMaterial && m.envMapIntensity === 1) m.envMapIntensity = m.metalness > 0.5 ? 0.8 : 0.26; });
    S.allMats = allMats;
    S.solidGroups = [FB, F0, F1, OUT];
    S.scene = scene;
    return scene;
  };
})();
