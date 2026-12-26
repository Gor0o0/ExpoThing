# Daylight shader branch (0.0.243)

The previous sky and ocean palettes were computed even when completely
overwritten by the full-daylight palette. Skip those prior calculations
only for the exact full daylight condition. Shared waves, shoreline and
cinematic/twilight branches are unchanged. Shader-source comparison
reconstructs the exact prior program except the guard and one independent
expression reordering. Numeric transition checks cover 9,196 samples.
This is algorithmic work removed, not a physical GPU performance claim.
26 paired real WebGL frames had exact pixels and draw/index/ref/buffer
counts, including broad sea/cove/islet/forest/spring, actual Lissa partial
day .033/.083, ink/return, Seal and Yuki domain. Final integrated fresh-slot
touch844 High and keyboard640 Balanced completed normal coast traversal,
actual ultimate activation, restored sky and safe return with state
preserved, HP5/GL0/recovery0/travel0.
