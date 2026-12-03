# Zara Phoenix Marketcity: photo-informed reconstruction

**Live:** https://jaisnavbuildsrandomshit.github.io/zara-phoenix-reconstruction/ (press → to begin, F for fullscreen)

An offline 3D briefing about the Zara store at Phoenix Marketcity, Kurla, Mumbai. It is built with HTML, CSS and Three.js. The entry point is `index.html`.

The store model is a photo-informed reconstruction. It is not an architectural plan, and it is not a verified 1:1 replica. No measured dimensions exist yet. Sizes come from an inferred scale. The presentation says this on screen.

## Open it

- Double-click `index.html`. Chrome or Edge recommended.
- If the page is blank, serve the folder instead. Run this from this folder:

  `py -3 -m http.server 8765 --bind 127.0.0.1`

  Then open http://127.0.0.1:8765/

Keep the whole folder together. The page needs `lib/`, `js/`, `css/`, `evidence/` and `fonts/`.

## Controls

Next: → / Space / PageDown / click. Previous: ← / PageUp / right-click. Jump to File 01 to 10: 1 to 9 and 0. Home / End: first / last beat. N: notes. M: music and sound (off by default). B or `.`: blackout. H: hide HUD. F: fullscreen.

## Disclosure

Labels carry evidence tags: VERIFIED, INFERRED, UNKNOWN or CONFLICT. The store and its surroundings are photo-informed. The 50 m radius is measured from a provisional reference point, not a verified entrance.

## Evidence and licences

- `docs/EVIDENCE-LEDGER.md`: sources, and what is verified, inferred, unknown or in conflict.
- `docs/VALIDATION.md`: test results and photo-viewpoint comparison.
- `docs/BUILD-SPEC.md`: historical build spec.
- `assets/people-src/SOURCES.md`: source and licence for the people models (CC0).
- `fonts/OFL-*.txt`: licences for the bundled fonts (SIL Open Font License).
- `lib/LICENSE-three.txt`: licence for Three.js and the vendored loaders (MIT).

## Rebuild the people data

The people models are embedded in `js/people-data.js`, so the deck opens from disk. After you change the GLB files in `assets/people-src/`, run this from this folder:

`py -3 -I tools/embed_glb.py`

Do not edit `js/people-data.js` by hand. If you delete the GLB files and run the script again, the people fall back to procedural models.
