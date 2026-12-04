# KnackHound launch film (HyperFrames)

A 40.000 s, 1920×1080, 60 fps motion-graphic launch film on a 120 BPM grid (20 bars of 2 s). The docs are in `docs/launch-video/`: storyboard, claims register, assumptions, QA report, audio cue sheet and licences.

## Rebuild

```bash
# 1. audio (deterministic, seed 20261204): writes audio/mix.wav, audio/stems/*.wav,
#    assets/audio/{music,sfx}.wav and docs/launch-video/audio-cue-sheet.csv
pip install numpy scipy pyloudnorm
python3 audio/synth.py

# 2. check and render (CLI pinned to hyperframes@0.10.15)
npx --yes hyperframes@0.10.15 check
npx --yes hyperframes@0.10.15 render -f 60 -q delivery -o out/render.mp4

# 3. delivery audio: the renderer's AAC is about 200 kb/s and 0.7 dB under the master,
#    so the final file carries the mastered mix at 320 kb/s (the video stream is copied)
ffmpeg -i out/render.mp4 -i audio/mix.wav -map 0:v -map 1:a -c:v copy \
  -c:a aac -b:a 320k -ar 48000 -movflags +faststart -shortest \
  out/knackhound-launch-1920x1080.mp4
```

The WAV files are not in git. The proxy for this session refused Git LFS uploads, and `audio/synth.py` rebuilds them byte for byte. Renders go to `out/`, which is ignored.

## Layout

- `index.html` is the root timeline. It mounts `compositions/s01-boot.html` … `s11-cta.html` back to back, plus `fx-overlay.html` (glow, vignette, grain) and two `<audio>` stems.
- `assets/data/` holds the raw live router responses (`router-results.json`) and the Motion Playbook prompts (`motion-examples.json`), fetched 2026-12-04.
- `assets/clips/` holds the four Motion Playbook recordings (see `docs/launch-video/playbook-attribution.md`).
- `tools/` contains `qa.py` (specs, cut timing, audio/visual hit alignment, loudness, silences), `audio_report.py`, `orbit-clearance.py` (S8 chip layout search), `make_storyboard.py` and `make_grain.py`.
