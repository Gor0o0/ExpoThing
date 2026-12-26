# Perfect dodge ring — 0.0.245

The blue and pale-gold dodge rim reuses invariant angular coordinates and
each frame's neighboring animated endpoints. Segment order, ray widths,
alpha, ground/caster location, counter timing and all sound assets are
unchanged. No additional geometry or draw calls.

Direct paired comparison: 1,120 frames per quality for the perfect dodge
across four positions/elevations and four directions. Both produce the
same exact float buffer hash and 4,778,880 submitted effect vertices. 
Counted per-frame sine/cosine calls: 1,668,252 → 141,900 (−91.49%).
Counterstrike, charged strike and Seal burst exact control meshes.
Software timings vary, so this is not a measured physical GPU FPS gain.
Both-quality real WebGL A/B matched 66 frames across dodge, counter and
charged strike; all pixels, state, draw counts, submitted vertices, and uploads
identical. GL errors zero.
Integrated real touchscreen 844×390 and keyboard 640×320: nearby enemy
windup, one perfect dodge and counter; enemy HP3→1, player HP5, zero GL
errors. No new audio.
