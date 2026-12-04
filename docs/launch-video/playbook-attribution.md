# Motion Playbook footage attribution (S9, 30.00–34.00)

Four short clips were screen-recorded on 2026-12-04 from the **live** KnackHound Motion Playbook (`https://knackhound.vercel.app/motion-playbook/index.html#/c/<id>`) with Playwright Chromium's `recordVideo` (25 fps). Each clip was cropped to the preview area (772×428), converted to 60 fps H.264 by frame repetition, and trimmed to 3.4 s. No filters, grading, interpolation or overlays were added. Each card plays one continuous take inside a white UI card (the film's own chrome).

Licence and attribution text below is copied from the live router's `get_motion` output (`/api/kit?motion=<id>&format=markdown`). The raw responses are stored in `video/knackhound-launch/assets/data/motion-examples.json`.

| Card | Example id | File | On screen | Licence | Attribution (verbatim from the router) |
|---|---|---|---|---|---|
| Aurora | `dc-aurora` | `assets/clips/dc-aurora.mp4` | 31.00–34.00 | MIT | "dithercn by Leo / OpenCore, MIT licensed. https://dithercn.dev and https://github.com/opencoredev/dithercn. Installed unchanged through the official shadcn registry." |
| Dither globe | `dc-dither-globe` | `assets/clips/dc-dither-globe.mp4` | 31.50–34.00 | MIT | same as above (dithercn by Leo / OpenCore, MIT) |
| Character sphere | `character-sphere` | `assets/clips/character-sphere.mp4` | 32.00–34.00 | MIT | "MIT. Original implementation written for Motion Playbook; no third-party code or assets." Recreated from the visual behaviour of reference classifications #77, #75; the reference sites' code and assets were not inspected or used. |
| Kinetic type | `kinetic-type` | `assets/clips/kinetic-type.mp4` | 32.50–34.00 | MIT | "MIT. Original implementation written for Motion Playbook; no third-party code or assets." Recreated from the visual behaviour of reference classifications #30, #31, #35. |

**Licence check:** all four examples are MIT, and none of their notes forbids showing the example. The dithercn examples are third-party (Leo / OpenCore). Their clips are short (2.5–3 s on screen), and the "Recorded source attribution" pill stays on screen from 33.50.

The Dither globe recording includes the component's own on-canvas caption ("Dither globe / Adjust the controls to reshape it live."). That is part of the live example and was not removed.
