# Local co-op partner signals

Four fixed short messages (Ready, Wait, Need help, Here) can be sent with touch or L then 1–4. Host owns actor identity, validates exact enum and intent, rejects replay/flood, and limits each player's signal cadence to 1.8 s. The notice expires after 4.5 s, and disconnection clears it. Help remains available when downed. No free-text chat, saved records, progression, transport version or pose changes. Old client parser ignores the new ephemeral event. Tested desktop independent sockets and actual native AAR transport; physical phone LAN not yet tested.
