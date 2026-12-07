/* =====================================================================
   STORY — every beat of the briefing. All academic content comes from
   the group's deck "Zara POM Project Deck" (10 slides + notes).
   cam: p = camera position, l = look-at, via = fly-through waypoints
   st:  scene state (cascades from beat to beat)
   ===================================================================== */
(function () {
  const TAG = {
    photo: '<span class="tag photo">PHOTO</span>',
    visit: '<span class="tag visit">VISIT</span>',
    web: '<span class="tag web">WEBSITE</span>',
    src: '<span class="tag web">SOURCE</span>',
    ours: '<span class="tag ours">OUR ANALYSIS</span>',
    group: '<span class="tag group">GROUP LEVEL</span>',
    ai: '<span class="tag ai">AI-SUGGESTED</span>',
    verified: '<span class="tag verified">VERIFIED</span>',
    inferred: '<span class="tag inferred">INFERRED</span>',
    unknown: '<span class="tag unknown">UNKNOWN</span>',
    conflict: '<span class="tag conflict">CONFLICT</span>',
  };
  const DISC = 'photo-informed reconstruction · not an architectural plan or verified 1:1 replica';
  const kick = (t) => `<div class="kick r">${t}</div>`;
  const hl = (t) => `<div class="hl r">${t}</div>`;
  const it = (n, t, tags = '', sub = '') => `<div class="it r"><div class="n">${n}</div><div class="t">${tags}${t}${sub ? `<small>${sub}</small>` : ''}</div></div>`;
  const ex = (src, cap, stamp, tilt = 'a') => `<div class="ex tilt-${tilt} r"><img src="evidence/${src}" alt="${cap}"><div class="stamp">${stamp}</div><div class="cap">${cap}</div></div>`;
  const box = (inner) => `<div class="box">${inner}</div>`;
  const wave = () => { let s = ''; for (let i = 0; i < 56; i++) s += `<i class="${i % 9 === 4 || i % 9 === 5 ? 'ann' : ''}" style="animation-delay:${(-Math.random() * 1.2).toFixed(2)}s;animation-duration:${(0.7 + Math.random() * 0.9).toFixed(2)}s"></i>`; return `<div class="wave r">${s}</div>`; };
  const ctr = (open, maybe, total) => { let s = ''; for (let i = 0; i < total; i++) s += `<i class="${i < open ? 'open' : i < open + maybe ? 'maybe' : ''}">${i < open ? 'OPEN' : i < open + maybe ? '?' : ''}</i>`; return `<div class="ctr r">${s}</div>`; };
  const dots = (n, cls = '') => { let s = ''; for (let i = 0; i < n; i++) s += '<i></i>'; return `<div class="dots ${cls} r">${s}</div>`; };
  const meter = (l, lvl, v, hot) => { let s = ''; for (let i = 1; i <= 6; i++) s += `<i class="${i <= Math.floor(lvl) ? (hot ? 'hot' : 'on') : (i - lvl === 0.5 ? 'half' : '')}"></i>`; return `<div class="meter r"><div class="l">${l}</div><div class="pips">${s}</div><div class="v">${v}</div></div>`; };

  const SRC_VISIT = 'Source: Group store visit';
  const VISIT_NOTE = 'Photo = visible in our photographs · Visit = our own account · Zara, Phoenix Marketcity, Kurla · 1 Nov 2026, 4:50–5:30 pm';

  const CXC = 5.5, GY = -5.3, DIM = STORE.dims;      // GY: the blueprint drawing ground (STORE.GY)
  const chapters = ['PROLOGUE', 'THE TARGET', 'THE TERRAIN', 'THE EDGE', 'THE CREW', 'THE ATMOSPHERE', 'THE TECH', 'THE RECON BOARD', 'THE PRICE', 'THE NETWORK', 'THE PLAY', 'DEBRIEF'];

  const cues = [
    /* ============================== PROLOGUE ==============================
       A staged construction sequence driven by one scalar, st.build (0..8): blueprint, setting-out, slabs (after a
       plan-to-isometric dolly-zoom), frame, level -1 complete, envelope + fit-out of levels 0 and 1, surroundings. */
    {
      ch: 0, cam: { rig: { l: [0, GY, -7.5], fov: 8, tilt: 89.4, az: 0, r: 31 }, d: 0.1 },
      st: { build: 0, grid: 0, wire: 0, solid: 0, lights: 0, roof: 0, open: 3, queue: 12, spread: 0, tidy: 0, focusOn: 0, lb: 1, kn: 5 },
      panel: {
        pos: 'p-title', html: `<div class="ttl">
          <div class="pre r">INDITEX · TRENT · PRINCIPLES OF MANAGEMENT</div>
          <div class="zara"><span>Z</span><span>A</span><span>R</span><span>A</span></div>
          <div class="loc r">PHOENIX MARKETCITY · KURLA · MUMBAI</div>
          <div class="coord r">19.0866° N &nbsp; 72.8890° E &nbsp;·&nbsp; FIELD VISIT 01 NOV 2026 &nbsp;·&nbsp; 16:50–17:30</div>
          <div class="obj r">Operation Thread — objective: uncover the business strategy behind the store.</div>
          <div class="crew r">MADE BY JAISNAV MOHAPATRA</div>
          <div class="go r">PRESS → TO BEGIN THE BRIEFING</div></div>`,
      },
      notes: '<p><b>Open.</b> Introduce the group and the brief: a Principles of Management study of Zara, using one store — Phoenix Marketcity, Kurla — as the window into the company.</p><p>Controls: → / Space / clicker = next · ← = back · 1–9, 0 = jump to file · B = blackout · N = these notes.</p>',
    },
    /* ---- stage 1: blueprint (long-lens plan view, weighted strokes, corner-out) ---- */
    {
      ch: 0, cam: { rig: { l: [0, GY, -7.5], fov: 8, tilt: 89.4, az: 0, r: 29 }, d: 3.2 },
      st: { grid: 1, build: 1, lb: 1 }, tw: { build: [8, 0.6], grid: [2.5, 0] },
      panel: { pos: 'p-top-l', delay: 1200, html: box(`${kick('Schematic 01 · Photo-informed reconstruction')}${hl('Reconstructing the target')}<div class="tx r">The outline is traced from the posted evacuation plan (Exhibit C), which has no scale ${TAG.inferred} Dimensions use that inferred scale; none is measured. Materials follow our photographs. <b>Not an architectural plan or a verified 1:1 replica</b> — zone, lift and entrance positions are illustrative.</div>`) },
      labels: [
        { p: [1, 0, 3.4], t: 'ENTRANCE · position inferred' }, { p: [CXC, 0, -23.2], t: 'STAFFED COUNTERS' }, { p: [CXC, 0, -17.6], t: 'QUEUE LANES' },
        { p: [-15, 0, -11.4], t: 'LIFT · position illustrative' }, { p: [14.4, 0, 6.2], t: 'CIRCULAR STAIR · inferred' }, { p: [-11.5, 0, -4.2], t: 'WOMAN' },
        { p: [14, 0, -7.5], t: 'MAN' }, { p: [14.2, 0, -21.4], t: 'SALE RACKS' }, { p: [-6, 0, 5.4], t: 'MALL CORRIDOR' },
        { p: [(DIM.minX + DIM.maxX) / 2, GY, DIM.minZ - 2.6], t: `≈${Math.round(DIM.w)} m · inferred scale`, dim: true },
        { p: [DIM.minX - 2.6, GY, (DIM.minZ + DIM.maxZ) / 2], t: `≈${Math.round(DIM.d)} m · inferred scale`, dim: true },
      ],
      src: 'Outline: traced from Exhibit C (no scale) · ' + DISC,
      notes: '<p>Be explicit: this is a <b>photo-informed reconstruction</b>. The outline is traced from the photographed evacuation plan, which has no scale; nothing is measured, and the two dimension strings are read at that inferred scale. Zone, lift and entrance positions are illustrative. Heavier lines are walls, lighter ones fixtures, the faintest the mall around the store.</p>',
    },
    /* ---- stage 2 (new beat): setting-out ---- */
    {
      ch: 0, cam: { rig: { l: [0, GY, -1], fov: 8, tilt: 89.4, az: 0, r: 57 }, d: 3.6 },
      st: { build: 2, grid: 0.7 }, tw: { build: [6, 0.6], grid: [2, 0] },
      panel: { pos: 'p-top-l', delay: 1400, html: box(`${kick('Setting-out · illustrative')}${hl('Pegging out the plot')}
        <div class="tx r">Dashed lines peg out the traced outline, then a 50 m ring around the provisional reference point (PRP). Survey stakes mark the outline corners and the PRP.</div>
        <div class="items" style="margin-top:8px">
          ${it('', 'The PRP is the plan’s “YOU ARE HERE”, not a verified entrance', TAG.inferred)}
          ${it('', 'The outline comes from Exhibit C, which has no scale', TAG.inferred)}
          ${it('', 'The model is not geo-registered; its north is not known', TAG.unknown)}
        </div>`) },
      labels: [{ p: [0, GY, 0], t: 'PROVISIONAL REF POINT · UNVERIFIED' }, { p: [35.4, GY, -35.4], t: 'RING 50 m FROM THE PRP · illustrative' }],
      src: 'Outline: traced from Exhibit C (no scale) · ' + DISC,
      notes: '<p>Setting-out, as on a site: the outline and the 50 m study radius are pegged out before anything is built. Both are illustrative. The radius starts from a provisional reference point, because the real entrance position is not verified.</p>',
    },
    /* ---- stages 3 + 4: dolly-zoom from plan to isometric, then the slabs rise: -1, 0, 1 ---- */
    {
      ch: 0, cam: { rig: { l: [0, -1.5, -6.5], fov: 22, tilt: 35.264, az: 38, r: 27 }, d: 5, orbit: 0.01 },
      st: { build: 3, solid: 1, grid: 0.35 }, tw: { build: [5, 4.2], solid: [0.3, 0], grid: [3, 1] },
      panel: { pos: 'p-top-l', delay: 4600, html: box(`${kick('Schematic 02 · Three levels')}${hl('Levels −1, 0 and 1, one system')}
        <div class="tx r">Our visit recorded <b>two floors</b> linked by a <b>lift</b>; the lift sign shows levels 0 and 1 ${TAG.verified} A crew recollection adds a <b>lower level</b> ${TAG.inferred} A <b>ramp</b>, <b>self-checkout</b>, <b>staffed counters</b> and a <b>returns</b> section were also seen.</div>
        <div class="tx r" style="margin-top:8px">Level 1 departments: the lift sign says Woman, fitting rooms, returns, self-checkout; the crew recalls Man ${TAG.conflict} Both are kept; the conflict is not resolved.</div>`) },
      labels: [{ p: [-18.4, -5, 3], t: 'LEVEL −1 · WOMAN · KIDS (INFERRED)' }, { p: [-18.4, 0, 3], t: 'LEVEL 0 · WOMAN' }, { p: [-18.4, 5, 3], t: 'LEVEL 1 · CONFLICT' }],
      src: 'Source: Lift sign (Exhibit A) · crew recollection, 3 Dec 2026 · ' + DISC,
      notes: '<p>The camera tilts from the flat plan into an isometric view, and the three floor slabs rise one after another. Level 0 and 1 come from the lift sign and the posted plan; level −1 comes only from a crew recollection and is inferred. Level 1 departments conflict between the sign and the recollection — say so rather than pick one.</p>',
    },
    /* ---- stage 5 (new beat): frame ---- */
    {
      ch: 0, cam: { rig: { l: [0, 0, -7], fov: 26, tilt: 28, az: 22, r: 24 }, d: 4, orbit: 0.012 },
      st: { build: 4, grid: 0.2 }, tw: { build: [6.5, 0.5] },
      panel: { pos: 'p-top-l', delay: 2600, html: box(`${kick('Schematic 03 · Frame · illustrative')}${hl('A column grid on the plan’s bay lines')}
        <div class="tx r">Columns stand on the bay lines that cross the posted evacuation plan; studs follow the walls, level by level. No structural survey exists, so the grid is a construction diagram: it clears once the fit-out starts.</div>
        <div class="items" style="margin-top:8px">
          ${it('', 'Bay lines read from Exhibit C', TAG.inferred)}
          ${it('', 'Real columns, sizes and spacing', TAG.unknown)}
        </div>`) },
      src: 'Bay lines: Exhibit C (no scale) · ' + DISC,
      notes: '<p>The frame rises from the rear-left corner, one level after another. It is illustrative: the plan shows bay lines, but no structure is surveyed, so the columns are removed again before the fit-out.</p>',
    },
    /* ---- level -1 completes first (envelope + fit-out); the camera pauses on it from the lower corridor ---- */
    {
      ch: 0, cam: { p: [9, -2.3, 33], l: [0, -3.3, -10], fov: 34, d: 5 },
      st: { build: 5, lights: 1, kn: 60, grid: 0 }, tw: { build: [14, 2.2], lights: [0.3, 0], grid: [2, 0] },
      panel: { pos: 'p-top-l', delay: 4000, html: box(`${kick('Level −1 · lit and solid · inferred')}${hl('The lower level, built first')}
        <div class="tx r">Level −1 is clad and fitted out first; levels 0 and 1 wait above it as bare slabs and frame. It is drawn only from a crew recollection: “the bottom is women and kids” ${TAG.inferred}</div>
        <div class="items" style="margin-top:8px">
          ${it('', 'The lift sign lists <b>Kids</b> with no floor number, so the model puts Woman and Kids on this level', TAG.photo + TAG.inferred)}
          ${it('', 'The sign’s second Woman digit reads “1”; a “−1” would match the recollection exactly', TAG.conflict)}
          ${it('', 'Finish, ceiling height and the stair landing are not known', TAG.unknown)}
        </div>`) },
      labels: [{ p: [-9, -2.6, -8], t: 'WOMAN RACKS · illustrative' }, { p: [8, -2.6, -16], t: 'KIDS RACKS · illustrative' }, { p: [15.5, -1.2, 1.5], t: 'LEVEL −1 · inferred' }],
      src: 'Source: Lift sign (Exhibit A) · crew recollection, 3 Dec 2026 · ' + DISC,
      notes: '<p>The build pauses at the lowest level: walls, glazing, ceiling, lights, fixtures, then people. Say what the evidence is: the lift sign lists Kids without a floor number, and the crew recalls the bottom floor as women and kids. The digit on the sign reads “1”, not “−1” — that is a conflict we keep, not resolve. Finish and heights are unknown.</p>',
    },
    /* ---- stages 6 + 7 for levels 0 and 1: envelope (panels, panes, fascia, ZARA), then fit-out and people ---- */
    {
      ch: 0, cam: { rig: { l: [0, 2.5, -7], fov: 30, tilt: 24, az: -34, r: 24 }, d: 5, orbit: -0.012 },
      st: { build: 7, lights: 1, grid: 0, lb: 0, kn: 5 }, tw: { build: [16, 1], lights: [0.5, 0], grid: [2, 0] },
      panel: {
        pos: 'p-top-l', delay: 2600, html: box(`${kick('Evidence protocol')}${hl('Every claim carries its source')}
        <div class="items">
          ${it('', 'Visible in our photographs', TAG.photo)}
          ${it('', 'Our own account of the visit', TAG.visit)}
          ${it('', 'Official Zara websites (India, Singapore)', TAG.web)}
          ${it('', 'Ratings and labels that are our judgement', TAG.ours)}
          ${it('', 'Inditex figures that are group-wide, not India-only', TAG.group)}
          ${it('', 'Each model element is verified, inferred, unknown or in conflict', TAG.verified + TAG.inferred)}
        </div>`),
      },
      src: 'Field visit: Zara, Phoenix Marketcity, Kurla · 1 Nov 2026, 4:50–5:30 pm',
      notes: '<p>Explain the evidence tags once here — they appear on every finding through the rest of the briefing. The model status tags (verified, inferred, unknown, conflict) follow the evidence ledger. Behind the panel, levels 0 and 1 are clad (grey panels, oak, the curved glazing, then the fascia and ZARA letters) and fitted out; the lights warm up as they switch on, and people walk in.</p>',
    },
    /* ---- stage 8: surroundings, last ---- */
    {
      ch: 0, cam: { p: [0, 122, 44], l: [0, 0, 6], fov: 40, d: 4.5 },
      st: { build: 8, wire: 0.35, grid: 0.4, lights: 1 }, tw: { build: [6, 1], wire: [3, 6], grid: [3, 1] },
      panel: { pos: 'p-left', delay: 2800, html: box(`${kick('Within 50 metres')}${hl('The store and what surrounds it')}
        <div class="items">
          ${it('', 'Radius measured from a <b>provisional reference point</b>, not a verified entrance', TAG.inferred)}
          ${it('', 'Mall corridor and the edge of the void, from the dashed arc on the plan', TAG.inferred)}
          ${it('', 'Mall staircase block at the rear-left of the store', TAG.inferred)}
          ${it('', 'Neighbouring units are anonymous placeholders; tenants and positions not known', TAG.unknown)}
          ${it('', 'The mall exterior is not modelled — probably outside the radius', TAG.unknown)}
        </div>`) },
      labels: [
        { p: [0, 2.6, 0], t: 'PROVISIONAL REF POINT · UNVERIFIED' },
        { p: [-8.5, 4.7, -18.8], t: 'MALL STAIRCASE BLOCK · inferred' },
        { p: [-24.5, 4.7, -8], t: 'NEIGHBOUR UNIT · TENANT UNVERIFIED' }, { p: [24.4, 4.7, 14.8], t: 'NEIGHBOUR UNIT · TENANT UNVERIFIED' },
        { p: [-9, -0.2, 5], t: 'MALL CORRIDOR · illustrative' }, { p: [35.4, 0.1, -35.4], t: 'RADIUS 50 m FROM THE PRP' },
      ],
      note: 'Radius origin: provisional store reference point (PRP) at the plan’s “YOU ARE HERE”, level-0 floor. The model is not geo-registered; its north is unknown.',
      src: 'Source: Exhibit C (plan trace, no scale) · © OpenStreetMap contributors · ' + DISC,
      notes: '<p>Top-down view of the 50 m ring on each level; the surroundings rise last, outward from the reference point. Everything outside the store is placeholder context: the corridor follows the plan’s curved frontage, the staircase block is traced from the plan, and the neighbouring units carry no brand names because no tenant is verified.</p>',
    },

    /* ============================== FILE 01 ============================== */
    {
      ch: 1, card: { file: 'FILE 01 / 10', kicker: 'BRAND ANALYSIS · CORPORATE OVERVIEW', title: 'The Target', sub: 'Zara is Inditex’s flagship brand, run in India through a Tata joint venture' },
      cam: { p: [14, 16, 42], l: [6, 4, -8], fov: 40, d: 4, orbit: 0.012 },
      st: { wire: 0, grid: 0 },
      panel: {
        pos: 'p-left', html: box(`${kick('01 · Ownership')}${hl('Who really runs the store?')}
        <div class="own r">
          <div class="node"><div class="nm">Inditex</div><div class="rl">Owns Zara — the group’s flagship brand</div></div>
          <div class="conn"><span>OWNS & SUPPLIES</span></div>
          <div class="node hot"><div class="nm">Inditex Trent Retail India</div><div class="rl">The joint venture that runs Zara’s Indian stores, including Kurla</div></div>
          <div class="conn"><span>20% STAKE</span></div>
          <div class="node"><div class="nm">Trent <span style="font-size:.6em;color:var(--muted)">(Tata group)</span></div><div class="rl">Now holds 20% of the venture</div></div>
        </div>`),
      },
      note: 'India figures are for the financial year ended 31 March 2026. Store counts are as reported by news outlets.',
      src: 'Source: Inditex (2026); The Economic Times (n.d.); Scholar Commons (n.d.)',
      notes: '<p>Corporate overview: ownership, India performance and overall strategy. The India figures come from the Trent Limited annual report as reported by The Economic Times.</p>',
    },
    {
      ch: 1, cam: { p: [-31, 9, 24], l: [-12, 5, -4], fov: 40, d: 3.6, push: 0.8 },
      panel: {
        pos: 'p-right', html: box(`${kick('02 · India results · FY26')}${hl('Growing footprint, <em>shrinking profit</em>')}
        <div class="stats r">
          <div class="stat"><div class="v" data-count="22">0</div><div class="d">STORES IN INDIA</div><div class="c">As reported by news outlets</div></div>
          <div class="stat"><div class="v">₹<span data-count="2749" data-fmt="in">0</span><small>cr</small></div><div class="d neg">▼ 1.2% REVENUE</div><div class="c">Revenue, FY26</div></div>
          <div class="stat"><div class="v">₹<span data-count="204">0</span><small>cr</small></div><div class="d neg">▼ ≈ 32% PROFIT</div><div class="c">Profit, FY26</div></div>
        </div>
        <div class="rule"></div>
        <div class="lbl r">INDEX · PREVIOUS YEAR = 100 (FROM THE REPORTED % CHANGE)</div>
        <div class="ibar r"><div class="l">REVENUE</div><div class="track"><div class="fill" data-w="98.8"></div></div><div class="v">98.8</div></div>
        <div class="ibar r"><div class="l">PROFIT</div><div class="track"><div class="fill w" data-w="68"></div></div><div class="v">≈ 68</div></div>`),
      },
      note: 'India figures are for the financial year ended 31 March 2026. Store counts are as reported by news outlets.',
      src: 'Source: Inditex (2026); The Economic Times (n.d.)',
      notes: '<p>FY26 revenue fell 1.2% to ₹2,749 crore; profit fell about 32% to ₹204 crore. The index bars are just the reported percentage changes, drawn to scale.</p>',
    },
    {
      ch: 1, cam: { p: [-2.5, 2.3, 27], l: [-6.5, 4.6, 0], fov: 42, d: 4.2, push: 1.6 },
      panel: {
        pos: 'p-right', html: box(`${kick('03 · Strategy')}${hl('A design-to-store machine')}
        <div class="loop r"><svg viewBox="0 0 400 312">
          <circle cx="200" cy="156" r="112" fill="none" stroke="rgba(241,238,232,.22)" stroke-dasharray="3 6"/>
          <path id="lp" d="M200,44 a112,112 0 1,1 -0.1,0" fill="none" stroke="none"/>
          <circle r="5" fill="#c9ab80"><animateMotion dur="5s" repeatCount="indefinite"><mpath href="#lp"/></animateMotion></circle>
          ${[['DESIGN', 200, 44], ['PRODUCTION', 312, 156], ['LOGISTICS', 200, 268], ['STORES', 88, 156]].map(([t, x, y]) => `<g><rect x="${x - 58}" y="${y - 15}" width="116" height="30" fill="#0c0c0c" stroke="rgba(241,238,232,.6)"/><text x="${x}" y="${y + 4.5}" fill="#f1eee8" font-family="JetBrains Mono,Consolas" font-size="11.5" letter-spacing="2.5" text-anchor="middle">${t}</text></g>`).join('')}
          <text x="200" y="150" fill="#f1eee8" font-family="Bodoni Moda,Georgia" font-size="26" text-anchor="middle">weeks,</text>
          <text x="200" y="174" fill="rgba(241,238,232,.6)" font-family="Inter,Arial" font-size="11.5" text-anchor="middle">not seasons</text>
        </svg></div>
        <div class="tx r">Design, production, logistics and stores are <b>tightly linked</b>, so new styles reach stores <b>within weeks</b>. <b>Inditex chooses the products for India.</b></div>`),
      },
      src: 'Source: Inditex (2026); Scholar Commons (n.d.)',
      notes: '<p>This is the core of Zara’s model, and the thread through the rest of the briefing. Point out the second sentence: the Indian venture does not choose its own range.</p>',
    },

    /* ============================== FILE 02 ============================== */
    {
      ch: 2, card: { file: 'FILE 02 / 10', kicker: 'BRAND ANALYSIS · CORPORATE ENVIRONMENT IN INDIA', title: 'The Terrain', sub: 'Eight outside forces shape how Zara India must plan and compete' },
      cam: { p: [4.2, 1.7, 15.5], l: [1.2, 2.2, 0.6], fov: 44, d: 4.4, push: 1.2 },
      st: { lights: 1 },
      panel: {
        pos: 'p-left', html: box(`${kick('The environment · 8 forces')}${hl('What is happening <em>around</em> the store that management must answer?')}
        <div class="g4 r" style="margin-top:6px">
          ${['Customers', 'Competitors', 'Government', 'Economy', 'Society &amp; culture', 'Technology', 'Suppliers', 'Local community'].map((f, i) => `<div class="cell"><span class="lbl">0${i + 1}</span><div class="t">${f}</div></div>`).join('')}
        </div>`),
      },
      note: 'Each row answers: what is happening around the company that management must respond to? Visit rows are our own account.',
      src: 'Source: Zara India (n.d.-b, n.d.-c); The Economic Times (n.d.); Financial Express (n.d.); BW Retailworld (n.d.); DPIIT (2019); Inditex (2024)',
      notes: '<p>Eight forces from the brief. We walk through them in two groups of four.</p>',
    },
    {
      ch: 2, cam: { p: [2.6, 1.7, 3.4], l: [0.2, 1.2, -12.5], fov: 46, via: [[0.4, 1.7, 9.5]], d: 4.2, push: 0.8 },
      panel: {
        pos: 'p-right', html: box(`${kick('Forces 01–04')}${hl('Market &amp; economy')}
        <div class="items">
          ${it('01', '<b>Customers</b> — online T-shirts cost ₹1,050 to ₹2,350, so shoppers expect style worth a premium price', TAG.web)}
          ${it('02', '<b>Competitors</b> — H&amp;M and UNIQLO compete in India, and other rival brands are growing fast', TAG.src)}
          ${it('03', '<b>Government</b> — foreign-investment rules apply; the venture sources goods only from Inditex', TAG.src)}
          ${it('04', '<b>Economy</b> — Trent cites scarce quality retail space and high rents as limits on expansion', TAG.src)}
        </div>`),
      },
      pins: [
        { p: [0.2, 1.15, -12.5], k: 'Customers', v: 'Premium-priced basics on the table', dx: -60, dy: -90 },
        { p: [4.0, 0.02, -9.0], k: 'Economy', v: 'Every square metre of prime mall space is scarce and costly', dx: -70, dy: 70 },
      ],
      note: 'Government row: the foreign-investment policy is background; we do not claim how Zara complies with it.',
      src: 'Source: Zara India (n.d.-b); The Economic Times (n.d.); Financial Express (n.d.); BW Retailworld (n.d.); DPIIT (2019)',
      notes: '<p>Customers: price range from the Indian website. Competitors and economy from news sources. Government: say clearly that the FDI policy is background only.</p>',
    },
    {
      ch: 2, cam: { p: [-1.8, 1.75, 6.4], l: [6.2, 1.1, 5.3], fov: 42, via: [[0.4, 1.8, 9.5]], d: 4, push: 0.7 },
      panel: {
        pos: 'p-left', html: box(`${kick('Forces 05–08')}${hl('Culture, technology &amp; control')}
        <div class="items">
          ${it('05', '<b>Society &amp; culture</b> — festivals matter: the Kurla store had a small Diwali poster at its entrance', TAG.visit)}
          ${it('06', '<b>Technology</b> — same-day delivery in Delhi at ₹400, plus self-checkout in the Kurla store', TAG.web + TAG.visit)}
          ${it('07', '<b>Suppliers</b> — Inditex decides products and brand use, so the Indian venture has limited control', TAG.src)}
          ${it('08', '<b>Local community</b> — Inditex runs a clothing collection programme with local partners', TAG.group)}
        </div>`),
      },
      pins: [{ p: [6.2, 1.2, 5.3], k: 'Visit · Society & culture', v: 'Small Diwali poster at the entrance', dx: -80, dy: -110, warm: true }],
      src: 'Source: Zara India (n.d.-c); Financial Express (n.d.); Inditex (2024); Group store visit',
      notes: '<p>The Diwali poster is our own observation. The collection programme is <b>group level</b> — we are not claiming it runs at Kurla.</p>',
    },

    /* ============================== FILE 03 ============================== */
    {
      ch: 3, card: { file: 'FILE 03 / 10', kicker: 'BRAND ANALYSIS · STRATEGY AND ESG', title: 'The Edge', sub: 'Fast, differentiated fashion gives Zara an edge, but rivals and rents press it' },
      cam: { p: [3.0, 1.6, -0.2], l: [-2.4, 1.3, -3.3], fov: 42, d: 4, push: 0.5 },
      st: { focus: [-2.4, 0.21, -3.2], focusOn: 1 },
      panel: {
        pos: 'p-right', html: box(`${kick('SWOT · our analysis')}${hl('Strengths and pressure points')}
        <div class="g2 r">
          <div class="cell"><span class="lbl">STRENGTHS</span><div class="t">Fast, tightly coordinated design-to-store model<br><br>Inditex sales of <b>€39.9 billion</b> in 2025</div></div>
          <div class="cell"><span class="lbl">WEAKNESSES</span><div class="t">India revenue fell 1.2% and profit about 32% in FY26<br><br>Inditex, not the JV, chooses India products</div></div>
          <div class="cell hot"><span class="lbl">OPPORTUNITIES</span><div class="t">Busy premium mall stores, as our visit showed<br><br>Reuse and collection programmes can build trust</div></div>
          <div class="cell"><span class="lbl">THREATS</span><div class="t">H&amp;M, UNIQLO and other fast-growing rivals<br><br>Scarce prime retail space and high rents</div></div>
        </div>`),
      },
      note: 'SWOT, Five Forces and strategy labels are our analysis. ESG figures are group-wide.',
      src: 'Source: Inditex (2026); The Economic Times (n.d.); Financial Express (n.d.); BW Retailworld (n.d.); Zara (n.d.)',
      notes: '<p>SWOT, Five Forces and generic strategy for India, plus the global ESG approach. These ratings are our reasoned judgements from the cited evidence.</p>',
    },
    {
      ch: 3, cam: { p: [-7, 2.0, 0.6], l: [-1.0, 1.5, -5.5], fov: 42, d: 3, push: 0.4 },
      panel: {
        pos: 'p-right', html: box(`${kick('Porter’s Five Forces · our ratings')}${hl('Rivalry is the force that bites')}
        ${meter('Rivalry', 5, 'High', true)}
        ${meter('New entrants', 3, 'Moderate')}
        ${meter('Suppliers', 2.5, 'Low to moderate')}
        ${meter('Buyers', 3, 'Moderate · easy switching')}
        ${meter('Substitutes', 3, 'Moderate')}`),
      },
      note: 'SWOT, Five Forces and strategy labels are our analysis.',
      src: 'Source: Bright & Cortes (2019); Institute for Strategy & Competitiveness (n.d.)',
      notes: '<p>Buyers: moderate because switching is easy — the shopper can walk to H&amp;M in the same mall.</p>',
    },
    {
      ch: 3, cam: { p: [3, 3.9, 2.0], l: [-6, 0.9, -8], fov: 46, d: 3, push: 0.5 },
      panel: {
        pos: 'p-right', html: box(`${kick('Generic strategy · our classification')}${hl('Differentiation through <em>fast-changing fashion</em>, backed by efficient operations')}
        <div class="g2 r" style="grid-template-columns:1fr 1fr;margin-bottom:6px">
          <div class="cell"><span class="lbl">COST LEADERSHIP</span><div class="t" style="color:var(--faint)">Not the main basis of competition</div></div>
          <div class="cell hot"><span class="lbl">DIFFERENTIATION ●</span><div class="t">New styles, fast — efficiency keeps it affordable to run</div></div>
        </div>
        <div class="rule"></div>
        ${kick('ESG &amp; CSR · group level')}
        <div class="ibar r"><div class="l">2030</div><div class="track"><div class="fill w" data-w="53"></div></div><div class="v">−53%</div></div>
        <div class="tx r" style="margin:-2px 0 10px">emissions cut target</div>
        <div class="ibar r"><div class="l">2040</div><div class="track"><div class="fill" data-w="100"></div></div><div class="v">NET 0</div></div>
        <div class="tx r">climate neutrality target ${TAG.group}</div>`),
      },
      note: 'ESG figures are group-wide, not India-only.',
      src: 'Source: Inditex (2026); Zara (n.d.)',
      notes: '<p>Classification is ours. ESG targets are Inditex group targets: 53% emissions cut by 2030 and climate neutrality by 2040.</p>',
    },

    /* ============================== FILE 04 ============================== */
    {
      ch: 4, card: { file: 'FILE 04 / 10', kicker: 'STORE VISITS · ORGANISING AND CONTROLLING', title: 'The Crew', sub: 'Staff kept moving to help, but queues and untidy clothes showed control gaps' },
      cam: { p: [-13.6, 1.75, -6.2], l: [-15.9, 1.9, -13.0], fov: 42, via: [[-3, 2.2, -2.5]], d: 4.6, push: 0.5 },
      st: { focusOn: 0, kn: 35.6 },
      panel: {
        pos: 'p-wide-r', html: box(`${kick('Organising · how the store is structured')}
        <div class="ex-row r">${ex('image-4-1.jpg', 'Lift sign listing departments and services', 'EXHIBIT A')}
        <div class="items" style="flex:1">
          ${it('', 'A lift sign lists <b>Man, Woman, Fitting Rooms, Returns, Self Checkout</b> and <b>Kids</b>', TAG.photo)}
          ${it('', 'Departments and services are grouped by floor — a visible division of work', TAG.ours)}
        </div></div>`),
      },
      pins: [{ p: [-17.0, 2.6, -13.0], k: 'Photo', v: 'Dimensional lift directory · lift position illustrative', dx: -40, dy: -110 }],
      note: VISIT_NOTE, src: SRC_VISIT,
      notes: '<p>Organising: staff behaviour and floor signage. The sign is how the store tells customers where each department and service sits.</p>',
    },
    {
      ch: 4, cam: { p: [15.8, 4.15, 3.0], l: [0, 0.2, -11], fov: 50, d: 3.6, orbit: 0.008 },
      panel: {
        pos: 'p-left', html: box(`${kick('Organising · the crew in motion')}${hl('No fixed posts. <em>Everyone moving.</em>')}
        <div class="items">${it('', 'Staff kept moving, found sizes and put clothes back; <b>none stayed at a fixed spot</b>', TAG.visit)}</div>
        <div class="tx r" style="margin-top:14px">A flexible, floating structure: staff go wherever help is needed instead of guarding a fixed zone.</div>`),
      },
      pins: [
        { follow: 'staff0:0', k: 'Staff', v: 'Finding sizes', dx: 60, dy: -70 },
        { follow: 'staff0:2', k: 'Staff', v: 'Putting clothes back', dx: -60, dy: -80 },
        { follow: 'staff0:1', k: 'Staff', v: 'Always moving', dx: 50, dy: -60 },
      ],
      note: VISIT_NOTE, src: SRC_VISIT,
      notes: '<p>Black figures with badges are staff. They follow loops through the floor — this is how the visit felt to us.</p>',
    },
    {
      ch: 4, cam: { p: [12, 2.9, -9], l: [4.5, 1.0, -22.6], fov: 46, d: 3.4, push: 0.6 },
      st: { open: 3, queue: 12 },
      panel: {
        pos: 'p-wide-l', html: box(`${kick('Controlling · checkout capacity')}
        <div class="ex-row r">${ex('image-4-2.jpg', 'Queue at a staffed counter behind rope barriers', 'EXHIBIT B')}
        <div style="flex:1">
          ${hl('6–8 counters. <em>2–3 open.</em>')}
          ${ctr(2, 1, 8)}
          <div class="items">
            ${it('', 'Rope barriers guide the queue at a staffed counter', TAG.photo)}
            ${it('', '6 to 8 staffed counters per floor, but only 2 to 3 were open', TAG.visit)}
          </div></div></div>`),
      },
      pins: [
        { p: [5.5, 1.4, -23.2], k: 'Visit', v: 'Only 2–3 counters open', dx: 40, dy: -90, warm: true },
        { p: [7.5, 0.9, -16], k: 'Photo', v: 'Rope barriers guide the queue', dx: 60, dy: 80 },
      ],
      note: VISIT_NOTE, src: SRC_VISIT,
      notes: '<p>Controlling: open counters compared with available counters. The lit counters in the model show the gap; the queue builds behind the ropes.</p>',
    },
    {
      ch: 4, cam: { p: [-8.0, 1.75, -3.4], l: [-12.2, 1.0, -7.6], fov: 44, d: 3.8, via: [[-4, 1.8, -4]], push: 0.35 },
      st: { tidy: 0, focus: [-11.5, 0.02, -7.6], focusOn: 1 },
      panel: {
        pos: 'p-right', html: box(`${kick('Controlling · standards on the rail')}${hl('Some clothes had dust or marks and were <em>not neat</em>')}
        <div class="items">${it('', 'Some clothes had dust or marks and were not neat', TAG.visit)}</div>
        <div class="tx r" style="margin-top:14px">For a brand that sells newness, the condition of the product <b>is</b> the message. Our account only — not photographed.</div>`),
      },
      pins: [
        { p: [-11.5, 1.2, -7.6], k: 'Visit', v: 'Dust and marks on garments', dx: 70, dy: -70, warm: true },
        { p: [-12.7, 0.05, -9.2], k: 'Visit', v: 'Not neat', dx: 80, dy: 50 },
      ],
      note: 'Dust and marks are our account only. ' + VISIT_NOTE, src: SRC_VISIT,
      notes: '<p>Controlling: neatness of stock. Dust and marks are our own account, not photographed.</p>',
    },

    /* ============================== FILE 05 ============================== */
    {
      ch: 5, card: { file: 'FILE 05 / 10', kicker: 'STORE VISITS · CORPORATE CULTURE AND ETHICS AND CSR', title: 'The Atmosphere', sub: 'Busy, sound-filled stores sit beside returns support and safety information' },
      cam: { p: [-6.2, 3.3, 0.6], l: [6, 1.3, -14], fov: 50, d: 4.2, orbit: 0.006 },
      st: { focusOn: 0 },
      panel: {
        pos: 'p-left', html: box(`${kick('Corporate culture · what you hear')}${hl('A soundtrack, not a welcome')}
        ${wave()}
        <div class="lbl r" style="margin:-4px 0 14px"><span style="color:var(--paper)">■</span> HOUSE MUSIC &nbsp; <span style="color:var(--warm)">■</span> STAFF ANNOUNCEMENTS</div>
        <div class="items">
          ${it('', 'No greeting, but staff helped with sizes and stock', TAG.visit)}
          ${it('', 'House music played, with frequent staff announcements', TAG.visit)}
        </div>`),
      },
      pins: [{ follow: 'staff0:2', k: 'Visit', v: 'No greeting — but help with sizes', dx: 60, dy: -80 }],
      note: VISIT_NOTE, src: SRC_VISIT,
      notes: '<p>Culture: how staff behave and what customers hear and see.</p>',
    },
    {
      ch: 5, cam: { p: [8.0, 2.1, -10.5], l: [13.6, 1.0, -18.8], fov: 48, d: 3, push: 0.5 },
      st: { focus: [14.2, 0.02, -18.3], focusOn: 1 },
      panel: {
        pos: 'p-left', html: box(`${kick('Corporate culture · what you see')}${hl('Quiet signals: a poster outside, <em>sale without the shouting</em>')}
        <div class="items">
          ${it('', 'A small Diwali poster stood outside; nothing festive inside', TAG.visit)}
          ${it('', 'No discount signs, but sale clothes were on separate racks', TAG.visit)}
        </div>
        <div class="tx r" style="margin-top:14px">The premium, minimalist look is protected even during the sale.</div>`),
      },
      pins: [{ p: [14.2, 1.5, -18.3], k: 'Visit', v: 'Sale clothes on separate racks — no discount signs', dx: 40, dy: -120, warm: true }],
      note: VISIT_NOTE, src: SRC_VISIT,
    },
    {
      ch: 5, cam: { p: [9.4, 6.75, -2.2], l: [15.4, 5.9, -6.5], fov: 46, via: [[12.8, 2.0, 9.6], [12.8, 6.8, 9.6]], d: 6, push: 0.4 },
      st: { roof: 1, focusOn: 0, kn: 5 },
      panel: {
        pos: 'p-left', html: box(`${kick('Ethics &amp; CSR · floor 1')}${hl('Support after the sale')}
        <div class="items">
          ${it('', 'A returns and exchange section was present', TAG.visit)}
          ${it('', 'No recycling sign; only clothing labels mention it', TAG.visit, 'The label wording was not photographed')}
        </div>`),
      },
      pins: [
        { p: [15.4, 6.3, -6.5], k: 'Visit', v: 'Returns & exchange section', dx: -70, dy: -90 },
        { p: [8.5, 6.0, -12.2], k: 'Visit', v: 'Recycling — mentioned only on clothing labels', dx: -60, dy: 70, warm: true },
      ],
      note: VISIT_NOTE, src: SRC_VISIT,
      notes: '<p>Ethics and CSR: returns, safety information, and a sustainability message that appeared only on labels. The label wording was not photographed.</p>',
    },
    {
      ch: 5, cam: { p: [10, 9.0, -3], l: [-9.9, 6.0, -1.3], fov: 50, d: 4.4, push: 0.2 },
      panel: {
        pos: 'p-wide-r', html: box(`${kick('Ethics &amp; CSR · safety')}
        <div class="ex-row r">${ex('image-5-1.jpg', 'First-floor emergency evacuation plan', 'EXHIBIT C')}${ex('image-5-2.jpg', 'Fire extinguisher beside the lift', 'EXHIBIT D', 'b')}</div>
        <div class="items" style="margin-top:18px">${it('', 'Evacuation plan and fire extinguisher on display', TAG.photo)}</div>`),
      },
      pins: [
        { p: [3.57, 6.7, 1.16], k: 'Photo', v: 'Evacuation plan · mounted at “YOU ARE HERE”', dx: 60, dy: -90 },
        { p: [-13.25, 5.75, -12.85], k: 'Photo', v: 'Extinguisher beside the lift · lift position illustrative', dx: -40, dy: 90 },
      ],
      note: VISIT_NOTE, src: SRC_VISIT,
    },

    /* ============================== FILE 06 ============================== */
    {
      ch: 6, card: { file: 'FILE 06 / 10', kicker: 'STORE VISITS · CHANGE AND INNOVATION AND MANAGING DIVERSITY', title: 'The Tech', sub: 'Self-checkout and an accessible layout stand out, but few women staff were on the floor' },
      cam: { p: [4.0, 6.8, -17.0], l: [9.0, 6.3, -26], fov: 46, d: 3.8, push: 0.5 },
      panel: {
        pos: 'p-wide-l', html: box(`${kick('Change &amp; innovation')}
        <div class="ex-row r">${ex('image-6-1.jpg', 'Self-checkout point on the shop floor', 'EXHIBIT E')}${ex('image-6-2.jpg', 'Customers waiting near the checkout area', 'EXHIBIT F', 'b')}</div>
        <div class="items" style="margin-top:18px">
          ${it('', 'A self-checkout point with a screen and card reader', TAG.photo)}
          ${it('', 'Self-checkout and staffed counters were <b>both in use</b>', TAG.visit)}
        </div>`),
      },
      pins: [{ p: [9, 6.7, -26.0], k: 'Photo', v: 'Screen + card reader', dx: -60, dy: -80 }],
      note: VISIT_NOTE, src: SRC_VISIT,
      notes: '<p>Change and innovation: self-checkout alongside staffed counters. Technology adds capacity, but has not replaced people.</p>',
    },
    {
      ch: 6, cam: { p: [-2.6, 8.6, 1.2], l: [-9, 5.5, -8], fov: 52, d: 3.6, orbit: 0.006 },
      panel: {
        pos: 'p-right', html: box(`${kick('Managing diversity · language &amp; access')}${hl('Three languages. <em>Step-free.</em>')}
        <div class="lang r"><span><small>ENGLISH</small>English</span><span><small>HINDI</small>हिन्दी</span><span><small>MARATHI</small>मराठी</span></div>
        <div class="items">
          ${it('', 'Staff spoke English, Hindi and Marathi', TAG.visit)}
          ${it('', 'A ramp at the entrance, a lift and wide aisles', TAG.visit)}
        </div>`),
      },
      pins: [
        { p: [-15, 6.6, -13.0], k: 'Visit', v: 'Lift · position illustrative', dx: 60, dy: -60 },
        { p: [-9.25, 5.03, -6], k: 'Visit', v: 'Wide aisles', dx: 70, dy: 60 },
      ],
      note: VISIT_NOTE, src: SRC_VISIT,
      notes: '<p>Diversity: languages heard and access features. The ramp is at the entrance (seen at the start of the walkthrough).</p>',
    },
    {
      ch: 6, cam: { p: [5, 7.8, -4.5], l: [-2.0, 5.6, -9.5], fov: 46, d: 3.2, push: 0.4 },
      st: { spread: 0 },
      panel: {
        pos: 'p-right', html: box(`${kick('Managing diversity · who is on the floor')}${hl('Women staff clustered at <em>one zone</em>')}
        <div class="items">${it('', 'Female staff were mostly near the female trial rooms; <b>one or two</b> helped on the floor', TAG.visit)}</div>
        <div class="tx r" style="margin-top:14px">We do not guess personal traits of anyone — this is only where staff were positioned during our visit.</div>`),
      },
      pins: [
        { follow: 'female:0', k: 'Visit', v: 'Near the female trial rooms', dx: 70, dy: -80, warm: true },
        { follow: 'female:2', k: '', v: '', dx: 0, dy: 0, warm: true },
        { follow: 'female:1', k: '', v: '', dx: 0, dy: 0, warm: true },
      ],
      note: VISIT_NOTE, src: SRC_VISIT,
      notes: '<p>Report only what we saw: where staff were. We do not guess personal traits of anyone.</p>',
    },

    /* ============================== FILE 07 ============================== */
    {
      ch: 7, card: { file: 'FILE 07 / 10', kicker: 'STORE VISITS · STORE SNAPSHOT AND GLOBAL ENVIRONMENT', title: 'The Recon Board', sub: 'The store was busy, with long queues but staff always moving to help' },
      cam: { p: [17, 27, 14], l: [4, 3, -12], fov: 42, d: 4.6, orbit: 0.014, via: [[0, 12, -6]] },
      st: { roof: 0 },
      panel: {
        pos: 'p-wide-l', html: box(`${kick('Store snapshot · one page')}
        <table class="dt r"><thead><tr><th>AREA</th><th>WHAT WE RECORDED</th><th>EVIDENCE</th></tr></thead><tbody>
          <tr><td>Crowd</td><td>Very busy, with long trial-room and checkout queues</td><td>${TAG.visit}</td></tr>
          <tr><td>Checkout</td><td>Both types in use; 2 to 3 of 6 to 8 counters open per floor</td><td>${TAG.visit}</td></tr>
          <tr><td>Staff</td><td>Always moving, helping with sizes; no greeting</td><td>${TAG.visit}</td></tr>
          <tr><td>Sound</td><td>House music and frequent staff announcements</td><td>${TAG.visit}</td></tr>
          <tr><td>Decor &amp; offers</td><td>Small Diwali poster outside; sale clothes on separate racks</td><td>${TAG.visit}</td></tr>
          <tr><td>Access</td><td>Entrance ramp, a lift and wide aisles</td><td>${TAG.visit}</td></tr>
          <tr><td>Global env.</td><td>Same named T-shirts on the Singapore website</td><td>${TAG.web}</td></tr>
        </tbody></table>`),
      },
      note: 'We did not check where products were made. Global environment: the same named T-shirts appear on the Indian and Singapore websites. Visit: Zara Kurla, 1 Nov 2026.',
      src: 'Source: Group store visit; Zara India (n.d.-b); Zara Singapore (n.d.-b)',
      notes: '<p>A one-page snapshot of the visit, tagged by evidence type. The global environment row is limited to the shared range, because we did not check origin labels.</p>',
    },

    /* ============================== FILE 08 ============================== */
    {
      ch: 8, card: { file: 'FILE 08 / 10', kicker: 'INDIA AND SINGAPORE · ASSORTMENT AND PRICING', title: 'The Price', sub: 'India and Singapore sell the same Inditex range, with prices set per market' },
      cam: { p: [9.5, 7.3, -8.8], l: [5.2, 5.6, -13.2], fov: 44, via: [[9, 11, -6]], d: 4.6, push: 0.5 },
      st: { roof: 1, focus: [5.2, 5.02, -13.2], focusOn: 1 },
      panel: {
        pos: 'p-right', html: box(`${kick('Same range, two markets')}
        <table class="dt r"><thead><tr><th></th><th>INDIA</th><th>SINGAPORE</th></tr></thead><tbody>
          <tr><td>Local product adaptation</td><td>Inditex chooses products for the venture; no local range development is reported</td><td>Same Inditex system; we found no evidence of local product design</td></tr>
          <tr><td>Seasonal offer</td><td>Christmas striped T-shirt listed online; Diwali poster outside the Kurla store</td><td>Same Christmas striped T-shirt listed online</td></tr>
          <tr><td>T-shirt price example</td><td>Christmas striped T-shirt ₹2,350; high neck T-shirt ₹1,050</td><td>Christmas striped T-shirt S$59.90; high neck rib T-shirt S$29.90</td></tr>
        </tbody></table>`),
      },
      note: 'Prices are website listings read on 1 December 2026, not shelf prices. The T-shirts are similar, not always identical, and no exchange rate is applied.',
      src: 'Source: The Economic Times (n.d.); Financial Express (n.d.); Zara India (n.d.-b); Zara Singapore (n.d.-b)',
      notes: '<p>Secondary sources only for Singapore. The shared product names show a global range. No evidence of local adaptation is a gap in our sources, not proof that none exists.</p>',
    },
    {
      ch: 8, cam: { p: [8.8, 6.9, -9.6], l: [5.2, 5.6, -13.5], fov: 44, d: 2.8, push: 0.3 },
      panel: {
        pos: 'p-left', html: box(`${kick('Price examples · local currency')}${hl('Each market sets <em>its own price</em>')}
        <div class="price r">
          <div class="pcol"><div class="ttl2">INDIA · INR</div>
            <div class="pbar"><div class="nm">Christmas striped T-shirt</div><div class="row"><div class="bar" data-w="100" style="max-width:60%"></div><div class="amt">₹2,350</div></div></div>
            <div class="pbar"><div class="nm">High neck T-shirt</div><div class="row"><div class="bar" data-w="44.7" style="max-width:60%"></div><div class="amt">₹1,050</div></div></div>
          </div>
          <div class="pcol"><div class="ttl2">SINGAPORE · SGD</div>
            <div class="pbar"><div class="nm">Christmas striped T-shirt</div><div class="row"><div class="bar" data-w="100" style="max-width:60%"></div><div class="amt">S$59.90</div></div></div>
            <div class="pbar"><div class="nm">High neck rib T-shirt</div><div class="row"><div class="bar" data-w="49.9" style="max-width:60%"></div><div class="amt">S$29.90</div></div></div>
          </div>
        </div>
        <div class="tx r" style="margin-top:8px">Bars compare items <b>within</b> each market only. No exchange rate is applied — these are illustrations, not proof that one country is cheaper.</div>`),
      },
      pins: [{ p: [5.2, 5.98, -13.2], k: 'Website', v: 'Same named T-shirts in both markets', dx: 70, dy: -80, warm: true }],
      note: 'Prices are website listings read on 1 December 2026, not shelf prices. The T-shirts are similar, not always identical, and no exchange rate is applied.',
      src: 'Source: Zara India (n.d.-b); Zara Singapore (n.d.-b)',
      notes: '<p>The price examples are illustrations, not proof that one country is cheaper.</p>',
    },

    /* ============================== FILE 09 ============================== */
    {
      ch: 9, card: { file: 'FILE 09 / 10', kicker: 'INDIA AND SINGAPORE · FORMATS AND LOCAL ADAPTATION', title: 'The Network', sub: 'Zara runs one global model, with 22 stores in India and 5 in Singapore' },
      cam: { p: [-34, 28, 40], l: [7, 3, -8], fov: 40, via: [[0, 12, -6]], d: 5.2, orbit: -0.012 },
      st: { roof: 0, focusOn: 0 },
      panel: {
        pos: 'p-right', html: box(`${kick('Footprint')}${hl('One global model')}
        <div class="lbl r">INDIA · 22 STORES REPORTED FOR FY26</div>${dots(22, 'p')}
        <div class="rule"></div>
        <div class="lbl r">SINGAPORE · 5 STORES ON THE OFFICIAL STORE FINDER</div>${dots(5, 'w')}
        <div class="tx r" style="margin-top:12px">All five Singapore stores are listed as central Singapore.</div>`),
      },
      note: 'We visited only the Kurla store. Singapore store details beyond the store count are not compared because we have no visit data there.',
      src: 'Source: The Economic Times (n.d.); Zara India (n.d.-a); Zara Singapore (n.d.-a)',
      notes: '<p>Conclusion: one global brand and product system.</p>',
    },
    {
      ch: 9, cam: { p: [8, 21, 50], l: [8, 3, -10], fov: 40, d: 4, orbit: 0.012 },
      panel: {
        pos: 'p-left', html: box(`${kick('Formats &amp; local adaptation')}
        <table class="dt r"><thead><tr><th></th><th>INDIA · ZARA KURLA</th><th>SINGAPORE</th></tr></thead><tbody>
          <tr><td>Footprint</td><td>22 stores reported across India for FY26</td><td>5 stores on the official store finder, all listed as central Singapore</td></tr>
          <tr><td>Store used</td><td>Zara Phoenix Marketcity, Kurla; our visit on 1 November 2026</td><td>No store visit; official store and website pages only</td></tr>
          <tr><td>Services in store</td><td>Two floors, lift, ramp, self-checkout, staffed counters and a returns section</td><td>Not compared; no visit evidence for in-store services</td></tr>
        </tbody></table>`),
      },
      note: 'We visited only the Kurla store. Singapore store details beyond the store count are not compared because we have no visit data there.',
      src: 'Source: Group store visit; The Economic Times (n.d.); Zara India (n.d.-a); Zara Singapore (n.d.-a)',
      notes: '<p>We can compare footprint, but not in-store services, because we visited only the Kurla store.</p>',
    },

    /* ============================== FILE 10 ============================== */
    {
      ch: 10, card: { file: 'FILE 10 / 10', kicker: 'RECOMMENDATIONS', title: 'The Play', sub: 'Three changes at Zara Kurla would improve service, appearance and queues' },
      cam: { p: [-4, 33, 30], l: [-2, 2, -10], fov: 42, d: 4, orbit: 0.01 },
      panel: {
        pos: 'p-wide-r', html: box(`${kick('Three moves')}
        <table class="dt r"><thead><tr><th>#</th><th>RECOMMENDATION</th><th>MANAGEMENT CONCEPT</th><th>EXPECTED IMPACT</th></tr></thead><tbody>
          <tr><td>01</td><td>Place more female staff on the shop floor, not only near female trial rooms</td><td>Organising and Managing diversity</td><td>Easier help for all shoppers and a more balanced team</td></tr>
          <tr><td>02</td><td>Check and tidy clothes often, removing items with dust or marks</td><td>Controlling</td><td>A cleaner look and more trust in product quality</td></tr>
          <tr><td>03</td><td>Open more staffed counters at busy times ${TAG.ai}</td><td>Controlling</td><td>Shorter queues and a smoother checkout</td></tr>
        </tbody></table>`),
      },
      note: 'Recommendations 1 and 2 come from the group’s own visit. Recommendation 3 is an AI-suggested starting point for the group to confirm.',
      src: SRC_VISIT,
      notes: '<p>Each recommendation names the action, the Principles of Management concept it applies, and the expected impact. Recommendation 3 is a suggestion from the assistant, not a group finding.</p>',
    },
    {
      ch: 10, cam: { p: [4.0, 8.8, -1.5], l: [-3, 5.2, -11], fov: 50, via: [[2, 13, -4]], d: 4.6, push: 0.4 },
      st: { roof: 1, spread: 1 }, tw: { spread: [4.5, 3.2] },
      panel: {
        pos: 'p-right', html: box(`${kick('Move 01 · Organising + managing diversity')}${hl('Spread the team <em>across the floor</em>')}
        <div class="tx r">Place more female staff on the shop floor, not only near female trial rooms.</div>
        <div class="rule"></div>
        <div class="lbl r">EXPECTED IMPACT</div>
        <div class="tx r" style="margin-top:6px"><b>Easier help for all shoppers and a more balanced team.</b></div>`),
      },
      pins: [
        { follow: 'female:0', k: 'Move 01', v: 'Onto the floor', dx: 60, dy: -70, warm: true },
        { follow: 'female:1', k: '', v: '', dx: 0, dy: 0, warm: true },
        { follow: 'female:2', k: '', v: '', dx: 0, dy: 0, warm: true },
      ],
      note: 'Recommendation 1 comes from the group’s own visit.', src: SRC_VISIT,
    },
    {
      ch: 10, cam: { p: [-8.0, 1.75, -3.4], l: [-12.2, 1.0, -7.6], fov: 44, via: [[12.8, 6.4, 9.6], [12.8, 2.0, 9.6], [-4, 1.8, 0]], d: 7, push: 0.35 },
      st: { roof: 1, tidy: 1, focus: [-11.5, 0.02, -7.6], focusOn: 1, kn: 35.6 }, tw: { tidy: [2.6, 3.4] },
      panel: {
        pos: 'p-right', html: box(`${kick('Move 02 · Controlling')}${hl('Reset the rail, <em>often</em>')}
        <div class="tx r">Check and tidy clothes often, removing items with dust or marks.</div>
        <div class="rule"></div>
        <div class="lbl r">EXPECTED IMPACT</div>
        <div class="tx r" style="margin-top:6px"><b>A cleaner look and more trust in product quality.</b></div>`),
      },
      note: 'Recommendation 2 comes from the group’s own visit.', src: SRC_VISIT,
    },
    {
      ch: 10, cam: { p: [12, 2.9, -9], l: [4.5, 1.0, -22.6], fov: 46, d: 3.4, push: 0.5 },
      st: { open: 6, queue: 4, focusOn: 0 }, tw: { open: [2.6, 2.4], queue: [4.5, 3.4] },
      panel: {
        pos: 'p-left', html: box(`${kick('Move 03 · Controlling')} ${hl('Open more counters <em>at busy times</em>')}
        <div class="lbl r">TODAY</div>${ctr(3, 0, 8)}
        <div class="lbl r">AT BUSY TIMES</div>${ctr(6, 0, 8)}
        <div class="tx r">Open more staffed counters at busy times. <b>Expected impact: shorter queues and a smoother checkout.</b></div>
        <div class="items" style="margin-top:12px">${it('', 'A starting point for the group to confirm', TAG.ai)}</div>`),
      },
      pins: [{ p: [5.5, 1.4, -23.2], k: 'Move 03', v: 'More counters open → shorter queue', dx: 50, dy: -90, warm: true }],
      note: 'Recommendation 3 is an AI-suggested starting point for the group to confirm.', src: SRC_VISIT,
    },

    /* ============================== DEBRIEF ============================== */
    {
      ch: 11, card: { file: 'DEBRIEF', kicker: 'MISSION SUMMARY', title: 'What we uncovered', sub: 'From the store floor back to the system' },
      cam: { p: [-27, 24, 34], l: [5, 3, -9], fov: 40, via: [[2, 1.9, -8], [0, 1.9, 2.5], [0, 3.2, 15]], d: 7.5, orbit: 0.014 },
      st: { roof: 0, solid: 0.1, wire: 1, lights: 0.6, kn: 5, focusOn: 0 }, tw: { solid: [3, 5.5], wire: [3, 5.5], lights: [3, 5.5] },
      panel: {
        pos: 'p-right', delay: 6800, html: box(`${kick('Key findings')}
        <div class="items">
          ${it('01', '<b>Strategy</b> — a fast, differentiated design-to-store system, steered by Inditex', TAG.ours)}
          ${it('02', '<b>Performance</b> — 22 stores; FY26 revenue −1.2%, profit ≈ −32%', TAG.src)}
          ${it('03', '<b>Controlling gap</b> — only 2–3 of 6–8 counters open; untidy clothes', TAG.visit)}
          ${it('04', '<b>Innovation</b> — self-checkout and an accessible layout', TAG.photo + TAG.visit)}
          ${it('05', '<b>Diversity gap</b> — few women staff on the floor', TAG.visit)}
          ${it('06', '<b>Global model</b> — same range in India and Singapore, prices set per market', TAG.web)}
        </div>`),
      },
      pins: [
        { p: [5.5, 1.4, -23.2], k: '03', v: 'Counters & queues', dx: -60, dy: -50 },
        { p: [9, 6.7, -26.0], k: '04', v: 'Self-checkout', dx: 50, dy: -60 },
        { p: [-2.5, 6.2, -10], k: '05', v: 'Staff near trial rooms', dx: -60, dy: -50 },
        { p: [-11.5, 1.3, -7.6], k: '03', v: 'Rail standards', dx: -70, dy: 50 },
        { p: [1, 10.3, 0.8], k: '01 · 06', v: 'One global system', dx: 60, dy: -60, warm: true },
      ],
      src: 'Sources as cited on each file',
      notes: '<p>Pull the threads together: the system is strong, but the store floor shows controlling and diversity gaps that management can fix locally.</p>',
    },
    /* ---- NEW: evidence ledger ---- */
    {
      ch: 11, cam: { p: [-34, 30, 42], l: [4, 3, -9], fov: 40, d: 4, orbit: 0.01 },
      st: { solid: 0.35, wire: 1, lights: 0.6 },
      panel: {
        pos: 'p-center', delay: 1800, html: box(`${kick('Evidence ledger')}${hl('What is verified, and what is not')}
        <div class="ledger-grid r">
          <div class="tile">${TAG.verified}<div class="n" style="margin:10px 0 8px">9</div><span>Store, mall level, lift, signs, finishes, counters, plan location</span></div>
          <div class="tile">${TAG.inferred}<div class="n" style="margin:10px 0 8px">11</div><span>Outline, three levels, stair, entrance, corridor, staircase block</span></div>
          <div class="tile">${TAG.unknown}<div class="n" style="margin:10px 0 8px">4</div><span>Heights, tenants next door, any central void, the mall exterior</span></div>
          <div class="tile">${TAG.conflict}<div class="n" style="margin:10px 0 8px">1</div><span>Level 1 departments: lift sign vs crew recollection</span></div>
        </div>
        <div class="tx r" style="margin-top:10px">27 rows in the 3 Dec 2026 ledger; two rows mix a verified sign with an inferred position. <b>No dimension in the model is verified.</b></div>
        <div class="lbl r" style="margin-top:12px">STILL NEEDED BEFORE ANY 1:1 CLAIM</div>
        <div class="items">
          ${it('', 'A dimensioned, authorised plan or survey of levels −1, 0 and 1; ceiling heights')}
          ${it('', 'Verified entrance, lift and stair positions; the department on each level')}
          ${it('', 'Dated photos of the lower level, entrance and corridor; the mall directory map')}
        </div>`),
      },
      note: DISC,
      src: 'Source: docs/EVIDENCE-LEDGER.md · compiled 3 Dec 2026',
      notes: '<p>Summarise the ledger: what we can stand behind, what we inferred, what we do not know, and the one open conflict. Close by naming the missing data that would let us claim scale.</p>',
    },
    {
      ch: 11, cam: { p: [-40, 40, 52], l: [0, 3, -10], fov: 40, d: 5, orbit: 0.01 },
      st: { solid: 0, wire: 0, lights: 0, lb: 1 }, tw: { wire: [3.5, 0.4], solid: [2.5, 0] },
      panel: {
        pos: 'p-title', delay: 2000, html: `<div class="ttl">
          <div class="pre r">OPERATION THREAD · BRIEFING COMPLETE</div>
          <div class="zara"><span>Z</span><span>A</span><span>R</span><span>A</span></div>
          <div class="loc r">PHOENIX MARKETCITY · KURLA · MUMBAI</div>
          <div class="obj r">Thank you. Questions?</div>
          <div class="crew r">MADE BY JAISNAV MOHAPATRA &nbsp;—&nbsp; PRINCIPLES OF MANAGEMENT</div></div>`,
      },
      notes: '<p>Close and take questions. The next beat shows the reference list.</p>',
    },
    {
      ch: 11, cam: { p: [-40, 40, 52], l: [0, 3, -10], fov: 40, d: 0.5 },
      st: { lb: 0 },
      panel: {
        pos: 'p-center', html: box(`${kick('Sources &amp; notes')}
        <div class="credits r">
          <p><b>Group store visit</b> — Zara, Phoenix Marketcity, Kurla, 1 Nov 2026, 4:50–5:30 pm. Photographs and our own account.</p>
          <p><b>Inditex</b> (2024); <b>Inditex</b> (2026).</p>
          <p><b>The Economic Times</b> (n.d.) — India figures from the Trent Limited annual report.</p>
          <p><b>Financial Express</b> (n.d.); <b>BW Retailworld</b> (n.d.).</p>
          <p><b>DPIIT</b> (2019) — foreign-investment policy (background).</p>
          <p><b>Zara</b> (n.d.); <b>Zara India</b> (n.d.-a, n.d.-b, n.d.-c); <b>Zara Singapore</b> (n.d.-a, n.d.-b). Prices read 1 Dec 2026.</p>
          <p><b>Scholar Commons</b> (n.d.); <b>Bright &amp; Cortes</b> (2019); <b>Institute for Strategy &amp; Competitiveness</b> (n.d.).</p>
          <p><b>Zara India store locator</b> — ZARA PHOENIX MARKET, Kurla West (read 3 Dec 2026). <b>Phoenix Marketcity Mumbai</b> brand page (read 3 Dec 2026). <b>© OpenStreetMap contributors</b> (ODbL). <b>India Retailing</b> (2023), UNIQLO opening at Phoenix Marketcity. <b>Crew recollection</b> of the lower level, 3 Dec 2026.</p>
          <p><b>About the visuals</b> — the 3D store is a ${DISC}. The outline is traced from the photographed evacuation plan (no scale); the lower level, entrance, lift, stair and surroundings are inferred or illustrative; neighbouring units are anonymous. Materials follow our photographs. People in the model are anonymous figures. Exhibits A–F are the group’s own photographs.</p>
          <p><b>Ratings</b> — SWOT, Five Forces and strategy labels are our analysis. ESG figures are group-wide. Recommendation 3 is AI-suggested, for the group to confirm.</p>
        </div>`),
      },
    },
  ];

  window.STORY = { cues, chapters };
})();
