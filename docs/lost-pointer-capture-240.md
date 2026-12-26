# Web capture cancellation
A browser can revoke pointer capture while an input is still held without producing pointerup or pointercancel. The web game and photo-mode input surfaces now forward lostpointercapture to their existing owner-specific cancellation path. Independent inputs are unaffected; later up/cancel is idempotent. Native Android touch cancellation and gameplay logic are untouched.
