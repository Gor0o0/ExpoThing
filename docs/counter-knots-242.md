# Counterstrike ribbon sampling (0.0.242)

The two crescents share the exact active endpoint profiles between successive
segments. The trajectory, profile widths, opacity, terrain-following heights,
winding and order of all triangles remain unchanged. Calculate each
cross-section's sine/cosine and common elevation once rather than five times.
Skip inactive mask intervals without carrying a stale profile over a gap.

Direct A/B: 1,120 frames per quality, four bearings and four terrain/elevation
anchors; alpha and solid byte hashes identical, 3,707,136 alpha references per
quality; trigonometry calls 2,364,502 → 1,144,551 (−51.59%). Heavystrike,
Seal impact, and counter preparation control meshes and calls stayed identical.
This is isolated effect-building work, not an FPS claim.

Real WebGL rendered 14 matched frames per quality (56 images total) from
an actual telegraphed perfect dodge and two-HP counter; exact pixel equality,
draw calls, submitted references, player/enemy positions, one counterstrike
and charge. GL error 0. No physical GPU benchmark.
Final integrated UI: an actual touch dash/attack and keyboard Q/F
trigger the genuine telegraph counter once each, enemy 3→1 HP,
hero HP5 and charge1; no WebGL/page errors.
