# EP05 Natural Rig & Cinematic Revision V3
Derived from the supplied V2 cumulative project. Source ready for **review**, publication HOLD.
1080x1920, 30fps, 2598 frames (86.60s). Preserve original Adam heads, source narration, HUD, captions and all original timeline boundaries. The mix was regenerated, not the narrator.

## Changes implemented
- `src/characters/hands.mjs`: distinct test pack pinch, cup handle contact, phone edge grip, mango cradle; rounded contact silhouettes, continuous wrist bridge driven by the solved forearm tangent, no second hand overlay. Still a stylized 2D contact design, not anatomically articulated 3D fingers or a physical collision solver.
- `src/characters/rig.mjs`: removed the contrasting capsule-like sleeve patches, subtler seam/cuff detail. Existing views, logo rule, original head art and unique ownership retained.
- `src/animation/world.mjs`: staggered sleeper anchors and pillows to reduce overlap in S06; retained metric bed and existing authored rise motion. Reduced vignette.
- `src/spatial/sets.mjs` and `geometry.mjs`: revised material palette, reduced fog, more contrast in lighting, additional shelf, mosaic, trim, and arena accents. Court remains 20x40m. Low-poly projection, not actual PBR.
- `src/cinematic/direction.mjs`/`render.mjs`: larger selected physical camera sweeps, elevation arcs and bounded reaction punch-ins, less dark edge wash. Existing geometric head protection remains active. Camera moves remain restricted in contact-sensitive shots.
- `src/graphics/action-fx.mjs`: seeded/deterministic reaction marks, sweat, speed streaks and atmospheric motes, omitted in key birth shots. Existing graphics, POV, HUD and subtitle layout retained.
- `tools/build-audio.py`: raised SFX bus from 1.3 to 2.05 and ambience 1.6 to 2.1 before linked mastering. Same 95 cue events and original score; all audio remains procedural. Source VO unchanged; master and four stems regenerated.

## Validation and review
`npm test` existing suite passed; additional V3 test passed independently and now appended to npm test. `test-log-v3.txt`, `test-results-v3.json`, `test-results-rig-repair.json`, `test-results-P05.json`, `test-results-P07.json` reflect actual new runs. 28 midpoint stills and 5 selected motion excerpts were generated from shared SVG source with CairoSVG/ffmpeg; preview montage is 360x640 at 10fps, with current master audio excerpts. Not Remotion. Earlier preview assets are historical. No full 30fps render or dependency-based typecheck was executed here; the previously known installation blocker was not retried. No score or publication approval is claimed. Remaining limitations: 2D hand/character silhouette, depth sorting approximation, limited motion interpolation, some side poses and collision/contact still may look artificial. Subtitle/VO timing not forced-aligned. Review full render in Muse and do not regress to old renderer.
