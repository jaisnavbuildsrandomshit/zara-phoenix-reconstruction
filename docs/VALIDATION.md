# Validation: 3 Dec 2026

Tested in the Claude desktop browser pane (Chromium) at 1600×900, served with `py -3 -m http.server` on 127.0.0.1.

## Presentation checks
| Check | Result |
|---|---|
| Boot, console errors | No errors |
| All 38 beats via `BRIEF.jump(i)` | No errors |
| Number keys 1–9, 0 | They land on the File 01–10 cards (cues 5, 8, 11, 14, 18, 22, 25, 26, 28, 30) |
| Exhibits A–F | All six load (750×1000) |
| Offline | Zero requests to other hosts. Fonts are served from `fonts/` (Bodoni Moda, Inter, JetBrains Mono, all OFL) |
| Frame rate | About 28 fps reported in the embedded pane (it was partly hidden, so this is not a reliable number). The engine's automatic resolution drop is unchanged |

## Photo-viewpoint comparison
These are renders from the cue cameras of the exhibit beats, compared feature by feature. A visual match is **not** evidence of scale.

| Exhibit | Matches | Mismatches / uncertainty |
|---|---|---|
| A: lift sign | The sign text and layout, grey dimensional letters on a white wall, and the stainless lift doors to the sign's right. The sign was moved left of the lift to match the photo. | The lift and sign position in the plan is illustrative. The photo's pier corner and narrow wall return are not modelled. A faint "ZARA" logo shows through the lift door at some angles (render artefact). |
| B: cash desk | Pale panelled walls, round recessed downlights, the ZARA logo on the back wall, light counters, rope stanchions | The photo shows one continuous counter; the model has separate counter units. The CCTV domes, exit sign and the "IN →" sign are not modelled. Which floor the photo shows is not stated. |
| C: evacuation plan | An acrylic-framed plan mounted at the plan's own "YOU ARE HERE" position | The plan graphic in the model is schematic, not a copy of the sign. |
| D: extinguisher | A stainless-sleeved extinguisher beside the lift on level 1 | The photo's white service door and concrete-grey floor are not modelled. |
| E/F: self-checkout | Oak walls and ceiling, linear LED panels, "SELF CHECKOUT" lettering, stainless counters with screens | The counter detail (recess, card reader) is simplified. The glazing seen at the right of E is not placed. The "← IN" sign is not modelled. |

## Not verified
- No measured dimensions exist. Every size comes from the scale inferred from the evacuation-plan photo (see `EVIDENCE-LEDGER.md`).
- Not tested on a projector or a low-end laptop.
- Not tested by opening `index.html` directly from disk (`file://`), which some browsers restrict. Serve the folder if the page is blank.
