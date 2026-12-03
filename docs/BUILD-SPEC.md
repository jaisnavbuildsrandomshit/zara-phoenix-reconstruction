# Build spec: three-level shell and 50 m surroundings

> Historical spec, 3 Dec 2026. Superseded in places: no exploded view, no lvB state, no ledger.html; levels follow extrude/solid plus a clip (build-plane) state.

Read `docs/EVIDENCE-LEDGER.md` first. Every new element carries one evidence status: VERIFIED, INFERRED, UNKNOWN or CONFLICT.

## Coordinate frame
- Metres. Origin (0,0,0) is the **provisional store reference point (PRP)**: the mid-frontage, at the evacuation plan's "YOU ARE HERE", on level 0 finished floor.
- +x is right when looking from the mall into the store. −z goes into the store toward the back wall, and +z goes out to the mall. +y is up.
- The model is not geo-registered and its north is unknown. Never draw a north arrow.

## Plan trace (from `docs/reference/evac-plan-zoom-1000x1075.png`, a level-1 plan)
Pixel → model: `x = (px − 490) * K`, `z = (py − 690) * K`, with `K = 0.04` m/px (INFERRED scale, see ledger).
Keep K and the offsets as named constants in one `PLAN` parameter block at the top of `store.js`, so the trace can be re-scaled when real dimensions arrive.

Store outline polygon in pixels (clockwise from the north-west corner of the main block):
```
(395,45) (560,45) (560,35) (820,35) (820,100) (895,100) (895,160) (935,160)
(935,870) (905,1000) (800,1000)           ← east end, circular stair corner
frontage arc (polyline, convex toward the store): (800,1000) (780,900) (700,800) (580,722) (450,690) (300,660) (170,640) (50,630)
(45,630) (45,360) (385,360) (385,45)
```
- Circular stair (INFERRED): centre (850,930) px, radius 80 px, inside the store at the east end of the arc. Use it as the store stair linking all three levels: a spiral with a central column and stone treads, on every level.
- Fitting-room cells (INFERRED, level 1 only): two columns of small cells, x 390–420 px and 460–490 px, y 220–450 px, about 37 px pitch.
- Long counter (INFERRED, possibly the cash desk), level 1: x 640–780, y 115–140 px.
- Bay grid: structural lines at about x 600 and 810, y 250 and 500 px. Use them for the column grid.
- Mall staircase block, **outside** the store (INFERRED): rectangle x 170–385, y 110–330 px.
- Exit route (INFERRED): along the inside of the frontage toward the west end, (45,600) px.
- "YOU ARE HERE" (evacuation-plan sign location): (578,722) px on level 1. Move the evacuation-plan mesh and its pin here (wall-mounted, facing into the store), replacing the old position beside the lift.
- Dashed arc outside the frontage, about 60–90 px out: the mall void/gallery edge (INFERRED). Draw a glass balustrade on levels 1 and −1? No: only level 1 is evidenced, so draw it on level 1 and mark it as a dashed blueprint line on the other levels.

Notes:
- The frontage's curve centre lies on the **mall** side. This reverses the briefing's `arcZ`. Replace `arcZ` with an interpolation of the polyline. Keep an exported `S.frontZ(x)` helper that returns the frontage z for a given x (used by labels and cameras).
- There is **no central atrium or floor void** in the plan. Remove the floor-1 hole and the straight atrium stair. Put the mannequin plinth back near the frontage, on level 0.

## Levels
| Level | y of finished floor | Departments (labels) | Status |
|---|---|---|---|
| −1 (lower) | −5.0 | WOMAN · KIDS | INFERRED (crew recollection) |
| 0 (ground, mall entry) | 0 | WOMAN | VERIFIED sign + recollection |
| 1 (first) | +5.0 | WOMAN · FITTING ROOMS · RETURNS · SELF CHECKOUT (lift sign); crew recall MAN | CONFLICT, show both |

- All three levels use the same outline (INFERRED assumption for −1 and 0).
- Finishes: level 0 uses grey panels and round downlights (S2). Level 1 uses oak walls and ceiling with linear LEDs (S5, S6). Level −1 is UNKNOWN: use a neutral pale finish and the same downlights, with the zone label "finish unverified".
- The lift sits on all three levels. Its position is UNKNOWN: keep it at its existing spot but label it "LIFT · position illustrative".
- Level 0's entrance from the mall corridor sits on the frontage near the PRP. Keep the glass portal and the ramp, and label them "ENTRANCE · position inferred". Level 1 and level −1 have closed glazing along the frontage.
- Existing story content (MAN racks, sale racks, counters, queue, female staff, the messy rack, self-checkout, returns, fitting rooms) must still exist, with its cue cameras and pins re-pointed. Keep the old content on its old levels: counters and queue on 0, self-checkout/returns/fitting rooms on 1. Put KIDS racks (lower rails) and some WOMAN racks on −1.

## Surroundings (all in the `OUT` group)
- A mall corridor floor slab on each level (polished dark, as the original corridor material), following the frontage arc outward, about 6–8 m wide.
- The void/gallery edge from the dashed arc: on level 1 a glass balustrade with a steel rail. Level 0 is the void floor (the mall court), so leave it open.
- The mall staircase block: a solid mass with "STAIRCASE BLOCK" lettering in blueprint style.
- Neighbouring units: anonymous dark volumes along the corridor, both sides of the store, and across the court where they fall inside 50 m. Shopfront glazing with a warm glow strip. **No brand names.** Each carries a small label: "NEIGHBOURING UNIT · tenant unverified".
- **The 50 m ring**: a thin line circle of radius 50 m centred on the PRP, drawn at every level in the blueprint style. Add a PRP marker: a small vertical pin with the label "PROVISIONAL REFERENCE POINT · not a verified entrance".
- Beyond 50 m: nothing, or fade to black with fog. **The mall exterior is not modelled** (ledger: probably outside the radius).
- Shadows: keep anything outside x/z ±30 from casting shadows. Make all materials with `std()`/`bas()` so the fades work. Set `bp:false` on things that shouldn't appear in the blueprint line work.

## Engine
- Add a level group `FB` (level −1) alongside F0 and F1. The extrude sequence goes FB → F0 → F1, or FB appears in its own beat.
- Wire the state keys so the cascade still works. Add `lvB` (0..1 visibility/explode) and `explode` (vertical separation for an exploded three-level view).
- Before `S.build()`, run `await document.fonts.ready` so canvas lettering uses the bundled fonts.

## Story (story.js)
- Retitle the disclosure everywhere: "photo-informed reconstruction · not an architectural plan or verified 1:1 replica".
- Prologue Schematic 02: "Three levels" (−1, 0, 1), sourced as lift sign + crew recollection, with the conflict noted.
- New beat after the prologue, "Within 50 metres": a top-down view of the ring, PRP, corridor, staircase block and anonymous units, with the ledger status tags.
- New beat "Three levels, exploded": an exploded view with level labels and the department conflict shown.
- Debrief: add an "Evidence ledger" beat (p-center panel) summarising VERIFIED / INFERRED / UNKNOWN / CONFLICT counts and the missing-data list (short), and update the Sources beat with the S9–S12 citations: Zara India store locator (read 3 Dec 2026); Phoenix Marketcity Mumbai brand page (read 3 Dec 2026); © OpenStreetMap contributors (ODbL); India Retailing (2023).
- New status tags use the classes `tag verified`, `tag inferred`, `tag unknown`, `tag conflict`. The Haiku typesetter adds their CSS to `css/briefing.css`. Do NOT edit `briefing.css` yourself.
- Number-key jumps (1–9, 0 → Files 01–10) must still land on the file cards.
