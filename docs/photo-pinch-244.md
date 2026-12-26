# Photo mode pinch zoom (0.0.244)

Two-finger pinch changes the existing optical zoom within 0.75–2×.
The second contact takes ownership of zoom, not orbit; lifting a finger
reanchors the survivor to avoid a view jump or unintended tap. Existing
zoom controls and normal gameplay camera input remain unchanged.
Actual integrated tablet-sized 844×390 physical multitouch, with true
2→1 partial release: no re-anchor jump, subsequent +20px produces
exact +.12rad, chrome stays visible. Zoom reaches .75–2×, pair translation
leaves optics and camera unchanged, one-finger orbit/tap and +/- preserved.
640×320 keyboard/wheel/buttons likewise pass. Exact frozen world and A/B
storage, photo exit restores original camera, reopen begins 1×.
