# Audio licences

| Asset | Source | Licence |
|---|---|---|
| `audio/stems/music.wav` (also `assets/audio/music.wav`) | Synthesized by `audio/synth.py` (numpy/scipy, seed 20261204): drums, bass, pads, plucks, arps, risers, reverse cymbal | Original work made for this film. No samples, loops or third-party recordings |
| `audio/stems/sfx.wav` (also `assets/audio/sfx.wav`) | Synthesized by `audio/synth.py`: boot ticks, impacts, thocks, whooshes, clicks, pops, dings, marimba, glass ticks, heartbeat, stamp thud | Original work made for this film |
| `audio/mix.wav` | Sum of the two mastered stems | Original work made for this film |

- No audio comes from the reference reel; it was only measured (`reference-breakdown.md`).
- No stock library, account-based provider (HeyGen, ElevenLabs, etc.), TTS or voice-over was used.
- Every cue is listed in `audio-cue-sheet.csv`; its `source_file` and `license` columns name the stem and "Original, synthesised by audio/synth.py (seed 20261204)".
- Rebuild: `python3 video/knackhound-launch/audio/synth.py` (deterministic: same seed, same bytes). It needs numpy, scipy and pyloudnorm.
- Fonts are not audio, but for completeness: Bricolage Grotesque, Geist and Geist Mono are bundled under the SIL Open Font License 1.1 (licence texts in `assets/fonts/`).
