# Rody campus feature contribution (review bundle)

This is a **source-only review bundle**, not a replacement of the original game or a deployment. The original project's main branch, existing scene, build, and assets are unchanged. Files are staged under this directory so the maintainer can review/adapt integrations independently.

Source: Rody's existing campus project, revision e603e2bd5c5268cdab950f4ac7f8318df3171be0. Original project remains credited to its maintainer.

## Included code
- Virtual phone: simulated chat/social apps, camera UI, local storage, notes, calculator, personal files.
- Rody avatar/piano mechanics, live keyboard sound instrument and playlist UI. No recordings bundled.
- Social wave/clap gestures, multiplayer client and consent-based voice controls, keyboard shortcuts.
- Shared classroom presentation UI, PDF viewport/zoom/pan, projector geometry, stream client and screen rules.
- Day/night lighting and footstep audio, touch/look controls.
- Generic football match rules and sound effects.

## Before wiring into the original game
The modules were taken from a separate revision and rely on the original project's Three.js renderer, DOM/HUD, avatar factories, layout interfaces, and game-controller hooks. They require adaptation and compatibility testing with the upstream version; this contribution is not automatically enabled and has not been tested in upstream. Do not replace its built page or copy its old main.js. Review dependencies and bring over only needed hooks. 
The online client requires a separately configured backend owned by the operator; the original project's server configuration is not replaced here. Room and screen control should be verified with multiple participants. Microphone permission must remain an explicit opt-in.
Course materials, private uploads and recordings are intentionally not redistributed; the phone's course resource and presentation shortcut must be pointed at authorized course files or removed. A playlist can be supplied by the maintainer using authorized recordings.
The original venue and its routes remain untouched. Football rules are generic virtual-game logic, independent of venue placement. The original source and its credits are preserved.
