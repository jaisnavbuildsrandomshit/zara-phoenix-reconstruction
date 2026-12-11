/* =====================================================================
   STORY — one title starter, then exactly TEN slides, matching the group's
   ten-slide presentation script (docs/PRESENTER-SCRIPT.md, from the supplied original).
   One → per slide: title → slide 1, then nine presses from slide 1 to slide 10. Slide 10 holds for Q&A.
   cam: p = camera position, l = look-at, via = fly-through waypoints; or rig = { l, fov, tilt, az, r }
   st:  the COMPLETE scene state for the slide (every slide sets every channel, so nothing cascades
        from a previous slide and a jump or a back-step always lands on the same picture).
   Copy rules: on-screen text only supports what is said on that slide. Only what is photographed
   (Exhibits B, D, E), recorded in the visit notes (1 Nov 2026, 4:50–5:30 p.m.) or published with a
   named source. No narration of building levels. The model is an illustration.
   Panel anatomy: kicker → headline → evidence rows → footnote (the caveat).
   ===================================================================== */
(function () {
  const TAG = {
    photo: '<span class="tag photo">PHOTO</span>',
    visit: '<span class="tag visit">VISIT</span>',
    src: '<span class="tag web">SOURCE</span>',
    ours: '<span class="tag ours">OUR ANALYSIS</span>',
    group: '<span class="tag group">GROUP-WIDE</span>',
    ai: '<span class="tag ai">AI-SUGGESTED</span>',
  };
  const kick = (t) => `<div class="kick r">${t}</div>`;
  const hl = (t) => `<div class="hl r">${t}</div>`;
  const it = (n, t, tags = '', sub = '') => `<div class="it${n ? ' has-n' : ''} r">${n ? `<div class="n">${n}</div>` : ''}<div class="t">${tags}${t}${sub ? `<small>${sub}</small>` : ''}</div></div>`;
  const foot = (t) => `<div class="foot r">${t}</div>`;
  const sec = (t) => `<div class="sec r">${t}</div>`;
  const ex = (src, cap, stamp, cls = '') => `<div class="ex${cls ? ' ' + cls : ''} r"><img src="evidence/${src}" alt="${cap}"><div class="stamp">${stamp}</div><div class="cap">${cap}</div></div>`;
  const snap = (lbl, tags, t, lim) => `<div class="snap r"><div class="sl">${lbl}</div><div class="t">${tags}${t}</div>${lim ? `<small>${lim}</small>` : ''}</div>`;
  const act = (n, t, concept, check) => `<div class="act r"><div class="n">${n}</div><div class="t">${t}</div><div class="m"><b>${concept}</b> <span class="ck">✓</span> ${check}</div></div>`;
  const box = (inner, cls = '') => `<div class="box${cls ? ' ' + cls : ''}">${inner}</div>`;
  const wave = (cls = '') => { let s = ''; for (let i = 0; i < 56; i++) s += `<i class="${i % 9 === 4 || i % 9 === 5 ? 'ann' : ''}" style="animation-delay:${(-Math.random() * 1.2).toFixed(2)}s;animation-duration:${(0.7 + Math.random() * 0.9).toFixed(2)}s"></i>`; return `<div class="wave${cls ? ' ' + cls : ''} r">${s}</div>`; };

  const VISIT = 'Zara, Phoenix Marketcity, Kurla · visit 1 Nov 2026, 4:50–5:30 p.m.';
  const RNA = 'Retail News Asia (21 May 2018)';
  const GY = -5.3;                                            // the blueprint drawing ground (STORE.GY)

  /* every slide states every channel (see header) */
  const BASE = { build: 8, grid: 0, wire: 0, solid: 1, lights: 1, roof: 0, open: 3, queue: 12, spread: 0, tidy: 0, focusOn: 0, focus: [0, 0, 0], lb: 0, kn: 5 };
  const ST = (o) => ({ ...BASE, ...o });

  /* the spoken script, one entry per slide, shown with N for rehearsal (docs/PRESENTER-SCRIPT.md) */
  const P = (...ps) => ps.map((p) => `<p>${p}</p>`).join('');
  const CUE = (n, title) => `<p><b>▶ After the last line: press → once for Slide ${n} — ${title}.</b></p>`;

  const cues = [
    /* ============================== TITLE STARTER (not a slide) ============================== */
    {
      ch: 0, cam: { rig: { l: [0, GY, -7.5], fov: 8, tilt: 89.4, az: 0, r: 31 }, d: 0.1 },
      st: ST({ build: 0, solid: 0, lights: 0, lb: 1 }),
      panel: {
        pos: 'p-title', html: `<div class="ttl">
          <div class="pre r">INDITEX · TRENT · PRINCIPLES OF MANAGEMENT</div>
          <div class="zara"><span>Z</span><span>A</span><span>R</span><span>A</span></div>
          <div class="loc r">PHOENIX MARKETCITY · KURLA · MUMBAI</div>
          <div class="coord r">FIELD VISIT 01 NOV 2026 · 16:50–17:30</div>
          <div class="obj r">Operation Thread — how does Zara’s fast-fashion model work in a real store?</div>
          <div class="crew r">MADE BY JAISNAV MOHAPATRA</div>
          <div class="go r">PRESS → FOR SLIDE 1</div></div>`,
      },
      notes: '<p><b>Title screen.</b> Press → once for Slide 1 before speaking. After that, one press per slide: nine presses take you from Slide 1 to Slide 10. Stay on Slide 10 for the Q&amp;A.</p><p>Controls: → / Space / PageDown / clicker = next · ← / PageUp = back · 1–9, 0 = Slide 1–10 · Home = title · End = Slide 10 · B = blackout · N = these notes · H = hide HUD · F = fullscreen.</p>',
    },

    /* ============================== SLIDE 1 ==============================
       The model assembles behind the panel (blueprint → slabs → frame → fit-out → surroundings) in one move:
       decorative only, the slide's content is on screen as soon as the title card clears. */
    {
      ch: 1, card: { file: 'SLIDE 01 / 10', kicker: 'OUR QUESTION · ONE DOCUMENTED VISIT', title: 'Brand and growth', sub: 'How does Zara’s fast-fashion model work in a real store?' },
      cam: { rig: { l: [0.5, -0.6, -6.5], fov: 24, tilt: 31, az: 36, r: 25 }, d: 7.6, orbit: 0.01 },
      st: ST({}), tw: { build: [6.2, 1.5], solid: [0.5, 2.7], lights: [1.4, 6.0], lb: [1, 1.2] },
      panel: {
        pos: 'p-wide-l', html: box(`${kick('01 · Brand and growth')}${hl('How does Zara’s fast-fashion model work <em>in a real store?</em>')}
        <div class="items">
          ${it('', '<b>Zara, Phoenix Marketcity, Kurla</b> · 1 Nov 2026, 4:50–5:30 p.m.', TAG.visit, 'The 3D model is based on photos and illustrates the talk. It isn’t a measured plan.')}
          ${it('', 'First shop: <b>A Coruña, Spain, 1975</b>. Now Inditex’s flagship brand', TAG.src)}
          ${it('', 'Inditex and Trent run Zara in India through a <b>joint venture</b>', TAG.src)}
        </div>
        <div class="lbl r sp">INDIA · FY26 · REPORTED FIGURES</div>
        <div class="stats r">
          <div class="stat"><div class="v" data-count="22">0</div><div class="c">Stores</div></div>
          <div class="stat"><div class="v">₹<span data-count="2749" data-fmt="in">0</span><small>cr</small></div><div class="c">Revenue</div></div>
          <div class="stat"><div class="v">₹<span data-count="204">0</span><small>cr</small></div><div class="d neg">▼ ABOUT 32%</div><div class="c">Joint-venture profit</div></div>
        </div>
        ${foot('That profit is for the joint venture. The store count alone doesn’t show growth that year.')}`),
      },
      note: 'India figures: financial year ended 31 March 2026, as reported. The 3D model is photo-informed and illustrative.',
      src: 'Source: Group store visit; Inditex (2026); The Economic Times (n.d.); Scholar Commons (n.d.)',
      notes: '<p><b>Speaker 1 · 0:00–1:00</b></p>' + P(
        'Good morning. We’re Group 3, and our question is: how does Zara’s fast-fashion model work in a real store? We visited Zara at Phoenix Marketcity in Kurla, Mumbai, on 1 November 2026, from 4:50 to 5:30 p.m. The 3D model is based on photos and is there to illustrate the talk. It isn’t a measured plan.',
        'Zara opened its first shop in A Coruña, Spain, in 1975. It is now Inditex’s flagship brand. Inditex and Trent run Zara in India through a joint venture. For FY26, the reported figures were 22 stores, ₹2,749 crore in revenue and ₹204 crore in profit, down about 32 percent. That profit is for the joint venture, and the store count alone doesn’t show growth that year.') + CUE(2, 'External environment'),
    },

    /* ============================== SLIDE 2 ============================== */
    {
      ch: 2, card: { file: 'SLIDE 02 / 10', kicker: 'INDIA AND SINGAPORE · EIGHT FORCES', title: 'External environment', sub: 'What does Zara’s management have to respond to?' },
      cam: { p: [-3, 2.55, 25], l: [-6.5, 4.4, 0], fov: 43, via: [[-17, 3.7, 29]], d: 4.4, push: 1.1 },
      st: ST({}),
      panel: {
        pos: 'p-wide-r', html: box(`${kick('02 · External environment')}${hl('What does management have to <em>respond to?</em>')}
        <table class="env r"><thead><tr><th>FORCE</th><th>INDIA</th><th>SINGAPORE</th></tr></thead><tbody>
          <tr><td>Customers · competitors</td><td>H&amp;M and Uniqlo are named rivals</td><td>How a flagship stands out among other fashion options</td></tr>
          <tr><td>Government · economy</td><td>Single-brand retail rules; softer FY26 sales</td><td>GST is 9%</td></tr>
          <tr><td>Society · culture</td><td colspan="2">Festival demand and shopping habits</td></tr>
          <tr><td>Technology</td><td colspan="2">Published example: RFID stock tracking at VivoCity, 2018</td></tr>
          <tr><td>Suppliers · community</td><td colspan="2">Supplier reliability; local community needs</td></tr>
        </tbody></table>
        ${foot('We didn’t measure their effects in either market.')}`),
      },
      note: 'Single-brand retail rules are background; we do not claim how Zara complies with them. Singapore GST: 9% from 1 Jan 2024.',
      src: 'Source: The Economic Times (n.d.); Financial Express (n.d.); BW Retailworld (n.d.); DPIIT (2019); Inland Revenue Authority of Singapore (2024); ' + RNA,
      notes: '<p><b>Speaker 1 · 1:00–2:00</b></p>' + P(
        'What does Zara’s management have to respond to? Start with customers and competitors. In India, H&amp;M and Uniqlo are named rivals. In Singapore, the question is how a flagship stands out among other fashion options.',
        'Government and the economy matter too. In India, we looked at single-brand retail rules and softer FY26 sales. In Singapore, GST is nine percent.',
        'For society and culture, managers can track festival demand and shopping habits. For technology, there’s a published example: RFID stock tracking at VivoCity in 2018. Supplier reliability and local community needs also belong on the list. We didn’t measure their effects in either market.',
        'How does Zara compete?') + CUE(3, 'Strategy and ESG'),
    },

    /* ============================== SLIDE 3 ============================== */
    {
      ch: 3, card: { file: 'SLIDE 03 / 10', kicker: 'OUR ANALYSIS · SWOT · FIVE FORCES · ESG', title: 'Strategy and ESG', sub: 'Differentiation: frequent new styles give shoppers a reason to come back' },
      cam: { p: [3.0, 1.6, -0.2], l: [-2.4, 1.3, -3.3], fov: 42, d: 4.2, push: 0.5 },
      st: ST({ focus: [-2.4, 0.21, -3.2], focusOn: 1, kn: 35.6 }),
      panel: {
        pos: 'p-xwide-r', html: box(`${kick('03 · Strategy and ESG · our analysis')}${hl('Differentiation: frequent new styles; <em>speed is the main draw</em>')}
        <table class="swot r"><thead><tr><th></th><th>INDIA</th><th>SINGAPORE</th></tr></thead><tbody>
          <tr><td class="k">S</td><td>Brand recognition and fast refresh</td><td>Flagship RFID stock tracking, reported 2018</td></tr>
          <tr><td class="k">W</td><td>Falling profit</td><td>No store-specific weakness established</td></tr>
          <tr><td class="k">O</td><td>Improving checkout</td><td>Using stock data</td></tr>
          <tr><td class="k">T</td><td>H&amp;M and Uniqlo</td><td>Rivalry</td></tr>
        </tbody></table>
        ${sec('Porter’s Five Forces · both markets')}
        <div class="ff r"><span><b>Buyers</b>Easy switching</span><span><b>Substitutes</b>e.g. online fashion</span><span><b>Rivalry</b>Direct</span><span><b>New entrants</b>Stores take investment</span><span class="na"><b>Suppliers</b>Not measured</span></div>
        ${foot('<b>ESG:</b> Inditex reports a Fibres Plan and a supplier environmental programme. Our visit didn’t audit those group initiatives.')}`),
      },
      note: 'SWOT, Five Forces and the strategy label are our analysis. The ESG initiatives are group-wide, not India-only.',
      src: 'Source: Inditex (2026); The Economic Times (n.d.); Financial Express (n.d.); ' + RNA + '; Bright & Cortes (2019); Institute for Strategy & Competitiveness (n.d.)',
      notes: '<p><b>Speaker 2 · 2:00–3:05</b></p>' + P(
        'Our strategy reading is differentiation: Zara gives shoppers a reason to come back with frequent new styles. We see speed as the main draw.',
        'In our SWOT for India, brand recognition and fast refresh are strengths. Falling profit is a weakness, improving checkout is an opportunity, and H&amp;M and Uniqlo are threats. In Singapore, the flagship’s RFID stock tracking, reported in 2018, is a strength. Using stock data is an opportunity. We have not established a store-specific weakness in Singapore, and rivalry is a threat.',
        'In Porter’s Five Forces, we see easy switching and alternatives like online fashion in both markets. There’s direct rivalry, and opening stores takes investment. We didn’t measure supplier power.',
        'Inditex reports a Fibres Plan and a supplier environmental programme. Our visit didn’t audit those group initiatives.') + CUE(4, 'Organising'),
    },

    /* ============================== SLIDE 4 ============================== */
    {
      ch: 4, card: { file: 'SLIDE 04 / 10', kicker: 'STORE VISIT · KURLA', title: 'Organising', sub: 'Dividing work so that people know what to do and where to go' },
      cam: { p: [-1.5, 4.1, 2.0], l: [9.5, 0.5, -16], fov: 48, d: 4.2, orbit: 0.006 },
      st: ST({ kn: 35.6 }),
      panel: {
        pos: 'p-wide-l', html: box(`${kick('04 · Organising · what we saw in Kurla')}${hl('Dividing work so people know <em>what to do and where to go</em>')}
        <div class="ex-row">${ex('image-4-2.jpg', 'Rope lane at the staffed checkout desk', 'EXHIBIT B')}
        <div class="col"><div class="items">
          ${it('', 'Staff helped customers with sizes and stock', TAG.visit)}
          ${it('', 'A rope lane at the staffed checkout desk', TAG.photo)}
          ${it('', 'Sale items on separate racks', TAG.visit)}
        </div></div></div>
        ${foot('One documented visit: we can describe these visible tasks, but not how many staff were assigned or who reported to whom.')}`),
      },
      pins: [
        { follow: 'staff0:2', k: 'Visit', v: 'Staff help with sizes and stock', dx: 60, dy: -80 },
        { p: [7.5, 0.9, -16], k: 'Exhibit B', v: 'Rope lane at staffed checkout', dx: -60, dy: 70 },
        { p: [14.2, 1.5, -18.3], k: 'Visit', v: 'Sale items on separate racks', dx: 50, dy: -90, warm: true },
      ],
      note: 'Black figures with badges are illustrative staff. Rack and counter positions in the model are illustrative.',
      src: 'Source: Group store visit (Exhibit B and visit notes) · ' + VISIT,
      notes: '<p><b>Speaker 2 · 3:05–4:00</b></p>' + P(
        'Now let’s look at what we saw in Kurla. Organising means dividing work so that people know what to do and where to go. Our visit notes say staff helped customers with sizes and stock. Exhibit B shows a rope lane at the staffed checkout desk. We also noted that sale items were on separate racks.',
        'That gives us a few examples of how the store groups tasks and helps customers find their way. We have one documented visit, so we can describe those visible tasks, but we can’t say how many staff were assigned or who reported to whom.',
        'Take us through checkout.') + CUE(5, 'Controlling'),
    },

    /* ============================== SLIDE 5 ============================== */
    {
      ch: 5, card: { file: 'SLIDE 05 / 10', kicker: 'STORE VISIT · CHECKOUT AND RAILS', title: 'Controlling', sub: 'Set a target, check what actually happens, act if the result misses' },
      cam: { p: [12, 2.15, -8], l: [4.5, 1.45, -22.6], fov: 39, d: 3.8, push: 0.65 },
      st: ST({ kn: 35.6 }),
      panel: {
        pos: 'p-wide-l', html: box(`${kick('05 · Controlling · checkout and rails')}${hl('Set a target, check what happens, <em>act if it misses</em>')}
        <div class="ex-row">${ex('image-4-2.jpg', 'Ropes show where to line up for staffed checkout', 'EXHIBIT B')}
        <div class="col"><div class="items">
          ${it('', 'The ropes show customers where to line up', TAG.photo)}
          ${it('', 'Long queues in our notes; we didn’t time the wait', TAG.visit)}
          ${it('', 'Some dusty, marked or untidy garments; not photographed', TAG.visit)}
        </div></div></div>
        <div class="apply r"><div class="cell"><span class="lbl">Checkout</span><div class="t">Compare actual waits with a target</div></div><div class="cell"><span class="lbl">Rails</span><div class="t">Check garment condition regularly, not on one visit</div></div></div>`),
      },
      pins: [
        { p: [7.5, 0.9, -16], k: 'Exhibit B', v: 'Ropes show where to line up', dx: 60, dy: 80 },
        { p: [5.5, 1.4, -23.2], k: 'Visit', v: 'Long queues; wait not timed', dx: 40, dy: -90, warm: true },
      ],
      note: 'Queue length and lit counters in the model are illustrative, not a count. Dust and marks are from our notes only.',
      src: 'Source: Group store visit (Exhibit B and visit notes) · ' + VISIT,
      notes: '<p><b>Speaker 3 · 4:00–5:00</b></p>' + P(
        'Look at Exhibit B. The ropes show customers where to line up for staffed checkout. Our visit notes describe long queues, but we didn’t time the wait. The notes also describe some dusty, marked or untidy garments. We didn’t photograph those garments.',
        'In management, controlling means setting a target, checking what actually happens, and acting if the result misses the target. For checkout, we could compare actual waits with a target. On the rails, we could check garment condition regularly instead of relying on one visit.') + CUE(6, 'Culture and CSR'),
    },

    /* ============================== SLIDE 6 ============================== */
    {
      ch: 6, card: { file: 'SLIDE 06 / 10', kicker: 'STORE VISIT · CORPORATE CULTURE · ETHICS AND CSR', title: 'Culture and CSR', sub: 'What customers could hear, and what the visit can and can’t tell us' },
      cam: { p: [-2.6, 8.6, 1.2], l: [-10.5, 5.8, -9.5], fov: 48, via: [[12.8, 2.0, 9.6], [8, 7.8, 9.0]], d: 5.6, push: 0.3 },
      st: ST({ roof: 1 }),
      panel: {
        pos: 'p-wide-r', html: box(`${kick('06 · Culture and CSR')}${hl('What customers heard, <em>and what a visit can’t prove</em>')}
        ${sec('Corporate culture')}
        ${wave('sm')}
        <div class="lbl legend r"><span>HOUSE MUSIC</span><span class="w">STAFF ANNOUNCEMENTS</span></div>
        ${it('', 'Both in our notes: things customers could hear', TAG.visit, 'The music is one clue about the atmosphere Zara presents to shoppers')}
        ${sec('Ethics and CSR')}
        <div class="ex-row">${ex('image-5-2.jpg', 'Fire extinguisher beside the lift', 'EXHIBIT D', 'ex-ext')}
        <div class="col"><div class="items">
          ${it('', 'A safety provision was visible', TAG.photo, 'Not proof the store meets every safety requirement')}
          ${it('', 'No recycling signs recorded', TAG.visit, 'Doesn’t show whether a recycling system was in place or how well it worked')}
        </div></div></div>`),
      },
      pins: [{ p: [-13.25, 5.75, -12.85], k: 'Exhibit D', v: 'Extinguisher beside the lift · position illustrative', dx: -40, dy: 90 }],
      note: 'Music and announcements are from our notes; they were not recorded. The lift and extinguisher positions in the model are illustrative.',
      src: 'Source: Group store visit (Exhibit D and visit notes) · ' + VISIT,
      notes: '<p><b>Speaker 3 · 5:00–6:00</b></p>' + P(
        'Our notes record house music and staff announcements. Those are things customers could hear during the visit. The music gives us one clue about the atmosphere Zara presents to shoppers.',
        'For ethics and responsibility, Exhibit D shows a fire extinguisher. That tells us a safety provision was visible. It doesn’t tell us whether the store meets every safety requirement. Our visit notes didn’t record any recycling signs. That doesn’t tell us whether a recycling system was in place or how well it worked.',
        'What did we see about technology and inclusion?') + CUE(7, 'Innovation, diversity and global assortment'),
    },

    /* ============================== SLIDE 7 ============================== */
    {
      ch: 7, card: { file: 'SLIDE 07 / 10', kicker: 'STORE VISIT · CHANGE AND INNOVATION · DIVERSITY · GLOBAL', title: 'Innovation, diversity and global assortment', sub: 'Another way to pay, three languages heard, and what we didn’t log' },
      cam: { p: [4.0, 6.8, -17.0], l: [9.0, 6.3, -26], fov: 46, d: 3.8, push: 0.5 },
      st: ST({ roof: 1 }),
      panel: {
        pos: 'p-wide-l', html: box(`${kick('07 · Innovation · diversity · global assortment')}${hl('Another way to pay, <em>three languages heard</em>')}
        <div class="ex-row">${ex('exhibit-e-reader.jpg', 'Self-checkout screen and payment reader', 'EXHIBIT E', 'ex-reader')}
        <div class="col"><div class="items">
          ${it('', '<b>Innovation:</b> customers have another way to pay', TAG.photo, 'Not measured: whether it was faster, how many used it, or whether every customer could use it')}
          ${it('', '<b>Diversity:</b> staff spoke English, Hindi and Marathi', TAG.visit, 'What was heard, not the workforce mix or a language policy')}
        </div></div></div>
        ${foot('<b>Global assortment:</b> to compare products across countries we’d need more than a look at the racks. We didn’t log enough product codes, sizes or prices.')}`),
      },
      pins: [{ p: [9, 6.7, -26.0], k: 'Exhibit E', v: 'Screen + payment reader', dx: -60, dy: -80 }],
      note: 'The languages are what our notes record hearing during one visit. The self-checkout position in the model is illustrative.',
      src: 'Source: Group store visit (Exhibit E and visit notes) · ' + VISIT,
      notes: '<p><b>Speaker 4 · 6:00–7:00</b></p>' + P(
        'Exhibit E shows a self-checkout screen and payment reader. That’s an example of innovation in the store: customers have another way to pay. We didn’t measure whether it was faster, how many people used it, or whether it was accessible to every customer.',
        'On managing diversity, our notes say staff spoke English, Hindi and Marathi. That tells us what was heard during the visit. It doesn’t establish the workforce mix or a language policy. And to compare products across countries, we’d need more than a look at the racks. We didn’t log enough product codes, sizes or prices.') + CUE(8, 'Assortment and price comparison'),
    },

    /* ============================== SLIDE 8 ============================== */
    {
      ch: 8, card: { file: 'SLIDE 08 / 10', kicker: 'INDIA AND SINGAPORE · TWO SNAPSHOTS', title: 'Assortment and price comparison', sub: 'Two snapshots describe different things, so we can’t compare ranges or prices' },
      cam: { p: [8.0, 2.1, -10.5], l: [13.6, 1.0, -18.8], fov: 48, via: [[9, 7.0, 9.6], [9, 2.2, 9.6]], d: 5.4, push: 0.5 },
      st: ST({ focus: [14.2, 0.02, -18.3], focusOn: 1, kn: 35.6 }),
      panel: {
        pos: 'p-wide-l', html: box(`${kick('08 · Assortment and price comparison')}${hl('Two snapshots of <em>different things</em>')}
        ${snap('INDIA · ZARA KURLA', TAG.visit, 'Separate sale racks', 'Our visit, 1 Nov 2026')}
        ${snap('SINGAPORE · VIVOCITY', TAG.src, 'Woman, Basic, TRF and Kids together; menswear in a separate store', 'Retail News Asia, 21 May 2018 · a snapshot from the reopening')}
        ${sec('A fair price comparison would need')}
        <div class="need r"><span>Same product code</span><span>Same selling date</span><span>Sale status</span><span>Taxes</span><span>Exchange rate</span></div>
        ${foot('<b>We can’t compare product ranges or prices.</b> We don’t have a matched sample.')}`),
      },
      pins: [{ p: [14.2, 1.5, -18.3], k: 'Visit', v: 'Sale racks kept separate', dx: 40, dy: -110, warm: true }],
      note: 'Only Kurla was visited. VivoCity details come from a 2018 report, not a visit.',
      src: 'Source: Group store visit; ' + RNA,
      notes: '<p><b>Speaker 4 · 7:00–8:00</b></p>' + P(
        'In Kurla, we noted separate sale racks. For VivoCity, Retail News Asia reported on 21 May 2018 that Woman, Basic, TRF and Kids were together, with a separate menswear store. That’s a snapshot from the reopening.',
        'These two snapshots describe different things, so we can’t compare product ranges or prices. A fair price comparison would need the same product code and selling date, and would have to account for sale status, taxes and the exchange rate. We don’t have a matched sample.',
        'What can we conclude about store format?') + CUE(9, 'Store format and comparison conclusion'),
    },

    /* ============================== SLIDE 9 ============================== */
    {
      ch: 9, card: { file: 'SLIDE 09 / 10', kicker: 'INDIA AND SINGAPORE · FORMATS', title: 'Store format and comparison conclusion', sub: 'A global concept is reported; two snapshots can’t show how far the stores standardise or localise' },
      cam: { p: [8, 21, 50], l: [8, 3, -10], fov: 40, via: [[9, 2.3, 9], [16, 10, 26]], d: 5.4, orbit: 0.012 },
      st: ST({}),
      panel: {
        pos: 'p-xwide-l', html: box(`${kick('09 · Store format and comparison conclusion')}${hl('A reported global concept, <em>not a settled comparison</em>')}
        <div class="ex-row two thumbs">${ex('image-4-2.jpg', 'Staffed checkout', 'EXHIBIT B')}${ex('exhibit-e-reader.jpg', 'Self-checkout', 'EXHIBIT E', 'ex-reader')}</div>
        ${snap('INDIA · ZARA KURLA', TAG.photo, 'Our photos show both staffed checkout and self-checkout')}
        ${snap('SINGAPORE · VIVOCITY', TAG.src, 'At its 2018 reopening: sales area roughly doubled against its own previous format, RFID stock tracking, Zara’s global store concept', 'Retail News Asia, 21 May 2018')}
        ${it('', 'Stock tracking and checkout are different activities: this doesn’t tell us which tools both stores had', TAG.ours)}
        ${foot('The report describes Zara’s global retail concept. <b>These two snapshots can’t establish how far the two stores standardise or localise, or tell us what differs today.</b>')}`),
      },
      note: 'Only Kurla was visited. VivoCity details come from a 2018 report, not a visit.',
      src: 'Source: Group store visit (Exhibits B, E); ' + RNA,
      notes: '<p><b>Speaker 5 · 8:00–9:00</b></p>' + P(
        'At Kurla, our photos show both staffed checkout and self-checkout. Retail News Asia reported that at its 2018 reopening, VivoCity roughly doubled its sales area compared with its own previous format. The report also described RFID stock tracking and Zara’s global store concept. Stock tracking and checkout are different activities, so this doesn’t tell us which tools both stores had.',
        'The report describes Zara’s global retail concept. These two snapshots can’t establish how far the two stores standardise or localise, or tell us what differs today.') + CUE(10, 'Management recommendations'),
    },

    /* ============================== SLIDE 10 (held for Q&A) ==============================
       The three actions, illustrated at once: more tills open and a shorter queue, a guide out on the floor,
       tidier rails. The model turns translucent so all three are visible together; pins in script order. */
    {
      ch: 10, card: { file: 'SLIDE 10 / 10', kicker: 'RECOMMENDATIONS · BUSY PERIODS', title: 'Management recommendations', sub: 'Three actions for busy periods' },
      cam: { p: [-27, 24, 34], l: [5, 3, -9], fov: 40, via: [[-12, 16, 30]], d: 5.5, orbit: 0.014 },
      st: ST({ solid: 0.35, wire: 1, lights: 0.75, open: 6, queue: 4, spread: 1, tidy: 1 }),
      tw: { solid: [3, 2.2], wire: [3, 2.2], lights: [3, 2.2], open: [2.6, 3.0], queue: [4, 3.0], spread: [4.5, 2.6], tidy: [2.6, 3.0] },
      panel: {
        pos: 'p-wide-r', html: box(`${kick('10 · Management recommendations')}${hl('Three actions for <em>busy periods</em>')}
        ${act('01', `${TAG.ai}Time the staffed queue every 15 minutes. Pilot opening another staffed till if waits pass five minutes`, 'Controlling', 'compare median waits before and after')}
        ${act('02', 'Assign one guide to direct willing customers to self-checkout and help with the first scan', 'Organising, innovation', 'track completions and waits at both options, so the queue doesn’t just move elsewhere')}
        ${act('03', 'Check a sample of rails once an hour during busy periods', 'Controlling', 'compare marked or untidy items per check, before and after')}
        ${foot('These are expected benefits, not measured results.')}
        <div class="endmark r"><span class="lbl">Thank you · questions</span><span class="w">ZARA</span></div>`),
      },
      pins: [
        { p: [5.5, 1.4, -23.2], k: '01 · Controlling', v: 'Another staffed till', dx: -60, dy: -60, warm: true },
        { p: [9, 6.7, -26.0], k: '02 · Organising', v: 'Guide at self-checkout', dx: 50, dy: -70 },
        { p: [-11.5, 1.3, -7.6], k: '03 · Controlling', v: 'Hourly rail checks', dx: -70, dy: 60 },
      ],
      note: 'Five minutes is a suggested starting point for the group to confirm. The model shows the actions as illustrations, not results.',
      src: 'Source: Group store visit; recommendations are our analysis',
      notes: '<p><b>Speaker 5 · 9:00–10:00</b></p>' + P(
        'We suggest three actions for busy periods. First, for controlling, time the staffed queue every 15 minutes. Pilot opening another staffed till if waits pass five minutes. Compare median waits before and after.',
        'Second, for organising and innovation, assign one guide to direct willing customers to self-checkout and help with the first scan. Track completions and wait times at both options so the queue doesn’t just move elsewhere.',
        'Third, for controlling, check a sample of rails once an hour during busy periods. To see if garment presentation improves, compare marked or untidy items per check before and after. These are expected benefits. Thank you. We’re ready for your questions.') +
        '<p><b>10:00 — Q&amp;A: HOLD THIS SLIDE. Do not advance.</b> (→ does nothing here; this is the last slide.)</p>',
    },
  ];

  // the progress rail has one segment per slide; its caption is the slide's own title
  const chapters = [];
  cues.forEach((c) => { if (c.card) chapters[c.ch - 1] = `${c.card.file.slice(6, 8)} · ${c.card.title}`; });

  window.STORY = { cues, chapters, slides: chapters.length };
})();
