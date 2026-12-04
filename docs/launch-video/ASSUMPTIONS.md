# Assumptions and deviations from the brief

Each entry gives what the brief asked for, what the film does instead, and why. Times are absolute seconds.

## Accounts, providers and privacy

1. **No account-based providers.** HeyGen's music and avatar tools and the media providers need a sign-in. Local MusicGen cannot lock to 120 BPM. So the brief's fallback (§6) is used: the whole score and every SFX are synthesized deterministically in `audio/synth.py` (numpy/scipy, seed 20261204). No samples, no reel audio, no TTS, no voice-over.
2. **Usage telemetry.** The HyperFrames CLI offers a usage/events beacon. It was not run, to keep project details private. `hyperframes usage --json` reported "unknown"; `doctor` passed.
3. **Credits.** No personal credit line (the brief's default). The site's footer reads "Maintained by Abrar Akhunji". It is not in the film.

## Branch

4. The brief asks for branch `launch-video`. The work is committed on a local branch `launch-video`. It is pushed to `claude/relaxed-wright-7yjdjr`, the only branch this session is allowed to push. Nothing was merged or pushed to `main`, and no PR was opened.

## Timeline and copy changes (all scene boundaries are unchanged)

5. **S1 frame 0.** The brief has the text blur in at 0.25. The film starts the boot card at 60 % opacity, heavily blurred, at 0.00, so frame 0 is not empty (a HyperFrames check gate). It still racks to sharp at 0.25 + 8 frames.
6. **S1 status words.** The site's labels (Thinking.., Indexing.., Warming.., Locking.., Ready.) follow its real thresholds while the counter steps every 0.25 s. Each word therefore holds only 0.25–0.5 s. They are texture under the counter; the counter and "Warming router & skill registry" carry the meaning. The boot "FIELD TIP 01/05" card is left out because its text cites 1,702 (a summed count the brief forbids).
7. **S3 MCP tag.** The together.ai structure is kept: kicker, wordmark, accent, bubble tag. The tag sits above the end of "Hound", with its tail pointing down at the word, instead of directly to the right. To the right, it overlapped the "d" once the 1.06 dolly was applied.
8. **Wordmark weight.** The site's BrandLogo draws "Knack" and "Hound" at the same weight (Bricolage 760, −0.04em, Hound in blaze #FF5B1F). The film follows the site.
9. **S4 typing speed.** One character per 3 frames would take 2.95 s for the 59-character brief, longer than the 2-second SNIFF window. It types from 8.10 to 9.45 instead (about 1.4 frames per character), so that "SNIFFING · ui-ux · frontend" at 9.00 and the chips at 9.50 land on time.
10. **S4 FETCH.** The brief expects three stage cards (14.00/14.50/15.00) and a caption at 15.50. The live router returns **two** stages for this brief (`design` → Frontend Design, `verify` → Fixing Accessibility), so the film shows two. Stage cards were not invented. The matched card glides left and becomes stage 1 (lands 14.40, check 14.55); stage 2 slides out at 14.60 (check 14.80). The caption uses the site's full sentence and appears at 15.00, giving it a 1 s hold.
11. **S4 READY timing.** The stamp lands at 13.50 as briefed. The "READY · 2 stages" status replaces "SNIFFING" at the same frame.
12. **S5.** "Nothing fits?" appears at 16.25, after the 0.25 s iris collapse, instead of 16.00, so it is not drawn over the closing iris.
13. **S5 iris content.** The iris needs something to collapse, so it carries a still of S4's last frame (`assets/img/s4-final.jpg`, rendered from this project at 15.983). The console visibly shrinks into the ring, and the cut at 16.00 is seamless.
14. **S6 cap height.** The brief asks for cap height ≥ 55 % of frame height. The film keeps the words full-bleed (each set fitted to a 2,040 px bleed), but cap height runs 33–46 % so that two-line cards ("For / developers.") stay legible. Every word still bleeds off at least one edge.
15. **S7 router results.** The brief guessed Hyperframes, Design Taste Frontend and Gravitas/Tdd. The live router returned other results (stored in `assets/data/router-results.json`), and the film shows exactly those. The honest miss is real: "Launch video for my side project" returned `no_match` with a 5-candidate shortlist. That makes it row 4, and the §5 fallback was not needed.
16. **S7 row rhythm.** The brief asks for one row per second. With that rhythm, row 4's honest miss would be on screen for under 0.5 s, too short to read with sound off. The rows arrive one per beat instead (22.00, 22.50, 23.00, 23.50), each answer on the following beat. The full table, including the no-match row, then holds from 24.00 to 25.84. The SFX moved with the rows (keyboard ticks, D5 → F♯5 → A5 dings, and the neutral bloop at 24.00). The ignition swell still sits in the final 0.25 s.
17. **S8 orbit geometry.** The brief gives ring radii 220/360/500 at a 0.42 tilt. With 12 text chips at those radii, chips collided and crossed the terminal pill. `tools/orbit-clearance.py` searched radii, tilt, centre and phase offsets offline. The film uses radii **260/420/580**, tilt 0.5, centre y 560 and phases 80°/0°/20°. Ring speeds (+12, −8, +5 °/s), four chips per ring, site order and pop timing (every 0.25 s from 26.00) are as briefed. The S7 ignition core was moved to the same centre so the seam lines up.
18. **S9 copy.** Brief pills: "Agent prompts" and "Source credit recorded". The film uses the site's own words: "Parameter controls", "Reusable agent prompts", "Recorded source attribution". The sub-line "237 animations. Running live." is the brief's shortening of the site's "237 award-level animations, running live inside KnackHound."
19. **S9 footage.** The brief asks for 60 fps recordings trimmed to 1.5 s loops. Playwright's `recordVideo` captures at 25 fps. Clips were recorded from the live Playbook (`/motion-playbook/index.html#/c/<id>`), cropped to the preview area, and converted to 60 fps H.264 by frame repetition. No interpolation and no filters were used. Each card plays a single continuous 1.5–3 s take (from its build-in until 34.00) rather than a loop, so nothing visibly repeats. The Dither globe recording includes the component's own on-canvas caption ("Dither globe / Adjust the controls to reshape it live."). That is genuine live content and was left in.
20. **S9 flash.** The flash-through-white is a custom seek-safe white layer (1 → 0 over 0.35 s) rather than the registry block, to keep one fewer dependency.
21. **S10 qualifier.** The brief has the qualifier appear at 35.00. It appears at 34.30, with the labels. Placed at 35.00 it would hold only 1 s, and it is the slide's mandatory caveat. The pedigree words keep their briefed beats (35.00/35.25/35.50/35.75). "Open." therefore holds only 0.25 s before the hard cut to S11; the four words read as one row.
22. **S10 labels.** The film uses the site's wording ("KnackHound’s first three skill results covered every required component" / "The next measured platform"). No competitor is named.
23. **S11 timings.** Lockup at 37.10 and URL pill at 37.15 (brief 37.00), line at 37.50 as briefed, and repo line at 37.90 (brief 38.00). The repo line therefore holds about 1.6 s before the 39.50 fade starts, and is fully visible for 2.1 s counting the fade. The repo line is `github.com/abrar225/KnackHound · MIT`.

## Audio

24. **Key.** D Mixolydian throughout. The S7 dings are D5, F♯5, A5 as briefed.
25. **Levels.** Measured on the delivered MP4: integrated −14.0 LUFS, true peak −1.4 dBTP, LRA about 4.4 LU (see `qa-report.md`). The wall at 36.00–37.00 is about +7 dB over the S9–S10 bed before it, and about +4 dB over the louder S4/S6 grooves. The −19 dB first-half-second decay is enforced with an explicit envelope from 37.00. The 38.00 ding is exempt from that envelope.
26. **Silences.** The music cuts in the last 5 frames of S1 (1.917–2.000) and S5 (17.917–18.000). The music hard-stops at 35.50; only the reverse cymbal into 36.00 continues. Everything is silent from 38.2 onward.
27. **Stems.** Two stems, `music` and `sfx`, are placed as two `<audio>` elements at volume 1. All mixing (ducking, section gains, gates, limiter) happens in `synth.py`, so the composition just plays the mastered stems.
28. **Delivery audio track.** The renderer's own AAC comes out at about 200 kb/s and a uniform 0.73 dB below the master (−14.7 LUFS measured on the draft). The brief asks for AAC 256–320 kb/s at about −14 LUFS. So the delivered MP4 keeps the renderer's video stream untouched (`-c:v copy`) and carries `audio/mix.wav`, the exact sum of the two stems the composition plays, encoded at 320 kb/s. Timing is unchanged: the cross-correlation lag between the rendered audio and the WAV is 0 samples. The raw renderer output is kept as `out/render-a.mp4`.
29. **Limiter.** Measured after AAC encoding, the first master (−1.3 dBTP ceiling, instant attack) overshot to −0.8 dBTP. The limiter now ramps its gain over 4 ms and uses a −1.6 dBTP ceiling, which gives −1.4 dBTP after encoding.

## Validation exceptions (HyperFrames `check`)

30. **`line_unread` warnings.** These are for fast-cut copy that the brief times explicitly (S1 status words, S6 flood words, S9 pills on 0.25 s beats, S10 pedigree words). Durations stay as briefed; where the brief allowed it, holds were lengthened (S4 limits line, S7 rows, S10 qualifier, S11 repo line).
31. **`nested_media_start_basis_ambiguous`.** The S9 `<video>` starts are composition-local on purpose (1.0/1.5/2.0/2.5 s inside S9).
32. **`timeline_track_too_dense` on S6.** The eight flood cards are one scene. Splitting them into eight files would add nothing.
33. **`data-layout-ignore`** is used on the S2 strip wall and the three S2 card layers. The card cloud overlaps by design (depth texture), and the whip-off smears it.
34. **Small mono text.** A few mono labels in S4 (license and id lines on the matched card) are 26 px, under the 28 px floor, on a 1080p canvas. They repeat information that is also shown larger.

## Forbidden-word note

35. "Vercel React Best Practices" appears on one S2 card. It is the real name of a registry skill (`frontend/vercel-react-best-practices`), not a claim about KnackHound.

## Storage

- **WAV files are not in git.** The brief allows Git LFS or keeping binaries out of git. An LFS push was attempted, but this environment's proxy refuses `lfs.github.com`. `audio/synth.py` rebuilds every WAV byte for byte (verified by MD5 across two runs), and `video/knackhound-launch/README.md` gives the steps. The four Motion Playbook clips (4 MB) and the S4 still are committed normally. Renders in `out/` are ignored, as briefed.
