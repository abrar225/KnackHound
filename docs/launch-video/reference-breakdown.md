# Reference breakdown (Phase A)

Reference: the reel attached to the brief (a Pinterest rip). It was used **for pacing and proportions only**. No frame, sample, copy or beat-for-beat structure was copied into the film. The together.ai title card was used only for its lockup structure (kicker, then wordmark, then accent detail, then speech-bubble tag).

Commands run (from brief §2.5): `ffprobe -show_streams -show_format`, a contact sheet (`fps=1/0.5, scale=368:-1, tile=6x12`), `ebur128=peak=true`, `silencedetect=noise=-45dB:d=0.3`, `select='gt(scene,0.25)',showinfo`, and per-0.5 s RMS with `astats`.

## Specs (measured)

| Property | Brief §2.1 | Measured here | Note |
|---|---|---|---|
| Video | H.264 736×414, 60 fps | H.264 736×414, 60 fps | matches |
| Duration | 27.60 s, 1,656 frames | 27.60 s, 1,656 frames | matches |
| Audio | AAC HE-AACv2 44.1 kHz stereo | AAC HE-AACv2 44.1 kHz stereo | matches |
| Integrated loudness | −19.9 LUFS | −19.9 LUFS | matches |
| Loudness range | 4.7 LU | 4.7 LU | matches |
| True peak | −1.0 dBFS | −1.0 dBFS | matches |
| Final silence | from ≈26.2 s, ≈1.4 s | from 26.197 s, 1.413 s long | matches |

## Hard cuts (scene score > 0.25)

1.35 · 10.75 · 11.85 · 14.28 · 15.13 · 18.32 · 18.82 · 19.30 · 19.80 · 20.23 · 20.57 s. This is the same list as the brief. Everything else is a continuous animated transition. Only the kinetic-type flood (18.3–20.6) cuts on a fixed grid, about 0.48 s apart.

## Loudness shape (per-0.5 s RMS, approximate)

| Window | RMS (dB) | Reading |
|---|---|---|
| Bed, most of the reel | −19 to −21 | steady groove |
| 24.0–24.5 | −13.5 | climax wall, about +6 dB over the bed |
| 25.0 | −32.5 | fast decay starts |
| 25.5 | −40.9 | about −8 dB per half-second |
| 26.0 | −53 | effectively silent |
| 26.2 to end | below −45 (silencedetect) | silent tail under the end card |

Correction to brief §2.3: the bed reads about 2–3 dB hotter here (−19 to −21 rather than ≈ −22), and the wall reads −13.5 rather than −16.5. Both differences come from window alignment and the rip's codec. **Proportions are unchanged:** wall +5 to +7 dB over the bed, a very fast decay, and silence over the last ≈5 %.

## Scene grammar (from the contact sheet)

The contact sheet confirms the grammar table in brief §2.2: quiet cold open; hero object with a split tagline and an orbit ring; a wall of strips breaking into a 3D card cloud; a rack-focus line; a palette flip to light; a dark "breath"; a pointer-led UI demo; the kinetic-type flood; an orbit scene; a glowing URL pill on black.

## What the film takes (as proportions, not content)

| Reference trait | Film equivalent | Where |
|---|---|---|
| Restrained cold open | real boot overlay of the site, blurred in | S1 |
| Strips becoming a card cloud | 14 domain strips (heights ∝ real counts), then real skill cards | S2 |
| Lockup with bubble tag | "Introducing" / KnackHound / MCP tag | S3 |
| Pointer-led UI demo | the four hunt stages on a recreated console, real router output | S4 |
| Dark breath before the climax | iris to a ring: "Nothing fits? It says so." | S5 |
| Kinetic flood on a 0.5 s grid | eight domain-colour cuts on every 0.5 s | S6 |
| Orbit of avatars | 12 agent names as text chips on three rings | S8 |
| Palette flip to light | daylight Motion Playbook | S9 (30.00–34.00) |
| Wall, fast decay, silent tail | wall at 36.00, decay from 37.00, silent from 38.2 | S11 |

Differences on purpose: 120 BPM instead of ≈140 (as the brief asks); 40 s instead of 27.6 s; brand blaze #FF5B1F in place of the reel's teal glow; integrated loudness −14 LUFS instead of −19.9 (web delivery target from brief §6.3).
