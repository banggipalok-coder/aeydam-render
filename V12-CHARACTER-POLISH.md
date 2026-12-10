# EP05 V12 — Character & Contact Polish

Source: V11; 1080x1920, 30fps, 2598 frames. Original VO, master audio, HUD and timeline retained.

- Rounded wife profile and three-quarter skull/cheek silhouettes, compact nose and jaw, eye proportions and facial expressions. Same identity/palette.
- Shared hand contour: digit webs, thumb connection, wrist outline; revised frontal grips and shorter curled cradle fingers.
- Couple clasp: separate wrists by 34 stage units with palms directed toward shared contact. Existing analytic tests now compare individual wrist targets, not coincident wrists.
- S24–S26 wife approaches the carrier and aims wrist outside blanket edge with palm directed toward blanket.
- `npm test` passed, including V12 checks. 114 clasp frames, 131 completed wife-touch frames, 576 frontal grip samples, 48 wife view/expression/mirror/blink samples. Existing V5 baby tests retain 590 carrying frames.
- Actual SVG samples rendered through CairoSVG: 37 episode frames (includes all 28 midpoint shots), two rig sheets. Not a full Remotion render. Contact/collision and motion naturalness remain subject to visual review. Source still uses layered SVG and analytic semi-3D, not skeletal mesh.

Review `previews/v12` first. To regenerate: `node tools/review-v12.mjs /tmp/ep05-v12-frames` then `python tools/raster-v12.py /tmp/ep05-v12-frames previews/v12` (Python CairoSVG, Pillow required). Run npm test, npm run typecheck, npm run render:review, npm run render:final after installing Remotion dependencies. Do not publish before visual review.
