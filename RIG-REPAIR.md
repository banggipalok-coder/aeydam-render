# EP05 — Shared rig and renderer repair
Base: exact Muse upload `ZIP source EP05 untuk GPT.zip`, not a rollback to P08. This revision keeps the 28 shots, composition AEY-WI-EP05-FINAL, 1080x1920, 30 fps, 2598 frames, editorial subtitles, original Adam head assets, environment geometry, and existing mastered sound. The uploaded ZIP lacked audio. The original voice, master-P07.wav and four FLAC stems were restored from the prior P08 archive. VO hash matches timeline; existing audio cue and stem tests passed.

## Shared changes
- `src/characters/hands.mjs`: common wrist-origin hand silhouette with four digits and opposing thumb; frame-pure gesture blend. A grip is one palm/object/fingers/thumb composition, anchored directly to the solved wrist. Cup, test pack, phone, mango supported; cup pitch limited to keep it near upright.
- `src/characters/rig.mjs`: one hand owner per arm; grip/hand and forearm use the same solved wrist. Fabric and infant are composed inside the same actor renderer. Rounded elbow path, distinct front/three-quarter/profile/back costume silhouettes and collar, orientation-specific shoes, logo strictly front only. Original face/hair vectors untouched. Non-Adam supporting heads get actual side silhouettes.
- `src/animation/world.mjs`, `src/characters/choreography.mjs`, `src/environment/world.mjs`, `src/spatial/world.mjs`: removed separate held-object/hand overlays, including infant support. The old engine/rig archive remains for historical assets but final composition uses characters/rig.mjs.
- `src/animation/choreography.mjs`: short smooth transitions between discrete gesture states; authored motion, root offsets, target wrists, sound cues and timing otherwise unchanged.
- `src/graphics/render.mjs`: first-person wrists and hands share the same hand renderer. Full-screen POV no longer renders a hidden second actor. HUD unchanged.
- `src/cinematic/direction.mjs`: no more shrinking protective head envelope to force tighter framing; pair/action spread cap restored. This may result in slightly wider shots.
- `tools/test-rig-repair.mjs`: all-frame state checks, hand owners and exact wrist coordinates, prop association, view/logo rule, mirrored turnarounds, and representative full SVG determinism. This is structural/geometric QC, not a certification of anatomical realism or all-pixel occlusion.

## Muse workflow
1. Extract entire ZIP into one project folder. Do not combine files with older rigs; use this exact source.
2. `npm ci --no-audit --no-fund`; install audio testing dependencies using `pip install -r requirements-audio.txt` and ffmpeg; `npx remotion browser ensure`.
3. `npm test` (includes `npm run test:rig`), `npm run typecheck`.
4. `npm run render:review`; check actual playback, hand contact, knees, body direction, side motion, bedside interactions, infant handover, crop and sound.
5. `npm run render:final`; `npm run qc:final`. Return rendered video + test logs. Do not replace the rig with another overlay and do not claim a creative QC score without playback review.

## Limitations
The character is still a stylized 2D SVG articulated billboard within projected 3D scenery, not a skeletal mesh with finger bones, skin weights, depth-buffer occlusion, or collision physics. Grips use layered 2D shapes; contact realism still needs review. Adam side and three-quarter use the original static head view (no full expressive turn interpolation); continuous rotation/foot plant/pair contact are not fully physically simulated. The original source contains 22 conservative face envelopes outside the source viewport; the final crop no longer adds risk under that geometry check. Remotion install is blocked here by uncached zod 4.6.7, so full dependency typecheck and full Remotion render were not executed. Sampled SVG previews are actual source renders, not generated art. Publication HOLD.
