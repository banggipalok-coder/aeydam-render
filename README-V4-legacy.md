# AEYDAM WHAT IF EP05 — Natural Rig V2

Read NATURAL-RIG-V2.md first. This revision supersedes RIG-REPAIR.md and its preview. Use the same FINAL composition and only the current source. HOLD pending actual render and review.

# AEYDAM WHAT IF EP05 — P08 final source handoff
Status: SOURCE READY FOR MUSE REVIEW / HOLD FOR PUBLICATION. Not an approved final video. Cumulative packages 01–07 and P08. Target 1080x1920, 30 fps, 2598 frames, 86.60 sec. See MUSE-HANDOFF.md for commands and QC.

## P08 changes
- S23 baby reveal moved from frame 1846 (61.533s) to 1794 (59.8s) against the existing editorial caption about the baby's cry (59.5s). Synthetic cry now frame 1812 (60.4s); heartbeat moved to frame 1770; rebuilt score transition, audio master, stems and cue manifest. No change to original voice bytes. This is editorial refinement, not verified speech alignment.
- S07 night dialogue uses pair framing rather than lead-only close-up, preserving both characters more clearly.
- New `AEY-WI-EP05-FINAL` composition and `render:final`, `render:review`, `qc:final` commands. QC checks encoded video and audio dimensions, codecs, frame count, fps, duration, decoder and loudness. Do not interpret technical QC as manual artistic approval.
- Re-ran entire `npm test` chain successfully. Reports P01–P07 now reflect current state. Dependency installation attempted offline and failed on uncached zod 4.6.7; actual Remotion render, full TS typecheck and encoded production QC not run here. See test-log-P08-install.txt.
- 28 mid-shot stills via shared SVG renderer with librsvg/sharp, 433 actual rendered frames at 270x480/5 FPS covering all 86.60s with updated stereo master, plus 70 actual animated birth frames at 270x480/15 FPS. Both MP4s decoded successfully. They are editorial previews, NOT Remotion production renders or proof of all-frame visual audit. Optional local preview script `tools/review-p08.mjs` requires sharp separately installed. P08 preview artifacts are included; historic previews from P01–P07 excluded from final ZIP to reduce size. Historical README files retained; old preview paths may not exist.

## Remaining review
Character rig is 2D projected into stylized low-poly 3D geometry rendered through SVG (approximate depth ordering, not physically based rendering). Framing tests are geometric bounds, not pixel segmentation. Some locations still sparse, and pose variation, walking, cloth and object contact need full-speed visual assessment. 34 subtitle cues are editorial, not word aligned. Seven music sections and 95 event cues are procedural/synthetic, including baby cry; listening approval pending. Full Remotion 1080x1920/30fps render and manual audiovisual review required before publish. No fabricated creative QC score.

## Latest revision
Read [RIG-REPAIR.md](RIG-REPAIR.md) before rendering; this supersedes the old rig/preview claims.

## Latest revision
See `CINEMATIC-V3.md` for the V3 grip, camera, material, effects, bedroom and sound improvements, actual tests, and remaining limitations. Earlier reports are historical.
