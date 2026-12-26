# Deterministic effect particle sampling (0.0.244)

Event particles previously recalculated deterministic seed, delay, lifetime,
heading, velocity, curl phase, lift, opacity, size and color every live frame.
A renderer-local WeakMap now caches immutable parameters per live event object
and validates the event ID, type, combo, bearing, duration. Delay is sampled
once and full parameters are computed after emission begins. Weak keys cannot
retain expired events; reset replaces the cache. Continuous paths, opacity,
vertex order/count, color, and current world position still evaluate per frame.
No state or audio changes.

Direct 60 Hz whole-effect sine/cosine calls in high quality:
dash −83.86%, Seal impact −22.93%, charged impact −30.98%, counterstrike −46.97%.
All corresponding meshes and control effects byte-identical.
This is isolated mathematical work, not physical-device FPS.
56,448 matched direct mesh samples across both quality modes, multiple
angles/elevations, 30/60/120Hz, mutated event keys and reset/seek scenarios.
60Hz Balanced: Seal impact −25.72%, charged impact −36.17%, dash −83.86%,
counterstrike −46.97% whole-effect trigonometry.
The first full regression run caught unnecessary cold/seek-frame calculations
for particles whose individual lives had already ended. The final implementation
caches lifetime separately and checks expiry before sampling the remaining
parameters; the earlier counter knot reuse regression now passes unchanged.
Final alternating warmed process.cpuUsage median (11 samples/4 independent
90-frame builds per sample), isolated CPU mesh construction:
High dash 2.153→1.150ms, Seal 56.240→51.493ms, charged 25.769→24.936ms,
counter 13.551→8.026ms. Balanced dash 1.545→.632ms, Seal 31.690→32.429ms,
charged 20.427→18.040ms, counter 12.977→10.566ms. Balanced Seal CPU
measurement varied slightly unfavorably despite fewer operations, so no
general frame-time claim is made.
Actual high and balanced WebGL counter (including real dodge), heavy
and Seal matched across 68 frame pairs: all pixels, state, draw calls,
vertex references and dynamic buffer upload metrics exact. Software GL
timings varied, and are not represented as a performance gain.
After cold/seek guard correction, repeated all 56,448 matched direct mesh
samples and 24 further actual WebGL frame pairs (both qualities,
three real attack sequences), all byte/pixel and render metrics exact.
Actual corrected final game export: touch held attack and Seal, keyboard V
and C, one charged impact and one Seal impact each; touch charged foe39→37
(after the actual preceding M1), keyboard40→38, Seal40→38 both. HP5 GL0.
