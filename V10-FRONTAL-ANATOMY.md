# EP05 V10 — Frontal anatomy and visual audit

Source baseline: V9. The frontal grip renderer now uses a mirrored, wrist-connected palm and prop-specific finger contours. A front-facing actor holding a prop uses a foreshortened projected elbow, with the same IK wrist as before. The coffee action raises the cup toward the face; steam follows the revised cup placement. The phone back faces the viewer in frontal reading shots. Existing side/three-quarter actions and baby support targets are preserved. This is a 2D projected rig, not a skeletal mesh or physical grip simulation.

Visual review: previews/v10 contains actual SVG raster renders of the 28 shot midpoints and first three shots. Earlier preview directories are archival and not current.

Validation: npm test completed successfully (test-log-v10.txt). All 2,598 source frames checked by existing rig tests, including 590 baby-carrying frames; original audio SHA-256 unchanged. No full Remotion render, typecheck, or frame-by-frame visual collision audit performed. Midpoint contact sheet does not prove motion quality.
