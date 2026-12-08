# AEYDAM WHAT IF EP05 — Paket 03: Immersive Environment & Props
Cumulative P01 + P02 + P03. HOLD / environment rehearsal, not release-ready. Original VO 86.60 s, 2598 frames, 1080×1920 at 30 FPS. Previous compositions, original WAV and 16 original Adam SVG assets preserved.

## Implemented
- `src/environment/props.mjs`: reusable editable vector props (perspective boxes, windows, doors, cabinet, table, plants, lamps, couch, bed, motorbike, fruit crates, mango, clock, cups and wall art).
- `src/environment/sets.mjs`: 15 location/time variants across 28 shots. Home morning, terrace morning, tiled bathroom, bedroom at night, market, dressing room, living room, neighborhood road, workshop, coffee stall, futsal court, home afternoon, maternity corridor, delivery room, sunset terrace. Family room and terrace share continuity across time of day; this is not 15 unrelated physical sets. Newly authored for EP05. Props and perspective surfaces are vector SVG, not actual 3D meshes, textures or a depth buffer.
- `src/environment/world.mjs`: frame-pure environment composition, layered foreground sink on S05, seat furniture positioned from rig hips, actor ordering and shadows, original hand-held props, baby, subtle vignette and rehearsal framing. Month calendar changes during S09; futsal ball translates during S18. No final camera, reflections, room lighting simulation, walking root translation, full collision/contact solver or crowd animation. Furniture layering and shadows are authored approximations.
- `src/EnvironmentLab.tsx`: live SVG renderer in Remotion composition AEY-WI-EP05-P03; original VO only. P01/P02 are retained for debugging.

## Tests & preview
`npm test` passed all 2598 timeline frames, 4894 actor frames, original audio/artwork hashes, P02 IK tests, 15 distinct set variants and 137 deterministic P03 samples. All 28 midpoint SVG files parsed, unique IDs checked, and rasterized with CairoSVG. Three 1080×1920 stills; location/shot contact sheets. This verifies structure and sampled visual appearance, not zero clipping, verified audio alignment or an all-frame artistic review. Still images are from the same SVG renderer used by the composition, not Remotion-rendered screenshots.

## Muse commands
Node 22; `npm ci --no-audit --no-fund`; `npm test`; `npm run typecheck`; `npm run studio`; `npm run render:environment`. Dependency install, TypeScript and Remotion render not run locally. Preview regeneration: `npm run preview:environment`; `python tools/preview-environment.py` (CairoSVG/Pillow).

## P04 handoff
Prioritize shot-specific physical blocking: actual bed wake/sleep poses, hand contact at sink, trousers, shoes, real foot-travel across floor, workshop/coffee furniture contacts, exercise variation, assistance and baby handling. Full-body identity must stay consistent. Add mirror reflection only when correct, richer props and background activity, and perspective-aware locomotion. Room perspectives are deliberately illustrated, and some silhouettes still overlap furniture. Camera scale and shot diversity, material refinement, lighting and depth effects are P05; captions P06; synchronized actual SFX/music P07. Do not claim photorealism or physics features that do not exist. No release until CEO approval.
