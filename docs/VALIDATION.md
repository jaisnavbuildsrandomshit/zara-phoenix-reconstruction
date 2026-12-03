# Validation: 3 Dec 2026

Tested in the Claude desktop browser pane (Chromium) at 1600×900, served with `py -3 -m http.server` on 127.0.0.1.

## Presentation checks
| Check | Result |
|---|---|
| Boot, console errors | No errors |
| All 39 beats forward and back via `BRIEF.jump(i)` | No errors |
| Number keys 1–9, 0 | They land on the File 01–10 cards (0-based cue indices 6, 9, 12, 15, 19, 23, 26, 27, 29, 31) |
| Exhibits A–F | All six load (750×1000) |
| Offline | Zero requests to other hosts. Fonts are served from `fonts/` (Bodoni Moda, Inter, JetBrains Mono, all OFL) |
| Opened from disk (`file://`) | Headless Edge boots and reaches beat 1/39 with no server |
| People | CC0 models by Quaternius (Poly Pizza), embedded in `js/people-data.js`. Build-time check reports 0 route overlaps with fixtures |
| Real-time motion at full frame rate | Not yet verified. The Claude window was minimised during the test |

## Photo-viewpoint comparison
These are renders from the cue cameras of the exhibit beats, compared feature by feature. A visual match is **not** evidence of scale.

| Exhibit | Matches | Mismatches / uncertainty |
|---|---|---|
| A: lift sign | The sign text and layout, grey dimensional letters on a white wall, and the stainless lift doors to the sign's right. The sign was moved left of the lift to match the photo. | The lift and sign position in the plan is illustrative. The photo's pier corner and narrow wall return are not modelled. A faint "ZARA" seen once over the lift door was traced to the title/boot overlay fading, not to 3D geometry. Leaving panels and the boot screen are now removed after their fade. A re-check in real time is pending. |
| B: cash desk | Pale panelled walls, round recessed downlights, the ZARA logo on the back wall, light counters, rope stanchions | The CCTV domes, exit sign and the "IN →" sign are not modelled. Which floor the photo shows is not stated. |
| C: evacuation plan | An acrylic-framed plan mounted at the plan's own "YOU ARE HERE" position | The plan graphic in the model is schematic, not a copy of the sign. |
| D: extinguisher | A stainless-sleeved extinguisher beside the lift on level 1 | The photo's white service door and concrete-grey floor are not modelled. |
| E/F: self-checkout | Oak walls and ceiling, linear LED panels, "SELF CHECKOUT" lettering, stainless counters with screens | The counter detail (recess, card reader) is simplified. The glazing seen at the right of E is not placed. The "← IN" sign is not modelled. |

The cash desk is now a continuous stone counter with small dark screens, and visible round downlights.

## Not verified
- No measured dimensions exist. Every size comes from the scale inferred from the evacuation-plan photo (see `EVIDENCE-LEDGER.md`).
- Real-time camera motion at full frame rate. Only beat logic and exhibits were checked.
- Not tested on a projector or a low-end laptop.
