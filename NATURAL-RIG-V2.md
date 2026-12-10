# EP05 — Natural Rig V2 (revision of RIG_REPAIR, not a new episode)
Status: source ready for review, HOLD for publication. No full Remotion render or typecheck in this revision. 1080×1920, 30fps, 2598 frames, 86.60 s. Original Adam head assets, audio master and original VO, caption/HUD and timeline are unchanged.

## Implementation
- `src/characters/hands.mjs`: shorter grouped rounded fingers, less finger spread, tapered palm, thumb opposition, no hard cuff seam, dorsal/profile detail; compact four-finger grip over prop face; continuous wrist flex without angular wrap.
- `src/characters/rig.mjs`: tapered forearm under sleeve, one owner per hand, pose-dependent side/three-quarter mouth expression using original pivots, revised profile/back torso contour and collar, baby swaddle behind both arm layers, visible fabric waistband. Original head art remains byte-identical. No mesh deformation or actual 3D fingers.
- `src/animation/choreography.mjs`: side-on wake/restless with consistent head/torso/feet and controlled head roll, two hands with restrained gestures. Wife turns toward Adam in dialogue; supporting workshop listener turns toward speaker; eyes and expressions adapted. No requirement to always face camera.
- `src/animation/world.mjs`, `src/spatial/world.mjs`: one metric bed with headboard and two pillows on same end, parallel sleepers at different depths, stable mattress anchors, contact shadows; camera raised for bedroom. Stylized dimensions, not real furniture spec.
- `src/cinematic/direction.mjs`: bedroom framing and cradle two-shot; other existing locations and court dimensions maintained.

## Reproduction / review
Run `npm ci --no-audit --no-fund`, `npm test`, `npm run typecheck`, `npm run render:review`, inspect all shots in motion before `npm run render:final`, then `npm run qc:final`. Composition `AEY-WI-EP05-FINAL`. Do not mix with legacy rig or add duplicate hand overlays. `test-log-natural-v2.txt` and `test-results-natural-v2.json` record actual local test results. Preview images and 15fps bedroom clip in `previews/natural-v2/` use shared SVG renderer (CairoSVG + ffmpeg), not Remotion. Earlier preview artifacts and prior test logs are historical.

## Limits
Stylized 2D SVG rig projected into semi-3D sets: no articulated 3D finger joints, full skeletal mesh, physical collisions, pixel depth buffer or certified natural movement. The tests verify ownership, target reach, original asset hashes, view/rotation invariants, mattress anchors and cradle layer order, not all-frame visual correctness. Some props remain stylized; occlusion at sink and pose continuity still merit manual review. Voice-over/music/SFX are unchanged from previous source; revised pose timings not re-aligned by listening. Review the 15fps excerpt, not a full production render. No creative QC score or approval claimed. Previous local install failed at uncached zod; not retried in this revision.
