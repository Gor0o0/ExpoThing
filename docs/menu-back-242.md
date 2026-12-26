# One layer per Escape gesture (0.0.242)

A held Escape previously cancelled a nested deletion confirmation and could
also back out of the save slot list. Ignore auto-repeat when a nested menu
can go back; a new press still returns one layer. Native/visible Back
controls, confirmation and save records are unchanged.
Actual baseline 241 reproduction and final 242 integrated UI confirmed:
844×390 touch Back and 640×320 held/released/fresh Escape dismiss exactly
one layer per gesture. The two save banks are byte-for-byte unchanged and
the original slot remains playable.
