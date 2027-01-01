# Shared public lobby integration (phase 1)

The original source now has an optional online panel (O or the online button), a compatible room transport, locally saved nickname, public lobby, peer markers and chat. The original game logic is not replaced. It requires rebuilding/publishing the original Vite site; the previous bundled docs page is unchanged. This is not a full port of the microphone, private rooms or smart screens.

The client uses the existing Rody service in the public lobby. Before using the live site, the service administrator must explicitly allow the original site's HTTPS origin alongside Rody's origin, then deploy that change. Do not use wildcard origins. Test first with two consenting users, one on each site, checking join, movement, chat, leave and that local names persist. Virtual scene coordinates must be compatible; if they are not, keep the scenes separate until a compatible version is agreed. No private data or audio is included.

Run the isolated transport test with node tests/shared-lobby.mjs. No real server session was tested yet.
