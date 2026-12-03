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

  // front façade: a gentle convex curve to the mall corridor
  const ARC_C = -40, ARC_R = 46;
  const arcZ = (x) => ARC_C + Math.sqrt(ARC_R * ARC_R - x * x);
  S.arcZ = arcZ;

  function footprint(hole) {
    const s = new T.Shape();
    s.moveTo(-18, 26); s.lineTo(18, 26); s.lineTo(18, -arcZ(18));
    for (let x = 17; x >= -18; x -= 1) s.lineTo(x, -arcZ(x));
    s.lineTo(-18, 26);
    if (hole) {
      const p = new T.Path();
      p.moveTo(-7, 8); p.lineTo(7, 8); p.lineTo(7, -1); p.lineTo(-7, -1); p.lineTo(-7, 8);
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
  function flat(shape, mat, y, flipDown) {
    const g = new T.ShapeGeometry(shape, 24);
    g.rotateX(-Math.PI / 2);
    const m = new T.Mesh(g, mat);
    m.position.y = y; m.receiveShadow = true; m.userData.bp = false;
    return m;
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

  /* ---------------- façade ---------------- */
  function facade(parent, M, h, door) {
    for (let x = -18; x < 18; x += 4) {
      const x0 = x, x1 = x + 4, z0 = arcZ(x0), z1 = arcZ(x1);
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, len = Math.hypot(x1 - x0, z1 - z0);
      const ry = Math.atan2(-(z1 - z0), x1 - x0);
      box(parent, 0.09, h, 0.14, M.darkSteel, x0, h / 2, z0, { ry });
      if (door && Math.abs(mx) < 2.5) {
        // entrance portal
        box(parent, len, 0.32, 0.22, M.darkSteel, mx, 3.0, mz, { ry });
        plane(parent, len, h - 3.16, M.glass, mx, 3.16 + (h - 3.16) / 2, mz, ry, { bp: true });
        // sliding leaves parked open
        plane(parent, 1.1, 2.84, M.glass, mx - 1.35, 1.42, mz - 0.25, ry, { bp: true });
        plane(parent, 1.1, 2.84, M.glass, mx + 1.35, 1.42, mz - 0.25, ry, { bp: true });
      } else {
        plane(parent, len, h, M.glass, mx, h / 2, mz, ry, { bp: true });
        // bulkhead
        box(parent, len, 0.12, 0.05, M.darkSteel, mx, 0.06, mz, { ry });
      }
    }
    box(parent, 0.09, h, 0.14, M.darkSteel, 18, h / 2, arcZ(18));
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
      manq: std({ color: 0xf6f4f0, roughness: 0.12, metalness: 0.0, envMapIntensity: 1.35 }),
      ao: bas({ color: 0x000000, map: aoRectTex(), transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      aoLin: bas({ color: 0x000000, map: aoLinTex(), transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
      screenOff: std({ color: 0x0d0f12, roughness: 0.2, metalness: 0.5 }),
      screenOn: bas({ color: 0xa9c1d6 }),
      curtain: std({ color: 0xcdbfa9, roughness: 1, side: T.DoubleSide }),
      red: std({ color: 0xb3221c, roughness: 0.35 }),
      light: bas({ color: 0xffffff }),
      warmLight: bas({ color: 0xfff1dc }),
    };
    M.floor.map.repeat.set(1 / 1.2, 1 / 1.2);
    S.M = M;

    const root = new T.Group(); scene.add(root);
    const F0 = new T.Group(); const F1 = new T.Group(); const ROOF = new T.Group(); const OUT = new T.Group();
    root.add(F0, F1, OUT); F1.add(ROOF);
    S.F0 = F0; S.F1 = F1; S.ROOF = ROOF; S.OUT = OUT;
    const gs0 = makeGarmentSystem(F0), gs1 = makeGarmentSystem(F1);

    /* ---------- outside: mall corridor ---------- */
    const cor = new T.Mesh(new T.PlaneGeometry(200, 140), M.corridor);
    cor.rotation.x = -Math.PI / 2; cor.position.set(0, -0.26, 0); cor.receiveShadow = true; cor.userData.bp = false; OUT.add(cor);
    // neighbouring units (dark, out of focus)
    [[-31, 1], [31, 1], [-48, 1], [48, 1]].forEach(([x]) => {
      box(OUT, 16, 11, 30, M.mall, x, 5.25, -11, { bp: false });
      const glow = plane(OUT, 12, 0.08, M.warmLight, x, 3.3, 4.05, 0); glow.material = M.warmLight;
    });
    [[-24, -34], [24, -34]].forEach(([x, z]) => cyl(OUT, 0.5, 14, M.mall, x, 6.75, z, { bp: false, seg: 20 }));
    // entrance ramp + handrails
    const ramp = box(F0, 4.2, 0.06, 3.3, M.stone, 0, -0.125, 7.75, { rx: 0.076 });
    [-2.1, 2.1].forEach((x) => { box(F0, 0.04, 0.04, 3.3, M.steel, x, 0.82, 7.75, { rx: 0.076, cast: true }); cyl(F0, 0.025, 0.9, M.steel, x, 0.35, 9.2); cyl(F0, 0.025, 0.9, M.steel, x, 0.45, 6.4); });

    /* ---------- floor 0 shell ---------- */
    const s0 = slab(footprint(false), 0.25, [M.floor, M.stone]); s0.receiveShadow = true; F0.add(s0);
    box(F0, 36.3, 4.6, 0.3, M.wallP, 0, 2.3, -26);
    box(F0, 0.3, 4.6, 26 + arcZ(18), M.wallPs, -18, 2.3, (-26 + arcZ(18)) / 2);
    box(F0, 0.3, 4.6, 26 + arcZ(18), M.wallPs, 18, 2.3, (-26 + arcZ(18)) / 2);
    const c0 = flat(footprint(true), M.ceil, 4.58); F0.add(c0);
    const wallAO = (G) => { aoStrip(G, M, 0, -25.85, 35.7, 0); aoStrip(G, M, -17.85, -11.8, 28.2, Math.PI / 2); aoStrip(G, M, 17.85, -11.8, 28.2, -Math.PI / 2); };
    wallAO(F0);
    facade(F0, M, 4.6, true);
    // downlights (round, recessed) — instanced
    const dl = [];
    for (let x = -16.5; x <= 16.5; x += 3) for (let z = -24; z <= 2; z += 3) {
      if (x > -7.6 && x < 7.6 && z > -8.6 && z < 1.6) continue;
      if (z > arcZ(x) - 1) continue;
      dl.push([x, z]);
    }
    const dlGeo = new T.CircleGeometry(0.26, 24); dlGeo.rotateX(Math.PI / 2);
    const dlMat = reg(new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), {});
    const dlm = new T.InstancedMesh(dlGeo, dlMat, dl.length); dlm.userData.bp = false;
    const m4 = new T.Matrix4();
    dl.forEach((p, i) => { m4.makeTranslation(p[0], 4.565, p[1]); dlm.setMatrixAt(i, m4); dlm.setColorAt(i, new T.Color(0x222222)); });
    F0.add(dlm);
    S.downlights = { mesh: dlm, n: dl.length, th: dl.map(() => rnd() * 0.85) };

    /* ---------- floor 0 contents ---------- */
    // atrium plinth with mannequins
    box(F0, 4.4, 0.2, 1.9, M.stone, -1.5, 0.1, -4, { cast: true });
    aoPatch(F0, M, -1.5, -4, 5.0, 2.5);
    S.mannequins = [
      mannequin(F0, M, -2.9, -4, 0.25, 0x111111, true),
      mannequin(F0, M, -1.5, -4.1, 0, 0xe4ddd1, false),
      mannequin(F0, M, -0.1, -4, -0.25, 0x9c8463, true),
    ];
    // WOMAN racks (left) — conceptual
    [-15.5, -11.5].forEach((x) => [-5, -11, -17].forEach((z) => rack(F0, gs0, M, x, z, 3.6, true, 1.55, GARM, x === -11.5 && z === -11 ? 'messy' : null)));
    // MAN racks (right)
    [11.5, 15.5].forEach((x) => [-5, -11].forEach((z) => rack(F0, gs0, M, x, z, 3.6, true)));
    // sale clothes on separate racks — no discount signage
    const SALE = [0x6b6157, 0x9c8463, 0x2d3a4a, 0xd7cfc2, 0x7a2e2e, 0x3c4335, 0xb8a58a, 0x1b1b1d];
    [-17, -19.6].forEach((z) => rack(F0, gs0, M, 13.6, z, 3.8, false, 1.4, SALE));
    S.tables0 = [table(F0, M, -6.5, -12.5), table(F0, M, 6.5, -12.5)];
    // cash desk wall + 8 staffed counters
    const zl = new T.Mesh(new T.PlaneGeometry(2.6, 0.81), bas({ map: zaraLogoTex('#6f6c68'), transparent: true, toneMapped: true }));
    zl.position.set(0, 3.15, -25.83); zl.userData.bp = false; F0.add(zl);
    S.counters0 = [];
    for (let i = 0; i < 8; i++) {
      const x = -8.75 + i * 2.5;
      box(F0, 2.2, 1.05, 0.8, M.stone, x, 0.525, -23.2, { cast: true });
      aoPatch(F0, M, x, -23.2, 2.7, 1.3);
      box(F0, 2.24, 0.03, 0.84, M.stone, x, 1.065, -23.2);
      const scr = box(F0, 0.42, 0.28, 0.03, M.screenOff, x - 0.5, 1.3, -23.35, { rx: -0.25, bp: false });
      const staff = figure(0x141414, 0x1d1d1d, true); staff.position.set(x - 0.1, 0, -24.35); staff.rotation.y = 0; F0.add(staff);
      const pool = new T.Mesh(new T.CircleGeometry(1.2, 32), bas({ color: 0xffe2b8, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }));
      pool.material.userData.skip = true; pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.012, -22.2); pool.userData.bp = false; F0.add(pool);
      scr.userData.dyn = true; pool.userData.dyn = true; S.counters0.push({ x, scr, staff, pool });
    }
    // queue stanchions + rope lanes
    const postRows = [-19, -16];
    postRows.forEach((z) => {
      for (let x = -5; x <= 5; x += 2) {
        cyl(F0, 0.03, 0.95, M.steel, x, 0.475, z, { cast: true, seg: 10 });
        cyl(F0, 0.16, 0.03, M.steel, x, 0.015, z, { seg: 20 });
        if (x < 5) { const rp = box(F0, 1.94, 0.035, 0.035, M.rope, x + 1, 0.86, z, { cast: true }); }
      }
    });
    // queue slots — serpentine through the lanes
    S.queueSlots = [];
    for (let x = 4.2; x >= -4.2; x -= 0.85) S.queueSlots.push([x * -1, -20.4, Math.PI]);
    for (let x = -4.2; x <= 4.2; x += 0.85) S.queueSlots.push([x * -1, -17.5, Math.PI / 2]);
    for (let x = -4.2; x <= 4.2; x += 0.85) S.queueSlots.push([x, -14.6, -Math.PI / 2]);
    S.queue0 = S.queueSlots.map((s, i) => {
      const f = figure(pick(CUST), pick([0x2b2b2d, 0x3a3e45, 0x8a7d6d, 0xd8d0c4, 0x1f2a36]), false);
      f.position.set(s[0] + (rnd() - 0.5) * 0.15, 0, s[1] + (rnd() - 0.5) * 0.2); f.rotation.y = s[2] + (rnd() - 0.5) * 0.8;
      f.visible = false; F0.add(f); return f;
    });
    // lift (floor 0) + dimensional sign
    function lift(parent) {
      box(parent, 2.3, 2.75, 0.08, M.darkSteel, -15, 1.375, -25.82);
      box(parent, 0.79, 2.45, 0.04, M.steel, -15.4, 1.225, -25.76, { cast: true });
      box(parent, 0.79, 2.45, 0.04, M.steel, -14.6, 1.225, -25.76, { cast: true });
      box(parent, 0.08, 0.3, 0.03, M.steel, -13.7, 1.15, -25.8);
    }
    lift(F0);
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
    liftSign.position.set(-12.3, 2.0, -25.83); liftSign.userData.bp = false; F0.add(liftSign);
    // floor-0 staff walkers & browsers
    S.walkers = [];
    function walker(parent, path, speed, staff, floor) {
      const f = staff ? figure(0x121212, 0x1a1a1a, true) : figure(pick(CUST), pick([0x2b2b2d, 0x3a3e45, 0x8a7d6d, 0xd8d0c4]), false);
      parent.add(f);
      const pts = path.map((p) => new T.Vector3(p[0], 0, p[1]));
      let L = 0; const segs = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const l = a.distanceTo(b); segs.push({ a, b, l, s: L }); L += l; }
      const w = { f, segs, L, speed, off: rnd() * L, staff, floor };
      S.walkers.push(w); return w;
    }
    S.staff0 = [
      walker(F0, [[-13.5, -2], [-13.5, -19], [-9.6, -19], [-9.6, -2]], 0.9, true, 0),
      walker(F0, [[13.5, -2.5], [13.5, -14], [9.6, -14], [9.6, -2.5]], 0.85, true, 0),
      walker(F0, [[-8, -8], [8, -8.6], [8, -14.5], [-8, -14.5]], 1.0, true, 0),
      walker(F0, [[10, -16], [16.5, -16], [16.5, -21], [10, -21]], 0.7, true, 0),
    ];
    for (let i = 0; i < 6; i++) {
      const x = (rnd() < 0.5 ? -1 : 1) * (9 + rnd() * 7), z = -3 - rnd() * 16;
      walker(F0, [[x, z], [x + (rnd() - 0.5) * 2, z - 3], [x + (rnd() - .5) * 3, z - 1]], 0.35, false, 0);
    }
    // the “dust & marks” clothes on the floor (shown when untidy)
    S.fallen = [];
    [[-11.1, -9.6, 0.4], [-11.9, -12.6, 1.2], [-11.3, -12.0, 2.2]].forEach(([x, z, r]) => {
      const g = box(F0, 0.5, 0.03, 0.42, cmat(pick(GARM), 0.95), x, 0.016, z, { ry: r, bp: false, cast: true }); g.userData.dyn = true; S.fallen.push(g);
    });
    // stair to floor 1 (inside atrium)
    for (let i = 0; i < 25; i++) box(F0, 2.4, 0.2, 0.34, M.stone, 5.3, 0.1 + i * 0.2, -0.3 - i * 0.31, { cast: true });
    const stairSide = box(F0, 0.06, 1.0, 8.2, M.glass, 4.08, 2.9, -4.1, { rx: Math.atan2(5, 7.75) }); stairSide.material = M.glass;
    box(F0, 0.05, 0.05, 9.3, M.steel, 4.08, 3.4, -4.1, { rx: Math.atan2(5, 7.75) });

    /* ---------- floor 1 (built at local y=0; lifted to y=5) ---------- */
    const s1 = slab(footprint(true), 0.4, [M.floor, M.stone]); s1.receiveShadow = true; F1.add(s1);
    box(F1, 36.3, 4.6, 0.3, M.oakW, 0, 2.3, -26);
    box(F1, 0.3, 4.6, 26 + arcZ(18), M.oakWs, -18, 2.3, (-26 + arcZ(18)) / 2);
    box(F1, 0.3, 4.6, 26 + arcZ(18), M.oakWs, 18, 2.3, (-26 + arcZ(18)) / 2);
    facade(F1, M, 4.6, false);
    wallAO(F1);
    // façade fascia + ZARA lettering
    for (let x = -18; x < 18; x += 2) {
      const x0 = x, x1 = x + 2, z0 = arcZ(x0), z1 = arcZ(x1);
      box(F1, Math.hypot(x1 - x0, z1 - z0) + 0.02, 1.3, 0.3, M.fascia, (x0 + x1) / 2, 5.25, (z0 + z1) / 2 + 0.05, { ry: Math.atan2(-(z1 - z0), x1 - x0), cast: true });
    }
    const logo = new T.Mesh(new T.PlaneGeometry(3.9, 1.22), bas({ map: zaraLogoTex('#0d0d0d'), transparent: true }));
    logo.position.set(0, 5.23, arcZ(0) + 0.22); logo.userData.bp = false; F1.add(logo);
    S.logo = logo;
    // glass balustrade around atrium
    [[0, -8, 14, 0], [-7, -3.5, 9, 1], [7, -3.5, 9, 1], [0, 1, 14, 0]].forEach(([x, z, l, rot], k) => {
      if (k === 0) { // leave stair opening at x 4..6.5
        [[-1.5, 11], [6.75, 0.5]].forEach(([cx, ll]) => { plane(F1, ll, 1.05, M.glass, cx, 0.53, z, 0, { bp: true }); box(F1, ll, 0.05, 0.07, M.steel, cx, 1.08, z); });
        return;
      }
      plane(F1, l, 1.05, M.glass, x, 0.53, z, rot ? Math.PI / 2 : 0, { bp: true });
      box(F1, rot ? 0.07 : l, 0.05, rot ? l : 0.07, M.steel, x, 1.08, z);
    });
    // roof (oak ceiling with linear LED panels) — hidden for the cut-away model
    const c1 = flat(footprint(false), M.oakC, 4.6); ROOF.add(c1);
    const ledGeo = new T.BoxGeometry(1.25, 0.03, 0.32);
    const leds = [];
    for (let x = -15; x <= 15; x += 3.6) for (let z = -23; z <= 2; z += 3.4) if (z < arcZ(x) - 1.2) leds.push([x, z]);
    const ledm = new T.InstancedMesh(ledGeo, reg(new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), {}), leds.length); ledm.userData.bp = false;
    leds.forEach((p, i) => { m4.makeTranslation(p[0], 4.58, p[1]); ledm.setMatrixAt(i, m4); ledm.setColorAt(i, new T.Color(0x222222)); });
    ROOF.add(ledm);
    S.leds = { mesh: ledm, n: leds.length, th: leds.map(() => 0.1 + rnd() * 0.85) };
    const roofTop = flat(footprint(false), M.mall, 5.92); ROOF.add(roofTop);

    lift(F1);
    // fire extinguisher beside the lift (stainless sleeve)
    cyl(F1, 0.17, 0.62, M.steel, -13.25, 0.31, -25.45, { cast: true });
    cyl(F1, 0.12, 0.6, M.red, -13.25, 0.66, -25.45, { cast: true });
    cyl(F1, 0.05, 0.12, M.red, -13.25, 1.0, -25.45);
    const fes = new T.Mesh(new T.PlaneGeometry(0.22, 0.22), bas({ map: textTex(128, 128, (g) => { g.fillStyle = '#9fd28a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#b3221c'; g.fillRect(8, 8, 112, 112); g.fillStyle = '#fff'; g.fillRect(40, 30, 22, 70); g.fillRect(70, 40, 30, 8); g.fillRect(70, 60, 30, 8); }) }));
    fes.position.set(-13.25, 2.0, -25.83); fes.userData.bp = false; F1.add(fes);
    S.extinguisher = [-13.25, 5.7, -25.45];
    // evacuation plan in acrylic frame
    box(F1, 0.72, 0.98, 0.03, M.glass, -11.7, 1.6, -25.8);
    const evac = new T.Mesh(new T.PlaneGeometry(0.62, 0.87), bas({ map: evacTex() })); evac.position.set(-11.7, 1.6, -25.78); evac.userData.bp = false; F1.add(evac);
    S.evac = [-11.7, 6.6, -25.78];

    // self-checkout wall (oak + stainless)
    const scSign = new T.Mesh(new T.PlaneGeometry(4, 0.5), bas({ transparent: true, map: letteringTex([{ t: 'SELF CHECKOUT', f: '500 96px "Inter", Arial', x: 512, y: 64, a: 'center', c: '#4a3520' }], { w: 1024, h: 128, shadow: true }) }));
    scSign.position.set(10, 2.75, -25.82); scSign.userData.bp = false; F1.add(scSign);
    S.selfCheck = [];
    [7.6, 10, 12.4].forEach((x, i) => {
      box(F1, 1.6, 0.95, 0.72, M.steel, x, 0.475, -25.4, { cast: true });
      aoPatch(F1, M, x, -25.3, 2.1, 1.1);
      box(F1, 0.5, 0.06, 0.4, M.darkSteel, x - 0.2, 0.96, -25.4);
      const scr = box(F1, 0.62, 0.4, 0.04, M.black, x, 1.7, -25.8, { bp: false });
      const face = plane(F1, 0.56, 0.34, M.screenOn, x, 1.7, -25.775, 0);
      box(F1, 0.12, 0.18, 0.06, M.stone, x + 0.5, 1.07, -25.45, { rx: -0.4, bp: false });
      S.selfCheck.push(x);
    });
    // staffed counters on floor 1 (6)
    S.counters1 = [];
    for (let i = 0; i < 6; i++) {
      const x = -4.5 + i * 1.8;
      box(F1, 1.6, 1.05, 0.8, M.oakT, x, 0.525, -23.2, { cast: true });
      aoPatch(F1, M, x, -23.2, 2.1, 1.3);
      const scr = box(F1, 0.4, 0.27, 0.03, M.screenOff, x - 0.35, 1.3, -23.35, { rx: -0.25, bp: false });
      const open = i === 2 || i === 3;
      if (open) { scr.material = M.screenOn; const st = figure(0x141414, 0x1d1d1d, true); st.position.set(x, 0, -24.3); F1.add(st); }
      S.counters1.push({ x, scr });
    }
    // fitting rooms (female) along left wall
    for (let k = 0; k <= 8; k++) box(F1, 2.4, 2.5, 0.08, M.oakT, -16.8, 1.25, -22 + k * 1.5, { cast: true });
    for (let k = 0; k < 8; k++) {
      const cur = new T.Mesh(new T.PlaneGeometry(1.42, 2.3, 8, 1), M.curtain);
      const p = cur.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 14) * 0.035);
      cur.geometry.computeVertexNormals();
      cur.position.set(-15.62, 1.2, -21.25 + k * 1.5); cur.rotation.y = Math.PI / 2; cur.userData.bp = false; cur.castShadow = true; F1.add(cur);
    }
    box(F1, 0.3, 0.5, 12.2, M.oakT, -15.5, 2.75, -16);
    const frSign = new T.Mesh(new T.PlaneGeometry(3.2, 0.4), bas({ transparent: true, map: letteringTex([{ t: 'FITTING ROOMS', f: '500 80px "Inter", Arial', x: 512, y: 64, a: 'center', c: '#2c2016' }], { w: 1024, h: 128 }) }));
    frSign.position.set(-15.34, 2.75, -11.6); frSign.rotation.y = Math.PI / 2; frSign.userData.bp = false; F1.add(frSign);
    // returns & exchange desk
    box(F1, 1.0, 1.05, 3.2, M.oakT, 14.6, 0.525, -6.5, { cast: true });
    aoPatch(F1, M, 14.6, -6.5, 1.5, 3.7);
    box(F1, 1.04, 0.03, 3.24, M.stone, 14.6, 1.065, -6.5);
    const rtSign = new T.Mesh(new T.PlaneGeometry(2.4, 0.4), bas({ transparent: true, map: letteringTex([{ t: 'RETURNS', f: '500 84px "Inter", Arial', x: 512, y: 64, a: 'center', c: '#2c2016' }], { w: 1024, h: 128 }) }));
    rtSign.position.set(17.83, 2.7, -6.5); rtSign.rotation.y = -Math.PI / 2; rtSign.userData.bp = false; F1.add(rtSign);
    const rtStaff = figure(0x141414, 0x1d1d1d, true); rtStaff.position.set(15.6, 0, -6.2); rtStaff.rotation.y = -Math.PI / 2; F1.add(rtStaff);
    // racks floor 1
    [-12.4, -9.4].forEach((x) => [-6, -12, -18].forEach((z) => rack(F1, gs1, M, x, z, 3.6, true)));
    [9, 12.4].forEach((x) => [-12, -17.5].forEach((z) => rack(F1, gs1, M, x, z, 3.6, true)));
    // kids (lower rails)
    [11.8, 14.8].forEach((x) => rack(F1, gs1, M, x, -1.2, 2.6, true, 1.15, [0xe2dbcf, 0xb8a58a, 0x9aa0a6, 0x2d3a4a, 0xd7cfc2, 0x8c7b66]));
    // T-shirt table (pricing chapter)
    S.tteeTable = table(F1, M, -1.2, -14, 2.6, 1.1, 'oak');
    table(F1, M, 3.2, -14, 1.9, 0.95, 'oak');
    // floor-1 people: female staff near fitting rooms (positions A) / spread across floor (B)
    S.femaleStaff = [
      { a: [-14.6, -12.8], b: [-8.2, -8.6] },
      { a: [-14.7, -16.4], b: [1.5, -17.6] },
      { a: [-14.5, -20.2], b: [9.4, -9.2] },
    ].map((p) => { const f = figure(0x121212, 0x1a1a1a, true, true); f.position.set(p.a[0], 0, p.a[1]); f.rotation.y = Math.PI / 2; F1.add(f); return { f, ...p }; });
    S.staff1 = [
      walker(F1, [[-7.6, -10], [-7.6, -20], [-11, -20.5], [-11, -9.6]], 0.8, true, 1),
    ];
    for (let i = 0; i < 5; i++) {
      const x = (rnd() < 0.5 ? -1 : 1) * (8 + rnd() * 6), z = -9 - rnd() * 10;
      walker(F1, [[x, z], [x + (rnd() - .5) * 2, z - 2.5], [x + (rnd() - .5) * 2, z + 1]], 0.3, false, 1);
    }
    [[7.6, -24.4], [10.3, -24.5]].forEach(([x, z]) => { const f = figure(pick(CUST), 0x2b2b2d, false); f.position.set(x, 0, z); f.rotation.y = Math.PI; F1.add(f); });
    [[0, -21.4], [0.2, -20.4], [-0.1, -19.4], [-1.5, -22]].forEach(([x, z]) => { const f = figure(pick(CUST), pick([0x2b2b2d, 0x8a7d6d]), false); f.position.set(x, 0, z); f.rotation.y = Math.PI; F1.add(f); });

    /* ---------- Diwali poster outside (on an easel) ---------- */
    const ep = new T.Group(); ep.position.set(5.6, -0.25, 9.4); ep.rotation.y = -0.45; F0.add(ep);
    cyl(ep, 0.02, 1.7, M.darkSteel, -0.32, 0.8, -0.12, { rx: 0.12 }); cyl(ep, 0.02, 1.7, M.darkSteel, 0.32, 0.8, -0.12, { rx: 0.12 }); cyl(ep, 0.02, 1.6, M.darkSteel, 0, 0.75, -0.32, { rx: -0.25 });
    const pst = new T.Mesh(new T.PlaneGeometry(0.7, 1.05), bas({ map: posterTex() })); pst.position.set(0, 1.12, -0.06); pst.rotation.x = -0.12; pst.userData.bp = false; ep.add(pst);
    S.poster = [5.6, 1.0, 9.4];

    gs0.build(); gs1.build();
    S.gs0 = gs0; S.gs1 = gs1;
    S.messy = gs0.list.filter((g) => g.tag === 'messy').filter((g, i) => i % 3 === 0).map((g) => ({ ...g, rx: (rnd() - 0.5) * 0.32, rz: (rnd() - 0.5) * 0.28, dy: -rnd() * 0.12 }));

    /* ---------- blueprint line work ---------- */
    root.updateMatrixWorld(true);
    function edges(group, filterFig) {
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
    // exclude people (figures) & roof from line work
    [...S.queue0, ...S.walkers.map((w) => w.f), ...S.femaleStaff.map((s) => s.f), ...S.counters0.map((c) => c.staff)].forEach((f) => (f.userData.noBp = true));
        ROOF.userData.noBp = true;
    { const moving = new Set([...S.walkers.map((w) => w.f), ...S.femaleStaff.map((s) => s.f)]); S.idlePeople = S.people.filter((f) => !moving.has(f)); }
    const e0 = edges(F0), e1 = edges(F1);
    const lineMat0 = new T.LineBasicMaterial({ color: 0xc4ced5, transparent: true, opacity: 0, depthWrite: false });
    const lineMat1 = lineMat0;
    const mk = (arr, mat) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(arr, 3)); const l = new T.LineSegments(g, mat); l.frustumCulled = false; return l; };
    const W0 = mk(e0, lineMat0), W1 = mk(e1, lineMat1);
    const WIRE = new T.Group(); const WF0 = new T.Group(); const WF1 = new T.Group();
    WF0.add(W0); WF1.add(W1); WIRE.add(WF0, WF1); scene.add(WIRE);
    S.WIRE = WIRE; S.WF0 = WF0; S.WF1 = WF1; S.wireMat = lineMat0;
    // 2D plan: floor-level segments of floor 0, flattened, ordered back-to-front like a scan
    const segs = [];
    for (let i = 0; i < e0.length; i += 6) {
      const y0 = e0[i + 1], y1 = e0[i + 4];
      if (Math.abs(y0) < 0.03 && Math.abs(y1) < 0.03) segs.push([e0[i], e0[i + 2], e0[i + 3], e0[i + 5]]);
    }
    // stair footprint
    segs.push([4.1, 0, 6.5, 0], [6.5, 0, 6.5, -7.8], [6.5, -7.8, 4.1, -7.8], [4.1, -7.8, 4.1, 0]);
    // atrium outline (dashed feel via short segments)
    for (let x = -7; x < 7; x += 0.6) { segs.push([x, -8, x + 0.3, -8], [x, 1, x + 0.3, 1]); }
    for (let z = -8; z < 1; z += 0.6) { segs.push([-7, z, -7, z + 0.3], [7, z, 7, z + 0.3]); }
    segs.sort((a, b) => Math.min(a[1], a[3]) - Math.min(b[1], b[3]));
    const pl = [];
    segs.forEach((s) => pl.push(s[0], 0.03, s[1], s[2], 0.03, s[3]));
    const planMat = new T.LineBasicMaterial({ color: 0xe8eef2, transparent: true, opacity: 0, depthWrite: false });
    const PLAN = mk(pl, planMat); scene.add(PLAN);
    S.PLAN = PLAN; S.planMat = planMat; S.planCount = pl.length / 3;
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
    S.merged = mergeStatic(F0) + mergeStatic(F1) + mergeStatic(OUT);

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
    const p0a = new T.PointLight(0xfff3e3, 0, 26, 1.6); p0a.position.set(-9, 4.1, -10);
    const p0b = new T.PointLight(0xfff3e3, 0, 26, 1.6); p0b.position.set(9, 4.1, -14);
    const p0c = new T.PointLight(0xfff3e3, 0, 20, 1.6); p0c.position.set(0, 4.2, -21);
    const p1a = new T.PointLight(0xffe4c4, 0, 26, 1.6); p1a.position.set(-9, 9.0, -14);
    const p1b = new T.PointLight(0xffe4c4, 0, 26, 1.6); p1b.position.set(9, 9.0, -14);
    const pOut = new T.PointLight(0xffe8cc, 0, 30, 1.4); pOut.position.set(0, 7, 14);
    scene.add(p0a, p0b, p0c, p1a, p1b, pOut);
    const spot = new T.SpotLight(0xfff2de, 0, 22, 0.42, 0.6, 1.2); spot.position.set(0, 12, 0); scene.add(spot, spot.target);
    S.lights = { hemi, key, pts: [p0a, p0b, p0c, p1a, p1b], pOut, spot };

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
    S.solidGroups = [F0, F1, OUT];
    S.scene = scene;
    return scene;
  };
})();
