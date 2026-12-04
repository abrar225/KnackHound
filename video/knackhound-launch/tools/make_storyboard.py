"""Writes docs/launch-video/storyboard.md: the shot list as a 60 fps frame table (as built)."""
import pathlib

FPS = 60
S = [
    ("S1 BOOT", 0, 2, [
        (0.00, "Boot card (site HUD recreation) at 60 % opacity, blurred; Newton's cradle; 'Thinking..'; counter 12 %", "Sub drone 55 Hz; boot tick"),
        (0.25, "Rack focus to sharp (8 frames); counter steps every 0.25 s, status words follow site thresholds", "Tick +1 semitone per step"),
        (1.00, "'Warming router & skill registry' bar fills", "Noise + saw riser 1.00→2.00"),
        (1.75, "100 % · 'Ready.'", "Tick"),
        (1.917, "Pure black (last 5 frames)", "Silence (last 5 frames)"),
    ]),
    ("S2 HOOK", 2, 6, [
        (2.00, "'So many skills.' slam; 14 domain strips wipe up (2-frame stagger, heights ∝ counts)", "Impact; kick 1 & 3; 14 micro-ticks to 2.47"),
        (3.00, "'One task.'; strips break into a 3-layer cloud of 12 real skill cards; dolly 1.00→1.12", "Thock + sub; 16th hats from 3.00"),
        (4.00, "'Which one fits?' rack-focuses blur→sharp; depth blur; Frontend Design card pulses", "Thock + sub"),
        (5.00, "'Stop guessing.' ('guessing.' in blaze); cards whip off-frame 5.00–5.50", "Thock; whoosh; reverse suck 5.50–6.00"),
        (5.917, "Dip to black", "—"),
    ]),
    ("S3 REVEAL", 6, 8, [
        (6.00, "'Introducing' → mark draws → 'KnackHound' letters stagger; glass ring sweep 6.00–6.60; MCP bubble tag", "Soft impact + shimmer; kick"),
        (6.96, "Lockup scales to 0.42", "—"),
        (7.00, "'The right skills' left of the lockup", "Kick; riser 7.00→8.00"),
        (7.25, "'for every agent task.' right of the lockup", "Snare roll from 7.50"),
    ]),
    ("S4 HUNT", 8, 16, [
        (8.00, "Lockup docks top-left; console rises: 'Describe your task', 'Track it'", "Drop: full groove"),
        (8.10, "Brief types: 'Landing page for my app — design only, free resources only.'", "Typing ticks"),
        (9.00, "Status 'SNIFFING · ui-ux · frontend'", "—"),
        (9.50, "Chips 'design only', 'free resources only' with underline sweeps; cursor enters; 'Limits are never traded away.'; router constraints line", "Chip pops"),
        (10.00, "Cursor clicks 'Track it'; dolly to 02 Track", "UI click + whoosh"),
        (10.25, "Counter 0→192 curated skills (to 10.75)", "Accelerating ticks"),
        (11.00, "Counter 0→1,567 verified community skills (to 11.75); pinned-commit belt streams", "Accelerating ticks"),
        (12.00, "Dolly to 03 Point: 'Claims READY only with evidence:'; matched card slides in at 12.05", "—"),
        (12.50, "Tick: 'the right kind of task'", "Evidence tick"),
        (13.00, "Tick: 'verified coverage for every named technology'", "Evidence tick; rising chime"),
        (13.50, "READY stamp on Frontend Design (Apache-2.0); status 'READY · 2 stages'; cursor points", "Stamp thud + D major stab"),
        (14.00, "Dolly to 04 Fetch; card glides left, becomes stage 1 (lands 14.40, check 14.55)", "Whoosh; thunk 14.40; tick 14.55"),
        (14.50, "Stage 2 Fixing Accessibility slides out (14.60, check 14.80)", "Whoosh; thunk 14.60; tick 14.80"),
        (15.00, "Caption 'Hands over one stage at a time with its verification check.'", "Pop"),
    ]),
    ("S5 BREATH", 16, 18, [
        (16.00, "Iris collapses the console into a glowing ring (0.25 s); quarter-turn", "Kick/hats out; LP pad; heartbeat 16.00/16.50/17.00/17.50"),
        (16.25, "'Nothing fits?' inside the ring", "—"),
        (17.00, "'It says so.' ('so.' in blaze), focus pull", "Riser 17.00→18.00"),
        (17.80, "Planning-colour fill; ring scales ×6.5 (zoom-through)", "—"),
        (17.917, "—", "Silence (last 5 frames)"),
    ]),
    ("S6 FLOOD", 18, 22, [
        (18.00, "'Plan it.' on Planning #DF9034", "Drop (+1.5 dB); hit + pitched whoosh"),
        (18.50, "'Design it.' on Design & UX #6CBB68", "Hit + whoosh, +1 step"),
        (19.00, "'Build it.' on Frontend #1CC095", "Hit + whoosh, +1 step"),
        (19.50, "'Ship it.' on Engineering #9FAF3C", "Hit + whoosh, +1 step"),
        (20.00, "'For developers.' (Engineering on night)", "Hit + whoosh, +1 step"),
        (20.50, "'For designers.' on Design & UX", "Hit + whoosh, +1 step"),
        (21.00, "'For founders.' on Orchestration #ED835E", "Hit + whoosh, +1 step"),
        (21.50, "'For everyone.' black on day white", "Hit + whoosh; snare roll 21.50–22.00"),
    ]),
    ("S7 BRIEFS", 22, 26, [
        (22.00, "'From brief to task kit.'; LIVE ROUTER RESULTS line; tilted plane; row 1 brief", "Keyboard tick"),
        (22.50, "Row 1 → READY · 4 stages; row 2 brief", "Ding D5; keyboard tick"),
        (23.00, "Row 2 → READY · 2 stages; row 3 brief", "Ding F♯5; keyboard tick"),
        (23.50, "Row 3 → READY · 2 stages; row 4 brief 'Launch video for my side project'", "Ding A5; keyboard tick"),
        (24.00, "Row 4 → NO VERIFIED KIT · shortlist of 5 · gap reported", "Neutral bloop"),
        (25.75, "Plane recedes; core ignites at (960, 560)", "Ignition swell"),
    ]),
    ("S8 CONNECT", 26, 30, [
        (26.00, "'Connect once.'; core + K tile; three rings; chips pop every 0.25 s (Claude … Zed)", "Ping 1/12 (pentatonic, ascending)"),
        (28.00, "Blur swap to 'Skills on demand.'", "Arp continues"),
        (28.50, "Terminal pill: claude mcp add --transport http knackhound https://knackhound.vercel.app/api/mcp", "—"),
        (28.75, "12th chip (Zed) lands", "Ping 12/12"),
        (29.50, "Zoom-through into the core (scale → 9); white-out from 29.68", "Riser 29.50→30.00"),
    ]),
    ("S9 PLAYBOOK (daylight)", 30, 34, [
        (30.00, "Flash-through-white; 'Motion Playbook.'; '237 animations. Running live.'", "Bright air hit; LP opens 400 Hz→full by 30.50"),
        (31.00, "Card: Aurora (live recording)", "Glass tick"),
        (31.50, "Card: Dither globe", "Glass tick"),
        (32.00, "Card: Character sphere", "Glass tick"),
        (32.50, "Card: Kinetic type", "Glass tick"),
        (33.00, "Pill 'Parameter controls'", "Marimba sparkle"),
        (33.25, "Pill 'Reusable agent prompts'", "Marimba sparkle"),
        (33.50, "Pill 'Recorded source attribution'", "Marimba sparkle"),
        (33.75, "—", "Reverse cymbal into 34.00"),
    ]),
    ("S10 PROOF", 34, 36, [
        (34.00, "Hard cut to dark; bars + numerals count up to 10/12 and 2/12 (to 34.75); kicker line", "Sub hit; 16th counter ticks"),
        (34.30, "Labels; qualifier 'Recorded peer test · 12 briefs · method on GitHub.'", "—"),
        (34.50, "—", "Sub hit"),
        (35.00, "'Pinned.'", "Word tick"),
        (35.25, "'Licensed.'", "Word tick"),
        (35.50, "'Scripts never run.'", "Music hard stop; reverse cymbal 35.50→36.00"),
        (35.75, "'Open.'", "Word tick"),
    ]),
    ("S11 CTA", 36, 40, [
        (36.00, "'Let’s hunt.' slam (3-frame smear, 1.12→1.00)", "Climax wall 36.00–37.00"),
        (37.00, "Line steps up to 0.36 scale; lockup performs in at 37.10; URL pill at 37.15", "Decay −19 dB over 37.00–37.50"),
        (37.50, "'Route every task. Verify every skill.'", "−10 dB per half-second"),
        (37.90, "'github.com/abrar225/KnackHound · MIT'", "—"),
        (38.00, "Pill glow breathes (0.25 Hz)", "Clean ding"),
        (38.20, "—", "Silence to the end"),
        (39.50, "Fade to black (to 40.00)", "—"),
    ]),
]

out = ["# Storyboard (as built)", "",
       "Brief §5 expanded to a frame table at 60 fps (frame = t × 60). Grid: 120 BPM, 4/4, beat 0.5 s = 30 frames, bar 2.0 s = 120 frames, 20 bars, 2,400 frames.",
       "Scene boundaries (frames): " + " · ".join(f"{a * FPS}" for _, a, _, _ in S) + " · 2400. Palette flips: frame 1800 (30.00, to daylight) and frame 2040 (34.00, back to dark).",
       "Deviations from the brief are listed in `ASSUMPTIONS.md`.", ""]
for name, a, b, rows in S:
    out += [f"## {name} — {a:.2f}–{b:.2f} s (frames {a * FPS}–{b * FPS - 1})", "", "| t (s) | frame | bar.beat | picture | sound |", "|---|---|---|---|---|"]
    for t, pic, snd in rows:
        bar = int(t // 2) + 1
        beat = (t % 2) / 0.5 + 1
        out.append(f"| {t:.3f} | {round(t * FPS)} | {bar}.{beat:g} | {pic} | {snd} |")
    out.append("")
root = pathlib.Path(__file__).resolve().parents[3]
(root / "docs/launch-video/storyboard.md").write_text("\n".join(out))
print("wrote storyboard")
