# AEYDAM WHAT IF EP05 — Paket 02: Advanced Character System
Cumulative P01 + P02. HOLD / character rehearsal, not publication-ready.
Original voice: 86.60 s / 2,598 frames at 30 FPS, 1080×1920. All 16 original Adam SVGs and original audio unchanged byte-for-byte. Original P01 composition and rig retained. P02 composition uses the new editable SVG body rig directly, not a pre-rendered video.

## What is implemented
- `src/characters/adam-heads.mjs`: original Adam heads/defs extracted from the original artwork, front expression variants and original oblique/profile artwork. The new body and domestic outfits are authored to preserve identity and accommodate pregnancy. Front uses original expression packs; oblique/profile Adam currently uses original neutral artwork, head rotation and eye motion, not new facial-expression packs.
- `rig.mjs`: two-bone IK with fixed limb lengths, articulated full body, torso-integrated belly parameter 0–9 months, neck connection, front/oblique/profile Adam, blinking, gaze, pose transforms, clothing palette, hands, foot targets and held props. New original wife, mechanic, father, clinician and wrapped baby assets; supporting cast uses front/oblique approximations (no full turnaround mesh). Wife's name not assigned; design pending CEO review.
- `choreography.mjs`: 28 shot-specific rehearsals; continuous 1–7 month morph in S09, sitting/standing, walk/run in place, group exercise, two-actor contact anchors, two-hand baby support. Contact anchors are simplified planar constraints, not realistic finger grasp or physics. S06/S11 sitting placeholders are not final bed/sleep staging. Shared stage coordinates and simple seats are temporary. No scene geometry, final camera, object collisions, full locomotion in world space or final lip-sync in this package. Side views and sitting pose still need artistic refinement in P03/P04.
- `CharacterLab.tsx`: Remotion rehearsal with original audio, not final production composition.

## Actual tests and previews
`npm test` passed: timeline 2598 frames, 4894 actor-frames, zero unreachable limb targets at .02 local-unit tolerance, 320 shared-hand frames and 384 baby-support frames (zero numerical anchor error), 153 deterministic SVG samples. Python XML parse and unique ID validation passed for every 2598 generated SVGs. These are numerical and syntax checks, not proof of natural human anatomy, visually convincing grip or zero clipping. All 28 shot midpoint images plus 2 progression stills generated via CairoSVG from the same frame-pure SVG renderer. `previews/S09_native.png` is actual 1080×1920 still. Two actual animated H.264/AAC clips (69 and 90 frames, 360×640) with original VO excerpts decoded successfully. Preview is not full Remotion render; editorial audio alignment still unverified. Original sound-effect intents in timeline are not sound assets; P07 implements and mixes actual event-driven effects.

## Run in Muse (Node 22)
```
npm ci --no-audit --no-fund
npm test
npm run typecheck
npm run studio
npm run render:characters
```
Composition AEY-WI-EP05-P02. Dependencies/lock unchanged from P01. Actual npm dependency installation, TS typecheck and full Remotion render not run in this environment. Optional preview regeneration: Python + cairosvg, pillow, ffmpeg; `node tools/preview-characters.mjs`, `python tools/preview-raster.py`, `python tools/validate-svg.py`, `python tools/render-motion-preview.py`.

## P03/P04 integration contract
Use `frameState(timeline, f)` for rehearsal state and `renderActor(actor, prefix)` for editable layered artwork; call `actorState` after changing hip, view, hand or foot targets. Replace stageSVG with environment renderer/camera projection; do not retain the character lab backdrop in final. Preserve original head artwork, validate contact with real props, design unique Indonesian family sets (not EP04 recolors), create bed and sink blocking, varied outfits, improve side expression and pose quality, build distance-driven gait and object occlusion. Maintain non-graphic childbirth, empathetic family comedy and no publication without approval. Verify actual VO and SFX alignment, integrate all remaining packages before final render.
