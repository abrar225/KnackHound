# QA report

Final file: `video/knackhound-launch/out/knackhound-launch-1920x1080.mp4` (159.9 MB, git-ignored). It is the delivery render `out/render-a.mp4` with its video stream copied and the mastered mix muxed at 320 kb/s (`ASSUMPTIONS.md` §27). Measured on 2026-12-04 with `tools/qa.py`, ffprobe, ffmpeg `ebur128`, and `hyperframes audio --json`. All results below were **measured, not heard or watched in real time**. Frames were reviewed as stills and contact sheets.

## Gate results

| Gate | Target | Result | Pass |
|---|---|---|---|
| Duration | 40.000 s ± 1 frame | 40.000 s, 2,400 frames | ✅ |
| Picture | 1920×1080, H.264 High, yuv420p | 1920×1080, H.264 High, yuv420p, 60/1 fps | ✅ |
| Audio stream | AAC 48 kHz stereo, 256–320 kb/s | AAC-LC 48 kHz stereo, encoded at 320 kb/s (ffprobe average 289 kb/s) | ✅ |
| `hyperframes lint` | clean | 0 errors, 5 warnings (S9 media-start notes, deliberate) | ✅ |
| `hyperframes check --json` | passes | `ok: true`, 0 errors. Warnings: 29 `line_unread`, 4 media-start, 1 track density, 1 type floor (`ASSUMPTIONS.md` §29–33) | ✅ |
| Scene boundaries ±1 frame | 2, 6, 8, 16, 18, 22, 26, 30, 34, 36 | All cut on their exact frame; the compositions are mounted on exact frames in `index.html`. The biggest pixel change lands on the exact frame everywhere except 18.00 and 30.00, where it comes 2 frames early: the S5 ring zoom-through and the S8 white-out finish just before the cut (continuous transitions by design) | ✅ |
| S6 cuts on every 0.5 s | 18.0–21.5 | 18.5, 19.0, 19.5, 20.0, 20.5, 21.0, 21.5 all at offset 0 frames | ✅ |
| Audio transients vs visual hits ±20 ms | 2, 6, 8, 18, 30, 34, 36 | +0.7, +0.7, +0.8, +0.9, +1.8, +1.6, +1.1 ms | ✅ |
| Palette flips | exactly 30.00 and 34.00 | Mean luma 185 → 237 across 30.00 (white flash, daylight from 30.00); 218 → 19 across 34.00 (hard cut to dark) | ✅ |
| Integrated loudness | ≈ −14 LUFS | −14.0 LUFS (ffmpeg and `hyperframes audio` agree) | ✅ |
| True peak | ≤ −1.0 dBTP | −1.4 dBTP, 0 clipped samples | ✅ |
| Loudness range | ≈ 4–6 LU | 4.4 LU | ✅ |
| Climax wall | +5 to +7 dB over the bed | 36.0–37.0 RMS −9.9 / −10.7 dB against −17.8 dB for the S9–S10 bed before it (+7.5 dB); about +4 dB against the louder S4/S6 grooves | ✅ / note |
| Decay | ≈ −19 dB in the first 0.5 s, then ≈ −10 dB per 0.5 s | 37.0 window −17.6 dB, 37.5 window −46.2 dB; 38.0 ding then silence | ✅ |
| Silent tails | S1 and S5 last 5 frames; final ≈1.8 s ≤ −60 dBFS | WAV master: digital silence in both 5-frame gaps. After AAC: peak −48.5 / −47.1 dBFS from codec pre-echo of the next downbeat. 38.2–40.0: −111.8 dBFS (`hyperframes audio` reports silence 38.16–40.00) | ✅ master / ⚠️ AAC |
| Music hard stop | 35.50 | Music stops at 35.50; only the reverse cymbal and word ticks remain (35.5 window −31.3 dB) | ✅ |
| **Determinism** | two renders frame-identical at 5, 18, 30, 36 s | **18, 30, 36 s identical; 5 s differs.** See below | ❌ partial |
| Content | claims register, live diff, no forbidden claims | `claims-register.md`: 55 rows. Live site re-fetched before the final render; only the hero's rotating demo line changed. Forbidden-word sweep clean | ✅ |
| Legibility | readable at 480p, inside safe margins | Dense frames (S4, S7, S8, S9, S10, S11) downscaled to 854×480 and read | ✅ |
| Strip heights | ∝ the 14 counts | height = count / 36 × 420 px | ✅ |

