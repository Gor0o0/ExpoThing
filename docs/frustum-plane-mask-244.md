# Hierarchical frustum visibility (0.0.244)

Reuses expanded box coordinates and passes only intersecting parent
clip planes into child tests. The original ordered padded support
arithmetic, conservative wind/rift expansion, invalid-camera fallback,
coarse and fine range ordering, draw budget and visible geometry are
preserved. Tests compare against the original classifier in 192
camera/layer scenes and 48,994 child decisions, exact old cull ranges.
Total plane support evaluations −31.50%; child evaluations −58.90%.
Alternating warmed Node sweep median 11.16→4.05 ms in isolated test,
not device FPS or frame timing.
Final extended projection benchmark: 248 real/camera layer scenarios,
64,983 child comparisons, support evaluations 452,235→312,620 (−30.87%),
child −57.95%; median isolated warmed CPU sweep 11.163→4.278ms (−61.68%).
All 28 actual paired WebGL frames pixel-exact, metrics equal including
dense scenery, Seal, charged, rift/world return and Yuki domain.
Integrated earlier export before unrelated cold-particle correction:
actual fresh slots, touch844 High Lissa/keyboard640 Balanced Yuki,
dense forest camera views, Seal/charged or Yuki skill/domain real controls,
map and full return; HP5, main/collected2 exact, GL/recovery/travel0.
World visibility source unchanged in the corrected export.
