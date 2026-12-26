# Co-op teammate guide

The teammate card shows a camera-relative 8-direction arrow, rounded horizontal distance and an elevation cue when the vertical difference is at least 1.5 m. Within 0.5 m it indicates «Рядом». Tap «К напарнику» or press C (keyboard) to explicitly face the currently connected teammate with the camera. It preserves pitch, player position and direction, and never steers or teleports the avatar. Combat animation, airborne motion, menu, blocked movement and knockout prevent this camera turn. A downed connected teammate is still a valid guide destination for rescue. The guide disappears immediately when the host reports disconnect.

This is local UI only, derived from existing authoritative room snapshots. No new messages, host writes, save schema, mesh, network transport or solo changes. As before, ordinary movement uses a trusted LAN pose report, not a fully authoritative world simulation.