## Determinism

Two delivery renders were made from the same commit (`out/render-a.mp4`, `out/render-b.mp4`) and decoded frame by frame (`framemd5`).

- **First pair:** 668 of 2,400 frames differed. The cause: the grain overlay's per-frame `steps(2400)` edges, and the S4 caret blink edges, sat exactly on frame boundaries, so float rounding of the seek time could choose the neighbouring step. Both now start half a frame late (commit `f7f53b7`).
- **Second pair (final):** 1,831 frames are bit-identical, including 18.00, 30.00 and 36.00. 569 frames in four runs (frames 155–314, 435–488, 745–974, 1433–1557) differ. 5.00 s (frame 300) falls in the first run.
  - The first frame of each run differs by at most 8–36 code values on 0–152 pixels, all in the bottom band (y 730–1057) where the blended blaze glow sits.
  - Each difference then carries forward through P-frames until the next I-frame.
  - Across all differing frames the minimum PSNR is 45.0 dB (mean 47.7 dB) and the overall SSIM is 0.9971: visually identical.
  - The likely source is sub-LSB rasterisation differences in the screen-blended radial glow during capture. This was **not fixed**: the gate as written (bit-identical at 5.00 s) does not pass.

| t | render A (yuv420p MD5) | render B | equal |
|---|---|---|---|
| 5.00 | d4e37fe9aba8… | 3e816e3089f5… | ❌ (PSNR ≥ 45 dB) |
| 18.00 | 6071583cab69… | 6071583cab69… | ✅ |
| 30.00 | 7bdc20989c35… | 7bdc20989c35… | ✅ |
| 36.00 | 7a69d1beb442… | 7a69d1beb442… | ✅ |

## Per-0.5 s RMS of the delivered audio (dB)

```
 0-2  -32.0 -29.6 -29.5 -25.4   boot (drone, ticks, riser)
 2-6  -12.6 -20.3 -11.6 -21.4 -10.7 -21.1 -10.5 -20.3   hook slams
 6-8  -16.9 -26.0 -15.8 -21.3   reveal
 8-16 ≈ -13.4 … -15.3           groove B
16-18 -24.0 -23.8 -23.8 -23.0   breath (≈ -9 dB under the groove)
18-22 ≈ -12.6 … -14.1           flood
22-30 ≈ -14.1 … -16.3           briefs, orbit
30-34 ≈ -15.6 … -19.0           daylight
34-36 -17.4 -17.1 -19.3 -31.3   proof, hard stop at 35.5
36-38 -10.1 -10.9 -17.7 -46.1   wall and decay
38-40 -29.0 (ding)  then silence
```

## Snapshot review

All 48 snapshot times in brief §7 were extracted from the draft render and compared against §5. Fixes made after review:
- S3: MCP tag moved off the wordmark.
- S4: Track belt moved to one row clear of the counters; READY stamp no longer covers the licence; stage cards widened so the check text fits.
- S5: the iris now collapses the actual console (`ASSUMPTIONS.md` §13).
- S7: results kept inside the frame.
- S8: orbit re-laid out so no two chips touch.

Seams S3→S4, S4→S5, S5→S6 and S8→S9 were checked frame by frame.

## Not verified

- **Real-time playback by a person.** No one has watched or listened end to end at speed, so judgements of feel, pacing and mix balance are open.
- **Mono compatibility** was not measured. Everything below 120 Hz is summed to mono in `synth.py`, but no fold-down check was run.
- **`hyperframes preview`.** Studio runs on localhost inside this cloud container, which you cannot open, so the Studio hand-off was skipped.
