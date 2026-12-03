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
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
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
    g.strokeStyle = 'rgba(150,145,138,.55)'; g.lineWidth = 2.5; g.strokeRect(1, 1, w - 2, h - 2);
  }, [1 / 1.2, 1 / 1.2]);

  const oak = (rx, ry) => canvasTex(512, 512, (g, w, h) => {
    for (let p = 0; p < 4; p++) {
      const x0 = p * 128;
      g.fillStyle = `hsl(31,${38 + rnd() * 8}%,${53 + rnd() * 6}%)`;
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
  }, [rx, ry]);

  const panels = (rx, ry) => canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#dedcd8'; g.fillRect(0, 0, w, h);
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, 'rgba(255,255,255,.06)'); grd.addColorStop(1, 'rgba(0,0,0,.04)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(120,118,112,.45)'; g.fillRect(0, 0, 2, h);
  }, [rx, ry]);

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
  }, [0.8, 0.6]);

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
  function corridorShape(w) {
    const outer = [], inner = [];
    FCURVE.forEach((p) => { const q = inward(p, w); if (withinRing(p) && withinRing(q)) { outer.push(p); inner.push(q); } });
    const s = new T.Shape();
    outer.forEach((p, i) => (i ? s.lineTo(p[0], -p[1]) : s.moveTo(p[0], -p[1])));
    inner.reverse().forEach((p) => s.lineTo(p[0], -p[1]));
    s.closePath();
    return s;
  }

  /* ---------------- people ----------------
     Articulated, vertex-coloured humans (skin, hair, shoes, jointed
     limbs, gait cycle). Deliberately unlike the mannequins, which are
     glossy, faceless, hairless and mounted on chrome stands.            */
  const matCache = {};
  const cmat = (hex, r = 0.85) => matCache[hex + '_' + r] || (matCache[hex + '_' + r] = std({ color: hex, roughness: r }));
  const CUST = [0xe9e4dc, 0x2b2b2d, 0x8a7d6d, 0x4b5563, 0xc9b8a0, 0x6b6157, 0x1f2a36, 0xa39a8f, 0x7a2e2e, 0x3f4a3a, 0xd8d0c4, 0xb8893a, 0x5b6f86];
  const pick = (a) => a[(rnd() * a.length) | 0];
  const SKIN = [0x8d5a3b, 0xa06b47, 0xb27c57, 0xc48f69, 0x7a4b30, 0x96633f, 0xc99b76];
  const HAIR = [0x0d0a08, 0x15100c, 0x1d140e, 0x2e2118];
  const BOTTOMS = [0x2f3f57, 0x26323f, 0x3b4a60, 0x1c1c1e, 0xcbbfa9, 0x5a5048, 0x2b2b2d];
  const SHOES = [0xe9e7e2, 0x1a1a1a, 0x1a1a1a, 0x5e4230, 0xd9d4cc];

  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _s = new T.Vector3(), _p = new T.Vector3(), _c = new T.Color();
  // merge parts into one geometry with per-vertex colour: [geo, hex, x,y,z, rx,ry,rz, sx,sy,sz]
  function bake(parts) {
    const pos = [], nor = [], uv = [], col = [];
    parts.forEach(([geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1]) => {
      const g = geo.index ? geo.toNonIndexed() : geo.clone();
      _e.set(rx, ry, rz); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
      g.applyMatrix4(_m);
      _c.setHex(hex).convertSRGBToLinear();
      const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv ? g.attributes.uv.array : null;
      for (let i = 0; i < P.length; i++) { pos.push(P[i]); nor.push(N[i]); }
      for (let i = 0; i < P.length / 3; i++) { col.push(_c.r, _c.g, _c.b); uv.push(U ? U[i * 2] : 0, U ? U[i * 2 + 1] : 0); }
      g.dispose();
    });
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    out.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    out.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    return out;
  }
  const lathe = (pts, seg = 18) => new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), seg);
  const PG = {
    thigh: new T.CylinderGeometry(0.078, 0.058, 0.44, 12),
    shin: new T.CylinderGeometry(0.056, 0.038, 0.44, 12),
    knee: new T.SphereGeometry(0.058, 10, 8),
    shoe: new T.CapsuleGeometry(0.046, 0.15, 4, 10),
    deltoid: new T.SphereGeometry(0.062, 12, 8),
    upper: new T.CylinderGeometry(0.054, 0.044, 0.3, 12),
    elbow: new T.SphereGeometry(0.043, 10, 6),
    fore: new T.CylinderGeometry(0.041, 0.03, 0.27, 12),
    hand: new T.SphereGeometry(0.04, 10, 8),
    pelvis: new T.CylinderGeometry(0.15, 0.155, 0.2, 18),
    neck: new T.CylinderGeometry(0.045, 0.05, 0.13, 12),
    head: new T.SphereGeometry(0.1, 22, 16),
    hairCap: new T.SphereGeometry(0.106, 22, 12, 0, Math.PI * 2, 0, 1.78),
    longHair: new T.CapsuleGeometry(0.075, 0.2, 4, 10),
    bun: new T.SphereGeometry(0.052, 12, 8),
    nose: new T.ConeGeometry(0.014, 0.04, 6),
    ear: new T.SphereGeometry(0.02, 8, 6),
    badge: new T.BoxGeometry(0.075, 0.035, 0.01),
    lanyard: new T.BoxGeometry(0.012, 0.2, 0.006),
    dress: new T.CylinderGeometry(0.15, 0.27, 0.56, 20),
    kurta: new T.CylinderGeometry(0.155, 0.2, 0.42, 18),
    bag: new T.BoxGeometry(0.3, 0.33, 0.11),
    strap: new T.TorusGeometry(0.06, 0.006, 6, 16, Math.PI),
    torsoM: lathe([[0, 0], [0.15, 0], [0.145, 0.1], [0.15, 0.22], [0.172, 0.35], [0.188, 0.45], [0.182, 0.5], [0.12, 0.56], [0.06, 0.58], [0, 0.585]]),
    torsoF: lathe([[0, 0], [0.158, 0], [0.13, 0.12], [0.124, 0.2], [0.148, 0.31], [0.154, 0.39], [0.162, 0.46], [0.11, 0.525], [0.055, 0.545], [0, 0.55]]),
  };
  const pplMat = std({ vertexColors: true, roughness: 0.8, metalness: 0 });

  function person(o = {}) {
    const staff = !!o.staff;
    const fem = o.fem !== undefined ? o.fem : rnd() < 0.55;
    const skin = pick(SKIN), hair = pick(HAIR);
    const top = staff ? 0x141414 : o.top !== undefined && o.top !== null ? o.top : pick(CUST);
    const bot = staff ? 0x1b1b1b : o.bot !== undefined && o.bot !== null ? o.bot : pick(BOTTOMS);
    const shoe = staff ? 0x0f0f0f : pick(SHOES);
    const style = staff || !fem ? 'std' : pick(['std', 'std', 'dress', 'kurta']);
    const sleeve = staff || rnd() < 0.45 ? top : skin;
    const thighCol = style === 'dress' ? top : bot, shinCol = style === 'dress' ? skin : bot;
    const bag = !staff && rnd() < (o.bagP !== undefined ? o.bagP : 0.3);

    const g = new T.Group(); const root = new T.Group(); g.add(root);
    root.scale.setScalar((fem ? 0.94 : 1.0) * (0.95 + rnd() * 0.09));
    const sh = fem ? 1.375 : 1.4;
    const parts = [
      [PG.pelvis, style === 'dress' ? top : bot, 0, 0.9, 0, 0, 0, 0, 1, 1, 0.7],
      [fem ? PG.torsoF : PG.torsoM, top, 0, 0.9, 0, 0, 0, 0, 1, 1, 0.62],
      [PG.neck, skin, 0, sh + 0.12, 0.005],
      [PG.head, skin, 0, sh + 0.245, 0.01, 0, 0, 0, 0.86, 1.1, 0.96],
      [PG.nose, skin, 0, sh + 0.235, 0.105, Math.PI / 2],
      [PG.ear, skin, 0.083, sh + 0.24, 0, 0, 0, 0, 0.5, 1, 0.8],
      [PG.ear, skin, -0.083, sh + 0.24, 0, 0, 0, 0, 0.5, 1, 0.8],
      [PG.hairCap, hair, 0, sh + 0.255, -0.006, -0.42, 0, 0, 0.88, 1.08, 0.98],
    ];
    if (fem && !staff && rnd() < 0.75) parts.push([PG.longHair, hair, 0, sh + 0.08, -0.06, 0.08, 0, 0, 1.55, 1, 0.55]);
    if (fem && (staff || rnd() < 0.5)) parts.push([PG.bun, hair, 0, sh + 0.3, -0.09]);
    if (style === 'dress') parts.push([PG.dress, top, 0, 0.64, 0, 0, 0, 0, 1, 1, 0.78]);
    if (style === 'kurta') parts.push([PG.kurta, top, 0, 0.76, 0, 0, 0, 0, 1, 1, 0.75]);
    if (staff) parts.push([PG.badge, 0xf2f0ec, 0.075, 1.27, 0.108], [PG.lanyard, 0x2a2a2a, 0.04, 1.36, 0.1, 0, 0, 0.35]);
    const body = new T.Mesh(bake(parts), pplMat);

    const legGeo = bake([
      [PG.thigh, thighCol, 0, -0.22, 0], [PG.knee, shinCol, 0, -0.44, 0.004],
      [PG.shin, shinCol, 0, -0.66, 0], [PG.shoe, shoe, 0, -0.865, 0.045, Math.PI / 2, 0, 0, 1, 1, 0.62],
    ]);
    const lL = new T.Mesh(legGeo, pplMat), lR = new T.Mesh(legGeo, pplMat);
    lL.position.set(0.085, 0.9, 0); lR.position.set(-0.085, 0.9, 0);

    const armParts = (withBag) => {
      const a = [[PG.deltoid, top, 0, 0, 0, 0, 0, 0, 1, 1, 0.9], [PG.upper, top, 0, -0.15, 0], [PG.elbow, sleeve, 0, -0.3, 0],
        [PG.fore, sleeve, 0, -0.435, 0.01], [PG.hand, skin, 0, -0.6, 0.012, 0, 0, 0, 0.62, 1.3, 0.85]];
      if (withBag) a.push([PG.strap, 0x8d7656, 0, -0.62, 0, 0, Math.PI / 2, 0], [PG.bag, 0xb59a74, 0, -0.84, 0]);
      return bake(a);
    };
    const aL = new T.Mesh(armParts(false), pplMat), aR = new T.Mesh(armParts(bag), pplMat);
    const ax = fem ? 0.19 : 0.205;
    aL.position.set(ax, sh, 0); aR.position.set(-ax, sh, 0);
    aL.rotation.z = 0.07; aR.rotation.z = bag ? -0.13 : -0.07;

    [body, lL, lR, aL, aR].forEach((m) => { m.castShadow = true; m.receiveShadow = true; m.userData.bp = false; root.add(m); });
    g.userData.rig = { root, lL, lR, aL, aR, bag, off: rnd() * 10 };
    g.userData.body = root; g.userData.noBp = true;
    S.people.push(g);
    return g;
  }
  S.people = [];
  // legacy signature used across the build
  function figure(top, bottom, staff, fem) { return person({ staff, top: staff ? null : top, bot: staff ? null : bottom, fem }); }
  // gait: ph = phase (rad), amp 0 = standing idle, 1 = full walk
  S.pose = function (f, ph, amp, t) {
    const r = f.userData.rig; if (!r) return;
    const s = Math.sin(ph);
    const idle = Math.sin(t * 1.3 + r.off) * 0.035 * (1 - amp);
    r.lL.rotation.x = s * 0.46 * amp; r.lR.rotation.x = -s * 0.46 * amp;
    r.aL.rotation.x = -s * 0.36 * amp + idle; r.aR.rotation.x = s * (r.bag ? 0.16 : 0.36) * amp - idle;
    r.root.position.y = Math.abs(Math.cos(ph)) * 0.018 * amp;
    r.root.rotation.y = Math.sin(t * 0.37 + r.off) * 0.06 * (1 - amp);
    r.root.rotation.z = Math.sin(ph) * 0.02 * amp;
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
    parent.add(m); return m;
  }
  function aoStrip(parent, M, x, z, len, ry, y = 0.004, depth = 0.9) {
    // ry: direction the strip extends away from the wall
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
    const m = new T.Mesh(new T.PlaneGeometry(len, depth), M.aoLin);
    m.rotation.x = -Math.PI / 2; m.position.z = depth / 2; m.userData.bp = false; m.renderOrder = 1;
    g.add(m); return g;
  }
  function makeGarmentSystem(parent) {
    const list = []; // {pos, ry, color, rail}
    return {
      add(x, y, z, ry, col, tag) { list.push({ x, y, z, ry, col, tag }); },
      build() {
        const geo = garmentGeo();
        const mat = S.garmentMat || (S.garmentMat = std({ color: 0xffffff, roughness: 0.93, vertexColors: true, map: fabricTex() }));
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
    const ry = alongZ ? 0 : Math.PI / 2;
    const dx = alongZ ? 0 : len / 2, dz = alongZ ? len / 2 : 0;
    cyl(parent, 0.022, h, M.steel, x - dx, h / 2, z - dz, { cast: true });
    cyl(parent, 0.022, h, M.steel, x + dx, h / 2, z + dz, { cast: true });
    box(parent, alongZ ? 0.035 : len, 0.035, alongZ ? len : 0.035, M.steel, x, h, z, { cast: true });
    box(parent, alongZ ? 0.5 : 0.08, 0.02, alongZ ? 0.08 : 0.5, M.steel, x - dx, 0.01, z - dz);
    box(parent, alongZ ? 0.5 : 0.08, 0.02, alongZ ? 0.08 : 0.5, M.steel, x + dx, 0.01, z + dz);
    aoPatch(parent, M, x, z, alongZ ? 1.0 : len + 0.5, alongZ ? len + 0.5 : 1.0);
    const n = Math.floor((len - 0.3) / 0.085);
    const base = pick(palette), alt = pick(palette);
    for (let i = 0; i < n; i++) {
      const t = -len / 2 + 0.15 + i * 0.085;
      const col = rnd() < 0.7 ? base : rnd() < 0.5 ? alt : pick(palette);
      gs.add(x + (alongZ ? 0 : t), h - 0.03, z + (alongZ ? t : 0), (alongZ ? Math.PI / 2 : 0) + (rnd() - 0.5) * 0.12, col, tag);
    }
  }
  function table(parent, M, x, z, w = 1.9, d = 0.95, top = 'stone') {
    box(parent, w, 0.78, d, top === 'oak' ? M.oakT : M.stone, x, 0.39, z, { cast: true });
    aoPatch(parent, M, x, z, w + 0.6, d + 0.6);
    const stacks = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const col = pick(GARM), hgt = 4 + ((rnd() * 4) | 0);
      for (let k = 0; k < hgt; k++)
        box(parent, 0.36, 0.035, 0.3, cmat(col, 0.95), x - w / 2 + 0.3 + i * (w - 0.6) / 3, 0.8 + k * 0.037, z - d / 4 + j * d / 2, { bp: false, cast: k === hgt - 1 });
      stacks.push([x - w / 2 + 0.3 + i * (w - 0.6) / 3, z - d / 4 + j * d / 2]);
    }
    return stacks;
  }
  /* Mannequins: glossy porcelain-white, faceless egg heads, no hair, stiff
     sculpted pose, mounted on a chrome rod and disc — read as fixtures. */
  const manqTorso = lathe([[0, 0], [0.15, 0], [0.128, 0.12], [0.12, 0.2], [0.145, 0.31], [0.152, 0.39], [0.158, 0.46], [0.1, 0.53], [0.045, 0.55], [0, 0.555]], 28);
  function mannequin(parent, M, x, z, ry, garment, dress) {
    const g = new T.Group(); g.position.set(x, 0.2, z); g.rotation.y = ry;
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
      box(parent, 0.09, h, 0.14, M.darkSteel, a[0], h / 2, a[1], { ry });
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
    }
    const e = FR[FR.length - 1];
    box(parent, 0.09, h, 0.14, M.darkSteel, e[0], h / 2, e[1]);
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
  function evacTex() {
    return textTex(512, 720, (g, w, h) => {
      g.fillStyle = '#dfe9cf'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#1d3a26'; g.lineWidth = 5; g.strokeRect(22, 22, w - 44, h - 44);
      g.fillStyle = '#1d2a20'; g.font = '700 30px Arial'; g.textAlign = 'center'; g.fillText('EMERGENCY EVACUATION PLAN', w / 2, 74);
      g.strokeStyle = '#2c3a30'; g.lineWidth = 2;
      for (let i = 0; i < 26; i++) { g.strokeRect(90 + rnd() * 300, 170 + rnd() * 320, 20 + rnd() * 60, 14 + rnd() * 50); }
      g.strokeRect(80, 150, 360, 380);
      g.fillStyle = '#b73a2f'; g.beginPath(); g.ellipse(260, 590, 60, 26, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = '700 18px Arial'; g.fillText('YOU ARE HERE', 260, 596);
      g.fillStyle = '#1d6b3a'; g.fillRect(64, 520, 110, 40); g.fillStyle = '#fff'; g.font = '700 24px Arial'; g.fillText('EXIT', 119, 549);
      g.fillStyle = '#1d2a20'; g.font = '700 26px Arial'; g.fillText('FIRST FLOOR', w / 2, 670);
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
    const M = {
      floor: std({ map: terrazzo(), color: 0xd4d4d4, roughness: 0.26, metalness: 0.0, envMapIntensity: 0.55 }),
      wallP: std({ map: panels(24, 1), color: 0xe4e4e4, roughness: 0.9 }),
      wallPs: std({ map: panels(18, 1), color: 0xe4e4e4, roughness: 0.9 }),
      wall: std({ color: 0xe2e0dc, roughness: 0.92 }),
      wallB: std({ color: 0xe6e4e0, roughness: 0.95 }),          // level -1: neutral pale, finish UNVERIFIED
      ceil: std({ color: 0xe0dedb, roughness: 1, side: T.DoubleSide }),
      oakW: std({ map: oak(9, 1), roughness: 0.62 }),
      oakWs: std({ map: oak(7, 1), roughness: 0.62 }),
      oakC: std({ map: oak(12, 9), roughness: 0.7, side: T.DoubleSide }),
      oakT: std({ map: oak(1, 1), roughness: 0.55 }),
      steel: std({ color: 0xc9ccd0, metalness: 1, roughness: 0.26 }),
      darkSteel: std({ color: 0x7b7f84, metalness: 1, roughness: 0.34 }),
      glass: std({ color: 0x9fb0b8, metalness: 0.85, roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide }),
      stone: std({ color: 0xe9e6e1, roughness: 0.55 }),
      fascia: std({ color: 0xd6d1c8, roughness: 0.75 }),
      black: std({ color: 0x121212, roughness: 0.55 }),
      rope: std({ color: 0x151515, roughness: 0.6 }),
      corridor: std({ color: 0x1a1816, roughness: 0.22, metalness: 0.0, envMapIntensity: 0.25 }),
      mall: std({ color: 0x141312, roughness: 0.8, envMapIntensity: 0.15 }),
      unit: std({ color: 0x100f0e, roughness: 0.85, envMapIntensity: 0.15 }),
      manq: std({ color: 0xf6f4f0, roughness: 0.12, metalness: 0.0, envMapIntensity: 1.35 }),
      ao: bas({ color: 0x000000, map: aoRectTex(), transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      aoLin: bas({ color: 0x000000, map: aoLinTex(), transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      screenOff: std({ color: 0x0d0f12, roughness: 0.2, metalness: 0.5 }),
      screenOn: bas({ color: 0xa9c1d6 }),
      curtain: std({ color: 0xcdbfa9, roughness: 1, side: T.DoubleSide }),
      red: std({ color: 0xb3221c, roughness: 0.35 }),
      light: bas({ color: 0xffffff }),
      warmLight: bas({ color: 0xfff1dc }),
      prp: bas({ color: 0xd9bf98 }),
      court: std({ color: 0x0b0a09, roughness: 1, envMapIntensity: 0.05 }),
    };
    M.floor.map.repeat.set(1 / 1.2, 1 / 1.2);
    S.M = M;

    const root = new T.Group(); scene.add(root);
    const FB = new T.Group(), F0 = new T.Group(), F1 = new T.Group(), ROOF = new T.Group(), OUT = new T.Group();
    const OB = new T.Group(), O0 = new T.Group(), O1 = new T.Group();
    root.add(FB, F0, F1, OUT); OUT.add(OB, O0, O1); F1.add(ROOF);
    S.FB = FB; S.F0 = F0; S.F1 = F1; S.ROOF = ROOF; S.OUT = OUT; S.OL = { '-1': OB, '0': O0, '1': O1 };
    const gsB = makeGarmentSystem(FB), gs0 = makeGarmentSystem(F0), gs1 = makeGarmentSystem(F1);
    const CX = 5.5;                                   // centre of the level-0/1 back-wall zone (illustrative)
    const H = PLAN.H.clear, FLOOR = PLAN.H.floor;

    /* ---------- shared shell pieces ---------- */
    const WALLS = [];
    const addRun = (arr) => { for (let i = 0; i < arr.length - 1; i++) WALLS.push([px(arr[i]), px(arr[i + 1])]); };
    addRun(PLAN.east); addRun(PLAN.west); WALLS.push([px(PLAN.west[PLAN.west.length - 1]), px(PLAN.east[0])]);
    function walls(G, mat) {
      WALLS.forEach(([a, b]) => {
        const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        let nx = dz / len, nz = -dx / len;
        if (!inPoly(mx + nx * 0.6, mz + nz * 0.6)) { nx = -nx; nz = -nz; }
        box(G, len + 0.3, H, 0.3, mat, mx, H / 2, mz, { ry: Math.atan2(-dz, dx) });
        aoStrip(G, M, mx + nx * 0.15, mz + nz * 0.15, len, Math.atan2(nx, nz));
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
        const m = new T.Mesh(g, M.stone); m.position.set(SC[0], i * rise - 0.16, SC[1]); m.castShadow = true; m.receiveShadow = true; G.add(m);
      }
      cyl(G, st.col, FLOOR, M.stone, SC[0], FLOOR / 2, SC[1], { seg: 24 });
      const pts = [];
      for (let i = 0; i <= 90; i++) { const u = i / 90, a = a0r + turn * u; pts.push(new T.Vector3(SC[0] + (STAIR_R - 0.05) * Math.cos(a), rise + u * (FLOOR - rise) + 0.95, SC[1] + (STAIR_R - 0.05) * Math.sin(a))); }
      const rail = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 120, 0.022, 6), M.steel); rail.userData.bp = false; rail.castShadow = true; G.add(rail);
    }
    // glass balustrade around the stair opening with a gap where the stair lands (gap centre in deg)
    function holeRail(G, gap) {
      const half = 17, rr = HOLE_R - 0.02;
      const gl = new T.Mesh(new T.CylinderGeometry(rr, rr, 1.05, 48, 1, true, (90 - gap + half) * Math.PI / 180, (360 - 2 * half) * Math.PI / 180), M.glass);
      gl.position.set(SC[0], 0.53, SC[1]); gl.userData.bp = false; G.add(gl);
      const pts = [];
      for (let i = 0; i <= 40; i++) { const a = (gap + half + (360 - 2 * half) * i / 40) * Math.PI / 180; pts.push(new T.Vector3(SC[0] + rr * Math.cos(a), 1.08, SC[1] + rr * Math.sin(a))); }
      const r = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 60, 0.025, 6), M.steel); r.userData.bp = false; G.add(r);
    }
    function downlights(G) {
      const dl = [];
      for (let x = -16.5; x <= 17.5; x += 3) for (let z = -24; z <= 12; z += 3) {
        if (!inPolyM(x, z, 0.9) || Math.hypot(x - SC[0], z - SC[1]) < HOLE_R + 0.7) continue;
        dl.push([x, z]);
      }
      const dlGeo = new T.CircleGeometry(0.26, 24); dlGeo.rotateX(Math.PI / 2);
      const dlMat = reg(new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), {});
      const dlm = new T.InstancedMesh(dlGeo, dlMat, dl.length); dlm.userData.bp = false;
      const m4 = new T.Matrix4();
      dl.forEach((p, i) => { m4.makeTranslation(p[0], 4.565, p[1]); dlm.setMatrixAt(i, m4); dlm.setColorAt(i, new T.Color(0x222222)); });
      G.add(dlm);
      return { mesh: dlm, n: dl.length, th: dl.map(() => rnd() * 0.85) };
    }
    function liftUnit(parent) {         // position ILLUSTRATIVE: on the north wall of the west wing
      const z = -13.0;
      box(parent, 2.3, 2.75, 0.08, M.darkSteel, -15, 1.375, z);
      box(parent, 0.79, 2.45, 0.04, M.steel, -15.4, 1.225, z + 0.06, { cast: true });
      box(parent, 0.79, 2.45, 0.04, M.steel, -14.6, 1.225, z + 0.06, { cast: true });
      box(parent, 0.08, 0.3, 0.03, M.steel, -13.7, 1.15, z + 0.02);
    }
    const labelTex = (t, w = 1024, h = 128, f = '500 44px "JetBrains Mono", monospace', c = '#b8c4cc') => letteringTex([{ t, f, x: w / 2, y: h / 2, a: 'center', c }], { w, h });

    /* ---------- surroundings (OUT): per level ---------- */
    const unitLabelMat = bas({ map: labelTex('NEIGHBOURING UNIT · tenant unverified'), transparent: true });
    const blockLabelMat = bas({ map: labelTex('STAIRCASE BLOCK', 1024, 128, '500 56px "JetBrains Mono", monospace', '#c4ced5'), transparent: true });
    const ringMat = new T.LineBasicMaterial({ color: 0xc4ced5, transparent: true, opacity: 0, depthWrite: false });
    S.ringMat = ringMat;
    function surroundings(G, lvl) {
      const cy = PLAN.corridorY[lvl], w = PLAN.corridorW[lvl];
      const cs = slab(corridorShape(w), 0.25, [M.corridor, M.mall]); cs.position.y = cy; cs.receiveShadow = true; G.add(cs);
      if (lvl === 0) {                                    // mall court floor (UNKNOWN extent), clipped at the 50 m ring
        const d = new T.Mesh(new T.CircleGeometry(PLAN.ringR, 96), M.court); d.rotation.x = -Math.PI / 2; d.position.y = cy - 0.06; d.receiveShadow = true; d.userData.bp = false; G.add(d);
        // provisional reference point marker
        cyl(G, 0.025, 2.4, M.prp, 0, 1.2, 0, { bp: false, seg: 8 });
        const ball = new T.Mesh(new T.SphereGeometry(0.1, 14, 10), M.prp); ball.position.set(0, 2.45, 0); ball.userData.bp = false; G.add(ball);
        const disc = new T.Mesh(new T.RingGeometry(0.18, 0.24, 32), M.prp); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.02; disc.userData.bp = false; G.add(disc);
      }
      // anonymous neighbouring units (positions ILLUSTRATIVE, tenants UNKNOWN)
      PLAN.units.forEach((deg) => {
        const a = deg * Math.PI / 180, r = CR + 6.5, ux = CC[0] + r * Math.cos(a), uz = CC[1] + r * Math.sin(a);
        if (Math.hypot(ux, uz) > PLAN.ringR + 2) return;
        const ug = new T.Group(); ug.position.set(ux, cy, uz); ug.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); G.add(ug);
        box(ug, 9, H, 12, M.unit, 0, H / 2, 0, { bp: true });
        plane(ug, 7, 3.0, M.glass, 0, 1.55, 6.03, 0, { bp: false });
        plane(ug, 7, 0.08, M.warmLight, 0, 3.3, 6.04, 0);
        plane(ug, 3.8, 0.475, unitLabelMat, 0, 3.95, 6.04, 0);
      });
      // mall staircase block, outside the store (INFERRED)
      const b = PLAN.block, p0 = px([b[0], b[1]]), p1 = px([b[2], b[3]]);
      box(G, p1[0] - p0[0], H, p1[1] - p0[1], M.unit, (p0[0] + p1[0]) / 2, cy + H / 2, (p0[1] + p1[1]) / 2, { bp: true });
      plane(G, 6, 0.75, blockLabelMat, (p0[0] + p1[0]) / 2, cy + 2.3, p1[1] + 0.03, 0);
      // 50 m ring (thin dashed line) at every level
      const rp = [];
      for (let k = 0; k < 180; k++) { const a = k / 180 * Math.PI * 2, a2 = a + Math.PI * 2 / 180 * 0.6; rp.push(PLAN.ringR * Math.cos(a), cy + 0.03, PLAN.ringR * Math.sin(a), PLAN.ringR * Math.cos(a2), cy + 0.03, PLAN.ringR * Math.sin(a2)); }
      const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(rp, 3));
      const rl = new T.LineSegments(rg, ringMat); rl.frustumCulled = false; G.add(rl);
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
    const s0 = slab(footprint(true), 0.25, [M.floor, M.stone]); s0.receiveShadow = true; F0.add(s0);
    walls(F0, M.wallP);
    F0.add(flat(footprint(true), M.ceil, 4.58));
    facade(F0, M, H, true);
    S.downlights = downlights(F0);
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
    box(F0, 4.4, 0.2, 1.9, M.stone, -2.4, 0.1, -3.2, { cast: true });
    aoPatch(F0, M, -2.4, -3.2, 5.0, 2.5);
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
    for (let i = 0; i < 8; i++) {
      const x = CX - 6.65 + i * 1.9;
      box(F0, 1.7, 1.05, 0.8, M.stone, x, 0.525, -23.2, { cast: true });
      aoPatch(F0, M, x, -23.2, 2.2, 1.3);
      box(F0, 1.74, 0.03, 0.84, M.stone, x, 1.065, -23.2);
      const scr = box(F0, 0.42, 0.28, 0.03, M.screenOff, x - 0.4, 1.3, -23.35, { rx: -0.25, bp: false });
      const staff = figure(0x141414, 0x1d1d1d, true); staff.position.set(x - 0.1, 0, -24.35); staff.rotation.y = 0; F0.add(staff);
      const pool = new T.Mesh(new T.CircleGeometry(1.2, 32), bas({ color: 0xffe2b8, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
      pool.material.userData.skip = true; pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.012, -22.2); pool.userData.bp = false; F0.add(pool);
      scr.userData.dyn = true; pool.userData.dyn = true; S.counters0.push({ x, scr, staff, pool });
    }
    // queue stanchions + rope lanes
    [-19, -16].forEach((z) => {
      for (let x = -5; x <= 5; x += 2) {
        cyl(F0, 0.03, 0.95, M.steel, CX + x, 0.475, z, { cast: true, seg: 10 });
        cyl(F0, 0.16, 0.03, M.steel, CX + x, 0.015, z, { seg: 20 });
        if (x < 5) box(F0, 1.94, 0.035, 0.035, M.rope, CX + x + 1, 0.86, z, { cast: true });
      }
    });
    S.queueSlots = [];
    for (let x = 4.2; x >= -4.2; x -= 0.85) S.queueSlots.push([CX - x, -20.4, Math.PI]);
    for (let x = -4.2; x <= 4.2; x += 0.85) S.queueSlots.push([CX - x, -17.5, Math.PI / 2]);
    for (let x = -4.2; x <= 4.2; x += 0.85) S.queueSlots.push([CX + x, -14.6, -Math.PI / 2]);
    S.queue0 = S.queueSlots.map((s) => {
      const f = figure(pick(CUST), pick([0x2b2b2d, 0x3a3e45, 0x8a7d6d, 0xd8d0c4, 0x1f2a36]), false);
      f.position.set(s[0] + (rnd() - 0.5) * 0.15, 0, s[1] + (rnd() - 0.5) * 0.2); f.rotation.y = s[2] + (rnd() - 0.5) * 0.8;
      f.visible = false; F0.add(f); return f;
    });
    liftUnit(F0);
    const liftSign = new T.Mesh(new T.PlaneGeometry(1.5, 2.0), bas({
      transparent: true, map: letteringTex([
        { t: 'ELEVATOR', f: '600 112px "Inter", Arial', x: 80, y: 150, c: '#6c6a66' },
        { t: 'MAN', f: '700 50px "Inter", Arial', x: 210, y: 300 },
        { t: 'WOMAN', f: '700 50px "Inter", Arial', x: 210, y: 400 }, { t: '0', f: '700 46px Arial', x: 620, y: 400 },
        { t: 'WOMAN', f: '700 50px "Inter", Arial', x: 210, y: 500 }, { t: '1', f: '700 46px Arial', x: 620, y: 500 },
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
      const pts = path.map((p) => new T.Vector3(p[0], 0, p[1]));
      let L = 0; const segs = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const l = a.distanceTo(b); segs.push({ a, b, l, s: L }); L += l; }
      const w = { f, segs, L, speed, off: rnd() * L, staff };
      S.walkers.push(w); return w;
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
    const s1 = slab(footprint(true), 0.4, [M.floor, M.stone]); s1.receiveShadow = true; F1.add(s1);
    walls(F1, M.oakW);
    facade(F1, M, H, false);
    holeRail(F1, PLAN.stair.a0 + PLAN.stair.turn);
    // façade fascia + ZARA lettering
    for (let i = 0; i < FR.length - 1; i++) {
      const a = FR[i], b = FR[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      box(F1, len + 0.02, 1.3, 0.3, M.fascia, (a[0] + b[0]) / 2 + dz / len * 0.05, 5.25, (a[1] + b[1]) / 2 - dx / len * 0.05, { ry: Math.atan2(-dz, dx), cast: true });
    }
    {
      const a = FR[PLAN.doorSeg], b = FR[PLAN.doorSeg + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      const logo = new T.Mesh(new T.PlaneGeometry(3.9, 1.22), bas({ map: zaraLogoTex('#0d0d0d'), transparent: true }));
      logo.position.set((a[0] + b[0]) / 2 + dz / len * 0.22, 5.23, (a[1] + b[1]) / 2 - dx / len * 0.22); logo.rotation.y = Math.atan2(dz / len, -dx / len); logo.userData.bp = false; F1.add(logo);
      S.logo = logo;
    }
    // roof (oak ceiling with linear LED panels) — hidden for the cut-away model
    const c1 = flat(footprint(false), M.oakC, 4.6); ROOF.add(c1);
    const ledGeo = new T.BoxGeometry(1.25, 0.03, 0.32);
    const leds = [];
    for (let x = -15; x <= 17; x += 3.6) for (let z = -23; z <= 11; z += 3.4) if (inPolyM(x, z, 1.2)) leds.push([x, z]);
    const ledm = new T.InstancedMesh(ledGeo, reg(new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), {}), leds.length); ledm.userData.bp = false;
    const m4 = new T.Matrix4();
    leds.forEach((p, i) => { m4.makeTranslation(p[0], 4.58, p[1]); ledm.setMatrixAt(i, m4); ledm.setColorAt(i, new T.Color(0x222222)); });
    ROOF.add(ledm);
    S.leds = { mesh: ledm, n: leds.length, th: leds.map(() => 0.1 + rnd() * 0.85) };
    const roofTop = flat(footprint(false), M.mall, 5.92); ROOF.add(roofTop);

    liftUnit(F1);
    // fire extinguisher beside the lift (stainless sleeve)
    cyl(F1, 0.17, 0.62, M.steel, -13.25, 0.31, -12.85, { cast: true });
    cyl(F1, 0.12, 0.6, M.red, -13.25, 0.66, -12.85, { cast: true });
    cyl(F1, 0.05, 0.12, M.red, -13.25, 1.0, -12.85);
    const fes = new T.Mesh(new T.PlaneGeometry(0.22, 0.22), bas({ map: textTex(128, 128, (g) => { g.fillStyle = '#9fd28a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#b3221c'; g.fillRect(8, 8, 112, 112); g.fillStyle = '#fff'; g.fillRect(40, 30, 22, 70); g.fillRect(70, 40, 30, 8); g.fillRect(70, 60, 30, 8); }) }));
    fes.position.set(-13.25, 2.0, -13.03); fes.userData.bp = false; F1.add(fes);
    S.extinguisher = [-13.25, 5.7, -12.85];
    // evacuation plan: wall-mounted at "YOU ARE HERE", on a solid pier in the frontage, facing into the store
    {
      const a = FR[PLAN.doorSeg - 1], b = FR[PLAN.doorSeg + 1], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
      const ry = Math.atan2(-dz, dx), ix = -dz / len, iz = dx / len;        // ix,iz: unit vector into the store
      const iy = Math.atan2(ix, iz);
      box(F1, 1.1, H, 0.16, M.oakW, HERE[0], H / 2, HERE[1], { ry });
      box(F1, 0.72, 0.98, 0.03, M.glass, HERE[0] + ix * 0.11, 1.6, HERE[1] + iz * 0.11, { ry });
      const evac = new T.Mesh(new T.PlaneGeometry(0.62, 0.87), bas({ map: evacTex() })); evac.position.set(HERE[0] + ix * 0.13, 1.6, HERE[1] + iz * 0.13); evac.rotation.y = iy; evac.userData.bp = false; F1.add(evac);
      S.evac = [HERE[0] + ix * 0.13, FLOOR + 1.6, HERE[1] + iz * 0.13];
    }
    // self-checkout wall (oak + stainless), on the back wall
    const scSign = new T.Mesh(new T.PlaneGeometry(4, 0.5), bas({ transparent: true, map: letteringTex([{ t: 'SELF CHECKOUT', f: '500 96px "Inter", Arial', x: 512, y: 64, a: 'center', c: '#4a3520' }], { w: 1024, h: 128, shadow: true }) }));
    scSign.position.set(9, 2.75, -26.02); scSign.userData.bp = false; F1.add(scSign);
    S.selfCheck = [];
    [6.6, 9, 11.4].forEach((x) => {
      box(F1, 1.6, 0.95, 0.72, M.steel, x, 0.475, -25.6, { cast: true });
      aoPatch(F1, M, x, -25.5, 2.1, 1.1);
      box(F1, 0.5, 0.06, 0.4, M.darkSteel, x - 0.2, 0.96, -25.6);
      box(F1, 0.62, 0.4, 0.04, M.black, x, 1.7, -26.0, { bp: false });
      plane(F1, 0.56, 0.34, M.screenOn, x, 1.7, -25.975, 0);
      box(F1, 0.12, 0.18, 0.06, M.stone, x + 0.5, 1.07, -25.65, { rx: -0.4, bp: false });
      S.selfCheck.push(x);
    });
    // staffed counters on level 1 (6)
    S.counters1 = [];
    for (let i = 0; i < 6; i++) {
      const x = -3.0 + i * 1.5;
      box(F1, 1.3, 1.05, 0.8, M.oakT, x, 0.525, -23.2, { cast: true });
      aoPatch(F1, M, x, -23.2, 1.8, 1.3);
      const scr = box(F1, 0.4, 0.27, 0.03, M.screenOff, x - 0.3, 1.3, -23.35, { rx: -0.25, bp: false });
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
    box(F1, 1.0, 1.05, 3.2, M.oakT, 15.4, 0.525, -6.5, { cast: true });
    aoPatch(F1, M, 15.4, -6.5, 1.5, 3.7);
    box(F1, 1.04, 0.03, 3.24, M.stone, 15.4, 1.065, -6.5);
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
    const sB = slab(footprint(false), 0.25, [M.floor, M.stone]); sB.receiveShadow = true; FB.add(sB);
    walls(FB, M.wallB);
    FB.add(flat(footprint(true), M.ceil, 4.58));
    facade(FB, M, H, false);
    S.downlightsB = downlights(FB);
    stair(FB, PLAN.stair.a0 - PLAN.stair.turn);
    liftUnit(FB);
    const zlB = new T.Mesh(new T.PlaneGeometry(4.2, 1.05), bas({ transparent: true, map: letteringTex([
      { t: 'LEVEL −1 · WOMAN · KIDS', f: '600 64px "Inter", Arial', x: 512, y: 96, a: 'center', c: '#6f6d69' },
      { t: 'FINISH UNVERIFIED', f: '500 40px "JetBrains Mono", monospace', x: 512, y: 190, a: 'center', c: '#8a8782' }], { w: 1024, h: 256 }) }));
    zlB.position.set(CX, 2.6, -26.03); zlB.userData.bp = false; FB.add(zlB);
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
    [...S.queue0, ...S.walkers.map((w) => w.f), ...S.femaleStaff.map((s) => s.f), ...S.counters0.map((c) => c.staff)].forEach((f) => (f.userData.noBp = true));
    ROOF.userData.noBp = true;
    { const moving = new Set([...S.walkers.map((w) => w.f), ...S.femaleStaff.map((s) => s.f)]); S.idlePeople = S.people.filter((f) => !moving.has(f)); }
    const eB = edges(FB).concat(edges(OB)), e0f = edges(F0), e0o = edges(O0), e1 = edges(F1).concat(edges(O1));
    const e0 = e0f.concat(e0o);
    const lineMat = new T.LineBasicMaterial({ color: 0xc4ced5, transparent: true, opacity: 0, depthWrite: false });
    const mk = (arr, mat) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(arr, 3)); const l = new T.LineSegments(g, mat); l.frustumCulled = false; return l; };
    const WIRE = new T.Group(), WFB = new T.Group(), WF0 = new T.Group(), WF1 = new T.Group();
    WFB.add(mk(eB, lineMat)); WF0.add(mk(e0, lineMat)); WF1.add(mk(e1, lineMat)); WIRE.add(WFB, WF0, WF1); scene.add(WIRE);
    S.WIRE = WIRE; S.WFB = WFB; S.WF0 = WF0; S.WF1 = WF1; S.wireMat = lineMat;
    // 2D plan: level-0 floor-level segments (store + corridor/units/block at the corridor level), flattened, ordered back-to-front
    const segs = [];
    for (let i = 0; i < e0f.length; i += 6) {
      const y0 = e0f[i + 1], y1 = e0f[i + 4];
      if (Math.abs(y0) < 0.03 && Math.abs(y1) < 0.03) segs.push([e0f[i], e0f[i + 2], e0f[i + 3], e0f[i + 5]]);
    }
    for (let i = 0; i < e0o.length; i += 6) {
      const y0 = e0o[i + 1], y1 = e0o[i + 4], cy = PLAN.corridorY['0'];
      if (Math.abs(y0 - cy) < 0.03 && Math.abs(y1 - cy) < 0.03) segs.push([e0o[i], e0o[i + 2], e0o[i + 3], e0o[i + 5]]);
    }
    const arcSeg = (r, c, a0, a1, n, dash) => { for (let k = 0; k < n; k++) { const t0 = a0 + (a1 - a0) * k / n, t1 = a0 + (a1 - a0) * (k + (dash ? 0.6 : 1)) / n; segs.push([c[0] + r * Math.cos(t0), c[1] + r * Math.sin(t0), c[0] + r * Math.cos(t1), c[1] + r * Math.sin(t1)]); } };
    arcSeg(STAIR_R, SC, 0, Math.PI * 2, 36); arcSeg(PLAN.stair.col, SC, 0, Math.PI * 2, 12);
    arcSeg(PLAN.ringR, [0, 0], 0, Math.PI * 2, 120, true);
    for (let i = 0; i < FCURVE.length - 1; i += 2) { const a = inward(FCURVE[i], 3), b = inward(FCURVE[i + 1], 3); if (withinRing(a) && withinRing(b)) segs.push([a[0], a[1], b[0], b[1]]); }
    segs.sort((a, b) => Math.min(a[1], a[3]) - Math.min(b[1], b[3]));
    const pl = [];
    segs.forEach((s) => pl.push(s[0], 0.03, s[1], s[2], 0.03, s[3]));
    const planMat = new T.LineBasicMaterial({ color: 0xe8eef2, transparent: true, opacity: 0, depthWrite: false });
    const PLN = mk(pl, planMat); scene.add(PLN);
    S.PLAN = PLN; S.planMat = planMat; S.planCount = pl.length / 3;
    // blueprint grid
    const gl = [];
    for (let i = -60; i <= 60; i += 2) { gl.push(i, -0.27, -60, i, -0.27, 60, -60, -0.27, i, 60, -0.27, i); }
    const gridMat = new T.LineBasicMaterial({ color: 0x5d6b75, transparent: true, opacity: 0, depthWrite: false });
    const GRID = mk(gl, gridMat); scene.add(GRID); S.gridMat = gridMat;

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
        const pos = [], nor = [], uv = [];
        list.forEach((o) => {
          const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
          pos.push(g.attributes.position.array); nor.push(g.attributes.normal.array);
          uv.push(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2));
          g.dispose();
        });
        const cat = (arrs) => { let n = 0; arrs.forEach((a) => (n += a.length)); const out = new Float32Array(n); let k = 0; arrs.forEach((a) => { out.set(a, k); k += a.length; }); return out; };
        const mg = new T.BufferGeometry();
        mg.setAttribute('position', new T.BufferAttribute(cat(pos), 3));
        mg.setAttribute('normal', new T.BufferAttribute(cat(nor), 3));
        mg.setAttribute('uv', new T.BufferAttribute(cat(uv), 2));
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

    /* ---------- lighting ---------- */
    const pm = new T.PMREMGenerator(renderer);
    const env = new T.Scene();
    const eb = new T.Mesh(new T.BoxGeometry(60, 20, 60), new T.MeshBasicMaterial({ color: 0x3a3836, side: T.BackSide })); env.add(eb);
    [[0, 9.5, 0, 30, 30], [-20, 6, -10, 4, 14], [20, 6, -10, 4, 14], [0, 4, -29, 40, 3]].forEach(([x, y, z, w, d]) => {
      const p = new T.Mesh(new T.BoxGeometry(w, 0.2, d), new T.MeshBasicMaterial({ color: 0xffffff })); p.material.color.setScalar(1.7); p.position.set(x, y, z); env.add(p);
    });
    const floorEnv = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshBasicMaterial({ color: 0xcfcac2 })); floorEnv.rotation.x = -Math.PI / 2; floorEnv.position.y = -9.8; env.add(floorEnv);
    scene.environment = pm.fromScene(env, 0.035).texture;

    const hemi = new T.HemisphereLight(0xfffaf2, 0x3a3630, 0.0); scene.add(hemi);
    const key = new T.DirectionalLight(0xfff4e6, 0.0); key.position.set(14, 40, 20); key.target.position.set(0, 0, -11);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 5, far: 90 });
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
    scene.add(key, key.target);
    const p0a = new T.PointLight(0xfff3e3, 0, 26, 1.6); p0a.position.set(-8, 4.1, -7);
    const p0b = new T.PointLight(0xfff3e3, 0, 26, 1.6); p0b.position.set(9, 4.1, -12);
    const p0c = new T.PointLight(0xfff3e3, 0, 20, 1.6); p0c.position.set(CX, 4.2, -21);
    const p1a = new T.PointLight(0xffe4c4, 0, 26, 1.6); p1a.position.set(-8, 9.0, -8);
    const p1b = new T.PointLight(0xffe4c4, 0, 26, 1.6); p1b.position.set(9, 9.0, -13);
    const pBa = new T.PointLight(0xfff3e3, 0, 26, 1.6); pBa.position.set(-6, -0.9, -8);
    const pBb = new T.PointLight(0xfff3e3, 0, 26, 1.6); pBb.position.set(8, -0.9, -13);
    const pOut = new T.PointLight(0xffe8cc, 0, 30, 1.4); pOut.position.set(-2, 7, 8);
    scene.add(p0a, p0b, p0c, p1a, p1b, pBa, pBb, pOut);
    const spot = new T.SpotLight(0xfff2de, 0, 22, 0.42, 0.6, 1.2); spot.position.set(0, 12, 0); scene.add(spot, spot.target);
    S.lights = { hemi, key, pts: [p0a, p0b, p0c, p1a, p1b, pBa, pBb], pOut, spot };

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
