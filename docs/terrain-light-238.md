# Terrain-facing daylight

The main island was shaded from an X-only slope difference. Terrain now derives its baked normal from the actual .625m lattice and the existing approximate sun direction, plus hue-preserving inland ambient bounce in existing cast shade. The main island's steep grass/earth patches read more naturally in both facing directions, without changing GPU shaders, draw count, terrain positions, collision or geometry. All shore/outside colors and other world meshes remain byte-exact. Actual high/balanced WebGL comparison; no physical FPS claim.
