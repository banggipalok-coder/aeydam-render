# AEYDAM WHAT IF EP05 — Muse handoff
**Bagaimana Jika Suami yang Harus Hamil?**
Use this cumulative P08 source. Do not start from an old preview. All original Adam artwork and original VO are bundled. Source is frame-pure; no external media APIs or font installation required. 1080x1920, 30 fps, 2598 frames, 86.60s. Render composition AEY-WI-EP05-FINAL. Master audio already contains voice, music, effects, ambience. Do not add original VO again.

## Commands
Node 22+, Python 3, FFmpeg and ffprobe. In root:
```sh
npm ci --no-audit --no-fund
python -m pip install -r requirements-audio.txt
npx remotion browser ensure
npm test
npm run typecheck
npm run render:review
npm run render:final
npm run qc:final
```
If a dependency installation fails, report the exact error; do not silently change versions. Browser system dependencies may need installation. No need to rebuild audio unless editing cues. For cue changes run `node tools/build-action-cues.mjs` and `npm run build:audio`, then `npm test`. Regenerate CSV from data/audio-cues-P07.json if changing the master. Editing timeline requires synchronizing data/timeline.json and src/timeline.ts. Subtitle module, JSON and SRT must remain in sync if timing is changed. `render:review` is a real Remotion render at half resolution, unlike the supplied 5 fps SVG review. The older composition IDs are retained for development, but share current timeline/modules; they are not immutable old versions.

## Human QC before approval
Play full review at normal speed, then final render on a mobile screen. Validate transcript and cue timing against actual VO; existing editorial timestamps are not ASR/forced alignment. Inspect both characters in S07 and birth reveal S22/S23. Check all 28 shots, especially running foot slip, sleeping anatomy, sink contact, pants fabric, shoe POV, actor occlusion, arena scale and diverse audience, baby support, safe-area text. Improve visual storytelling where current staging remains frontal or sparse; preserve Adam identity and environment continuity. Keep 40 x 20 m court. Music and SFX are synthesized; listen for clarity, unpleasant timbre, excessive notification effects and a believable baby cry; use approved original/licensed replacement assets if necessary. No new dialogue or VO stretching. Keep the scenario hypothetical, respectful, non-graphic. Correct issues in source, not by freezing frames or using preview MP4 as production input. Deliver MP4, updated source, contact sheet, technical JSON and honest manual QC report. Do not claim a score >=90 without real review. Publication HOLD until CEO approval.
