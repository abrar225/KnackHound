#!/usr/bin/env python3
"""Deterministic score and sound design for the KnackHound 40 s launch film.

Everything here is synthesised from a fixed seed: no samples, no network, no
third-party audio. Run from the project root:

    python3 audio/synth.py

Outputs (48 kHz, 24-bit WAV):
    audio/stems/music.wav   music bed (drums, bass, pad, arp, risers)
    audio/stems/sfx.wav     every on-screen sound effect
    audio/mix.wav           mastered mix (about -14 LUFS, true peak <= -1 dBTP)
    assets/audio/music.wav, assets/audio/sfx.wav   the mastered stems the film plays
    ../../docs/launch-video/audio-cue-sheet.csv    one row per cue

Grid: 120 BPM, 4/4, beat 0.5 s, bar 2.0 s, 20 bars = 40.000 s. Key: D Mixolydian.
"""
import csv
import os
import sys

import numpy as np
from scipy import signal

SR = 48000
DUR = 40.0
N = int(SR * DUR)
SEED = 20261204
rng = np.random.default_rng(SEED)

HERE = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.dirname(HERE)
DOCS = os.path.normpath(os.path.join(PROJ, "..", "..", "docs", "launch-video"))

BEAT = 0.5
BAR = 2.0


def db(x):
    return 10 ** (x / 20.0)


def hz(note):
    """MIDI note number to Hz."""
    return 440.0 * 2 ** ((note - 69) / 12.0)


# D Mixolydian helpers (MIDI numbers)
D2, A1, G1, C2 = 38, 33, 31, 36
D5 = 74
SCALE = [0, 2, 4, 5, 7, 9, 10]  # D mixolydian intervals from D
PENTA = [0, 2, 4, 7, 9]  # D major pentatonic


def scale_note(root, step, scale=SCALE):
    octv, idx = divmod(step, len(scale))
    return root + 12 * octv + scale[idx]


# ---------------------------------------------------------------- buffers
music = np.zeros((2, N))
sfx = np.zeros((2, N))
CUES = []  # rows for the cue sheet


def cue(t0, t1, layer, desc, level):
    CUES.append((round(t0, 3), round(t1, 3), layer, desc, level))


def place(buf, sig, t, gain_db=0.0, pan=0.0):
    """Mix a mono or stereo signal into buf at time t (seconds)."""
    if sig.ndim == 1:
        l = np.cos((pan + 1) * np.pi / 4)
        r = np.sin((pan + 1) * np.pi / 4)
        sig = np.vstack([sig * l * np.sqrt(2), sig * r * np.sqrt(2)])
    i0 = int(round(t * SR))
    if i0 >= N:
        return
    i1 = min(N, i0 + sig.shape[1])
    if i0 < 0:
        sig = sig[:, -i0:]
        i0 = 0
    buf[:, i0:i1] += sig[:, : i1 - i0] * db(gain_db)


def tt(dur):
    return np.arange(int(dur * SR)) / SR


def noise(dur):
    return rng.standard_normal(int(dur * SR))


def env_exp(dur, tau, attack=0.002):
    t = tt(dur)
    e = np.exp(-t / tau)
    a = np.clip(t / max(attack, 1e-6), 0, 1)
    return e * a


def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], btype="band", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def lp(x, f, order=2):
    sos = signal.butter(order, f, btype="low", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def hp(x, f, order=2):
    sos = signal.butter(order, f, btype="high", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def sweep_filter(x, f0, f1, kind="band", q=1.5, block=256):
    """Time-varying filter: cutoff moves exponentially f0 -> f1 over x."""
    out = np.zeros_like(x)
    nb = int(np.ceil(len(x) / block))
    zi = None
    for b in range(nb):
        frac = b / max(1, nb - 1)
        f = f0 * (f1 / f0) ** frac
        if kind == "band":
            lo, hi = f / (1 + 1 / (2 * q)), f * (1 + 1 / (2 * q))
            sos = signal.butter(2, [max(20, lo), min(SR / 2 - 100, hi)], btype="band", fs=SR, output="sos")
        else:
            sos = signal.butter(2, min(SR / 2 - 100, f), btype=kind, fs=SR, output="sos")
        if zi is None:
            zi = np.zeros((sos.shape[0], 2))
        seg = x[b * block : (b + 1) * block]
        y, zi = signal.sosfilt(sos, seg, zi=zi)
        out[b * block : b * block + len(seg)] = y
    return out


def saw(f, dur, detune=0.0):
    t = tt(dur)
    ph = (f * (1 + detune)) * t
    return 2 * (ph - np.floor(ph + 0.5))


def norm(x, peak=1.0):
    m = np.max(np.abs(x)) + 1e-12
    return x / m * peak


# ---------------------------------------------------------------- instruments
def kick(power=1.0):
    d = 0.42
    t = tt(d)
    f = 48 + 110 * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * env_exp(d, 0.16, 0.001)
    click = hp(noise(0.006), 2500) * 0.25
    body[: len(click)] += click
    return norm(body) * power


def clap():
    d = 0.25
    x = np.zeros(int(d * SR))
    for k, off in enumerate([0.0, 0.009, 0.019]):
        b = noise(0.012) * np.exp(-np.arange(int(0.012 * SR)) / (0.004 * SR))
        i = int(off * SR)
        x[i : i + len(b)] += b * (0.7 + 0.15 * k)
    tail = noise(d) * env_exp(d, 0.06)
    x += tail * 0.6
    return norm(bp(x, 900, 3200))


def rim():
    d = 0.08
    x = np.sin(2 * np.pi * 1700 * tt(d)) * env_exp(d, 0.012, 0.0005)
    x += bp(noise(d), 2000, 6000) * env_exp(d, 0.008) * 0.6
    return norm(x)


def hat(open_=False):
    d = 0.18 if open_ else 0.05
    x = hp(noise(d), 7500, 4) * env_exp(d, 0.06 if open_ else 0.012, 0.0005)
    return norm(x)


def snare(power=1.0):
    d = 0.2
    body = np.sin(2 * np.pi * 190 * tt(d)) * env_exp(d, 0.04, 0.0008)
    nz = bp(noise(d), 1500, 8000) * env_exp(d, 0.07, 0.0008)
    return norm(body * 0.6 + nz) * power


def bass_note(note, dur):
    f = hz(note)
    x = saw(f, dur) + 0.5 * saw(f, dur, 0.004) + 0.6 * np.sin(2 * np.pi * f * tt(dur))
    e = env_exp(dur, dur * 0.55, 0.004)
    rel = np.clip((dur - tt(dur)) / 0.02, 0, 1)
    return lp(x, 420, 3) * e * rel


def pad_chord(notes, dur, cutoff=1400):
    x = np.zeros(int(dur * SR))
    for n in notes:
        f = hz(n)
        for det in (-0.006, 0.0, 0.006):
            x += saw(f, dur, det)
    x = lp(x, cutoff, 2)
    t = tt(dur)
    e = np.clip(t / 0.25, 0, 1) * np.clip((dur - t) / 0.35, 0, 1)
    return x * e / len(notes)


def pluck(note, dur=0.32, bright=4200):
    f = hz(note)
    x = saw(f, dur) + 0.4 * np.sin(2 * np.pi * 2 * f * tt(dur))
    x = sweep_filter(x * env_exp(dur, 0.09, 0.001), bright, 500, kind="low")
    return x


def tick(note=D5 + 12, dur=0.035):
    f = hz(note)
    return np.sin(2 * np.pi * f * tt(dur)) * env_exp(dur, 0.008, 0.0005)


def ding(note, dur=0.9, tau=0.28):
    f = hz(note)
    t = tt(dur)
    x = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) + 0.12 * np.sin(2 * np.pi * 3.01 * f * t)
    return x * env_exp(dur, tau, 0.002)


def marimba(note, dur=0.5):
    f = hz(note)
    t = tt(dur)
    x = np.sin(2 * np.pi * f * t) * env_exp(dur, 0.16, 0.001)
    x += 0.4 * np.sin(2 * np.pi * 3.99 * f * t) * env_exp(dur, 0.03, 0.001)
    return x


def glass(note):
    return ding(note, 0.35, 0.06) * 0.8


def ui_click():
    d = 0.03
    x = hp(noise(d), 3000) * env_exp(d, 0.003, 0.0002)
    x += np.sin(2 * np.pi * 2200 * tt(d)) * env_exp(d, 0.006, 0.0002) * 0.6
    return norm(x)


def key_tick():
    d = 0.025
    return norm(bp(noise(d), 2500, 7000) * env_exp(d, 0.004, 0.0002))


def pop():
    d = 0.06
    t = tt(d)
    f = 520 + 900 * (t / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, 0.02, 0.001)


def thock():
    d = 0.18
    x = np.sin(2 * np.pi * 170 * tt(d)) * env_exp(d, 0.035, 0.0005)
    x += np.sin(2 * np.pi * 52 * tt(d)) * env_exp(d, 0.08, 0.001) * 0.9
    c = hp(noise(0.004), 2000)
    x[: len(c)] += c * 0.5
    return norm(x)


def impact(size=1.0, dur=2.2):
    t = tt(dur)
    f = 30 + 34 * np.exp(-t / 0.18)
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(dur, 0.55 * size, 0.001)
    crack = hp(noise(0.12), 1200) * env_exp(0.12, 0.025, 0.0003)
    tail = lp(noise(dur), 2500) * env_exp(dur, 0.35 * size, 0.003) * 0.25
    x = boom
    x[: len(crack)] += crack * 0.9
    x += tail
    return norm(x)


def sub_hit(dur=0.9):
    t = tt(dur)
    f = 38 + 26 * np.exp(-t / 0.08)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(dur, 0.25, 0.002))


def heartbeat():
    d = 0.45
    x = np.zeros(int(d * SR))
    for off, a in ((0.0, 1.0), (0.17, 0.6)):
        s = sub_hit(0.25) * a
        i = int(off * SR)
        x[i : i + len(s)] += s[: len(x) - i]
    return lp(x, 160)


def whoosh(dur=0.5, f0=400, f1=5000, rev=False):
    x = sweep_filter(noise(dur), f0, f1, "band", q=1.2)
    t = tt(dur)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    x = norm(x * e)
    return x[::-1] if rev else x


def whoosh_stereo(dur=0.5, f0=400, f1=5000, direction=1):
    x = whoosh(dur, f0, f1)
    p = np.linspace(-0.85, 0.85, len(x)) * direction
    l = np.cos((p + 1) * np.pi / 4) * np.sqrt(2)
    r = np.sin((p + 1) * np.pi / 4) * np.sqrt(2)
    return np.vstack([x * l, x * r])


def riser(dur, start_note=50, end_note=74):
    t = tt(dur)
    nz = sweep_filter(noise(dur), 300, 9000, "band", q=0.9)
    f = hz(start_note) * (hz(end_note) / hz(start_note)) ** (t / dur)
    s = 2 * ((np.cumsum(f) / SR) % 1) - 1
    s = lp(s, 3500)
    e = (t / dur) ** 2.2
    return norm(nz * 0.7 + s * 0.5) * e


def rev_cymbal(dur):
    t = tt(dur)
    x = hp(noise(dur), 5000, 3)
    e = (t / dur) ** 3
    return norm(x * e)


def reverb(x, dur=1.4, decay=0.45, mix=0.25):
    ir = rng.standard_normal(int(dur * SR)) * np.exp(-tt(dur) / decay)
    ir = lp(ir, 6000)
    ir /= np.sqrt(np.sum(ir**2))
    if x.ndim == 1:
        x = np.vstack([x, x])
    ir2 = np.roll(ir, 97)
    wet = np.vstack([signal.fftconvolve(x[0], ir)[: x.shape[1]], signal.fftconvolve(x[1], ir2)[: x.shape[1]]])
    return x * (1 - mix) + wet * mix


# ---------------------------------------------------------------- the score
CHORDS = {  # bar -> (bass root, pad notes)
    "D": (D2, [62, 66, 69, 74]),
    "C": (C2, [60, 64, 67, 72]),
    "G": (G1 + 12, [62, 67, 71, 74]),
}
PROG = ["D", "D", "C", "G"]


def chord_at(t):
    bar = int(t // BAR)
    return CHORDS[PROG[bar % 4]]


def beat_times(t0, t1, step):
    k0 = int(round(t0 / step))
    k1 = int(round(t1 / step))
    return [k * step for k in range(k0, k1)]


K = kick()
CL = clap()
RM = rim()
HC = hat()
HO = hat(True)

# --- Bar 1: boot (0-2) drone, ticks, riser, last 5 frames silent
drone = np.sin(2 * np.pi * 55 * tt(1.917)) * np.clip(tt(1.917) / 0.4, 0, 1)
drone += 0.3 * np.sin(2 * np.pi * 110 * tt(1.917)) * np.clip(tt(1.917) / 0.4, 0, 1)
place(music, norm(drone) * db(-38 + 6), 0.0)
cue(0.0, 1.917, "music", "Sub drone 55 Hz (A1), fade in 0.4 s", -38)
for i in range(8):
    place(sfx, tick(D5 + i, 0.04), i * 0.25, -24 + 4, pan=0.0)
    cue(i * 0.25, i * 0.25 + 0.04, "sfx", f"Boot tick, semitone {i} above D5 (counter step)", -24)
r = riser(0.917, 45, 69)
place(music, r, 1.0, -16)
cue(1.0, 1.917, "music", "Noise + saw riser into the cut", -16)
# 1.917-2.000 silence is enforced in the master gate below.

# --- Kick / hat / clap / bass patterns per section
def kicks(times, gain):
    for t in times:
        place(music, K, t, gain)


def hats(times, gain, accent=True):
    for i, t in enumerate(times):
        g = gain + (0 if (i % 2 == 0 or not accent) else -5)
        place(music, HC, t, g, pan=0.25)


def claps(times, gain):
    for t in times:
        place(music, CL, t, gain, pan=-0.1)


def bassline(t0, t1, step, gain):
    for t in beat_times(t0, t1, step):
        root, _ = chord_at(t)
        place(music, bass_note(root, step * 0.9), t, gain)


def pads(t0, t1, gain, cutoff=1400):
    t = t0
    while t < t1 - 1e-6:
        bar_end = min(t1, (np.floor(t / BAR + 1e-9) + 1) * BAR)
        _, notes = chord_at(t)
        place(music, pad_chord(notes, bar_end - t + 0.3, cutoff), t, gain)
        t = bar_end


def arp(t0, t1, gain, rising=False, bright=4200):
    for i, t in enumerate(beat_times(t0, t1, 0.125)):
        _, notes = chord_at(t)
        if rising:
            n = notes[i % 4] + 12 * ((i // 4) % 2)
        else:
            n = [notes[0], notes[2], notes[1], notes[3]][i % 4] + 12
        place(music, pluck(n, 0.3, bright), t, gain, pan=0.3 * (1 if i % 2 else -1))


# Groove A (2-6)
kicks(beat_times(2, 6, 1.0), -6)
hats(beat_times(3, 5.917, 0.125), -28 + 8)
bassline(2, 6, 1.0, -14)
pads(2, 6, -30)
cue(2.0, 6.0, "music", "Groove A: kick on beats 1 and 3, bass pulse; 16th hats from 3.00", -18)

# Build (6-8)
kicks([6.0, 7.0], -6)
pads(6, 8, -24, 2200)
for i, t in enumerate(beat_times(7.5, 8.0, 0.0625)):
    place(music, snare(0.35 + 0.65 * i / 8), t, -16)
place(music, riser(1.0, 50, 74), 7.0, -14)
cue(6.0, 8.0, "music", "Build: sparse kicks 6.00 / 7.00, open pad, riser 7.00-8.00, snare roll from 7.50", -16)

# Groove B full (8-16)
def groove_full(t0, t1, gain=0.0, arp_on=True):
    kicks(beat_times(t0, t1, 0.5), -6 + gain)
    claps([t for t in beat_times(t0, t1, 0.5) if round(t / 0.5) % 2 == 1], -12 + gain)
    hats(beat_times(t0, t1, 0.125), -20 + gain)
    bassline(t0, t1, 0.25, -15 + gain)
    pads(t0, t1, -27 + gain)
    if arp_on:
        arp(t0, t1, -24 + gain)


groove_full(8, 16)
cue(8.0, 16.0, "music", "Groove B: kick every beat, clap on 2 and 4, 16th hats, pluck arp, bass", -14)

# Breath (16-18)
pads(16, 17.917, -22, 800)
for t in (16.0, 16.5, 17.0, 17.5):
    place(music, heartbeat(), t, -20 + 4)
    cue(t, t + 0.45, "music", "Sub heartbeat", -20)
place(music, riser(0.917, 50, 74), 17.0, -14)
cue(16.0, 17.917, "music", "Breath: kick and hats out, pad low-passed at 800 Hz", -22)
cue(17.0, 17.917, "music", "Riser into the flood; 17.917-18.000 silent", -14)

# Groove C hot (18-22)
groove_full(18, 22, gain=1.5)
for i, t in enumerate(beat_times(21.5, 22.0, 0.0625)):
    place(music, snare(0.35 + 0.65 * i / 8), t, -15)
cue(18.0, 22.0, "music", "Groove C: full groove +1.5 dB", -12.5)
cue(21.5, 22.0, "music", "Snare roll", -15)

# Groove B (22-26)
groove_full(22, 26)
cue(22.0, 26.0, "music", "Groove B", -14)

# Orbit (26-30): rising 16th arp, lighter drums
kicks(beat_times(26, 30, 1.0), -8)
hats(beat_times(26, 29.5, 0.125), -24)
bassline(26, 30, 0.5, -16)
pads(26, 30, -26, 1800)
arp(26, 30, -22, rising=True, bright=5200)
orbit = sweep_filter(noise(4.0), 600, 2400, "band", q=0.7) * np.sin(np.pi * tt(4.0) / 4.0)
place(music, norm(orbit), 26.0, -30)
place(music, riser(0.5, 62, 86), 29.5, -12)
cue(26.0, 30.0, "music", "Orbit: rising 16th arp, orbital whoosh bed, light kick and hats", -16)
cue(29.5, 30.0, "music", "Riser into the white flash", -12)

# Daylight (30-34): bed filter opens 400 Hz -> full over 0.5 s
day = np.zeros((2, int(4.0 * SR)))


def place_local(buf, sig, t, gain_db=0.0, pan=0.0):
    tmp = np.zeros((2, buf.shape[1]))
    i0 = int(round(t * SR))
    if sig.ndim == 1:
        l = np.cos((pan + 1) * np.pi / 4) * np.sqrt(2)
        r = np.sin((pan + 1) * np.pi / 4) * np.sqrt(2)
        sig = np.vstack([sig * l, sig * r])
    i1 = min(buf.shape[1], i0 + sig.shape[1])
    buf[:, i0:i1] += sig[:, : i1 - i0] * db(gain_db)


for t in beat_times(0, 4, 1.0):
    place_local(day, K, t, -8)
for i, t in enumerate(beat_times(0, 3.75, 0.25)):
    place_local(day, HC, t, -24, pan=0.25)
for t in beat_times(0, 4, 0.5):
    root, _ = chord_at(30 + t)
    place_local(day, bass_note(root, 0.45), t, -16)
for t0 in (0.0, 2.0):
    _, notes = chord_at(30 + t0)
    place_local(day, pad_chord([n + 12 for n in notes], 2.3, 3200), t0, -24)
opened = day.copy()
blk = 512
# explicit filter ramp: 400 Hz -> 18 kHz over 0.5 s, then flat
ramp_n = int(0.5 * SR)
for ch in range(2):
    head = sweep_filter(day[ch, :ramp_n].copy(), 400, 18000, "low", block=blk)
    opened[ch, :ramp_n] = head
music[:, int(30 * SR) : int(34 * SR)] += opened
cue(30.0, 34.0, "music", "Daylight bed: low-pass opens 400 Hz to full over 30.00-30.50, light kick, bright pad", -18)
place(music, rev_cymbal(0.25), 33.75, -16)
cue(33.75, 34.0, "music", "Reverse cymbal into the cut back to dark", -16)

# Proof (34-35.5) then hard stop
for t in (34.0, 34.5):
    place(music, sub_hit(0.9), t, -10 + 1)
    cue(t, t + 0.9, "music", "Sub hit", -10)
pads(34, 35.5, -26, 1200)
kicks([35.0], -8)
hats(beat_times(34, 35.5, 0.25), -26)
place(music, rev_cymbal(0.5), 35.5, -18)
cue(34.0, 35.5, "music", "Proof: pad and hats; music hard-stops at 35.50", -20)
cue(35.5, 36.0, "music", "Reverse cymbal into the climax", -18)

# Climax wall (36-37) and decay
wall_d = 2.2
wall = np.zeros(int(wall_d * SR))
for n in [D2, D2 + 12, 57, 62, 66, 69, 74, 78]:
    f = hz(n)
    for det in (-0.007, 0.0, 0.007):
        wall += saw(f, wall_d, det)
wall = lp(wall, 3800, 2) / 8
wall = np.tanh(wall * 3.0) / np.tanh(3.0)
t = tt(wall_d)
wenv = np.where(t < 1.0, 1.0, db(-19) ** ((t - 1.0) / 0.5) * 1.0)
wenv *= np.clip(t / 0.004, 0, 1)
wall *= wenv
place(music, reverb(wall, 1.2, 0.3, 0.2), 36.0, -4)
wash = lp(noise(wall_d), 6000) * wenv * 0.35
place(music, np.vstack([wash, np.roll(wash, 311)]), 36.0, -10)
for tk in (36.0, 36.5):
    place(music, K, tk, -2)
    place(music, snare(1.0), tk + 0.25, -8)
place(music, bass_note(D2, 1.0), 36.0, -9)
for i, tk in enumerate(beat_times(36.0, 37.0, 0.125)):
    place(music, HO if i % 2 else HC, tk, -18, pan=0.3)
cue(36.0, 37.0, "music", "Climax wall: full D chord stack, kick, snare, open hats", -8)
cue(37.0, 38.2, "music", "Fast decay: -19 dB in 0.5 s, then about -10 dB per 0.5 s", -27)

# ---------------------------------------------------------------- SFX cues
def sfx_at(sig, t, g, desc, pan=0.0, dur=None):
    place(sfx, sig, t, g, pan)
    d = dur if dur is not None else (sig.shape[-1] / SR)
    cue(t, t + d, "sfx", desc, g)


IMP_BIG = impact(1.0)
IMP_SOFT = impact(0.6)

sfx_at(IMP_BIG, 2.0, -8, "Impact (sub boom + noise crack), S1 to S2 cut")
for i in range(14):
    sfx_at(tick(scale_note(D5, i), 0.03), 2.0 + i * (2 / 60), -26 + 4, f"Strip micro-tick {i + 1}/14", pan=-0.7 + i * 0.1)
TH = thock()
for t, txt in ((2.0, "So many skills."), (3.0, "One task."), (4.0, "Which one fits?"), (5.0, "Stop guessing.")):
    sfx_at(TH, t, -14 - 1, f"Text-slam thock + sub: {txt}")
sfx_at(whoosh_stereo(0.5, 500, 6000, 1), 5.0, -14, "Whoosh L to R, cards whip off")
rs = whoosh(0.5, 300, 7000, rev=True)
sfx_at(rs, 5.5, -16, "Reverse suck into S3")

sfx_at(IMP_SOFT, 6.0, -14 + 2, "Soft impact, KnackHound reveal")
sh = sum(ding(n, 1.4, 0.5) for n in (86, 90, 93)) / 3
sfx_at(reverb(sh, 1.4, 0.5, 0.5), 6.0, -24, "Shimmer over the wordmark")

# S4 typing ticks: one every other character, 8.15-9.40
for i, t in enumerate(np.arange(8.15, 9.40, 0.05)):
    sfx_at(key_tick(), float(t), -30 + 4 - (i % 3), "Typing tick")
PP = pop()
sfx_at(PP, 9.50, -20, "Chip pop: design only")
sfx_at(PP, 9.583, -20, "Chip pop: free resources only")
sfx_at(ui_click(), 10.0, -18 + 2, "UI click on Track it")
sfx_at(whoosh_stereo(0.4, 600, 7000, 1), 10.0, -18, "Whoosh as the lanes open")
# counter ticks, accelerating
def accel_ticks(t0, t1, n, note, g, desc):
    u = np.linspace(0, 1, n)
    for k, x in enumerate(u):
        t = t0 + (t1 - t0) * (x ** 0.7)
        sfx_at(tick(note + (k % 3), 0.02), t, g, desc)


accel_ticks(10.25, 10.75, 12, D5 + 12, -26, "Counter tick, 0 to 192")
accel_ticks(11.0, 11.75, 18, D5 + 14, -26, "Counter tick, 0 to 1,567")
sfx_at(tick(D5 + 7, 0.05), 12.5, -20, "Evidence gate tick: right kind of task")
sfx_at(tick(D5 + 9, 0.05), 13.0, -20, "Evidence gate tick: verified coverage")
for k, n in enumerate((D5, D5 + 4, D5 + 7)):
    sfx_at(ding(n, 0.4, 0.12), 13.0 + k * 0.15, -24, "Rising chime")
thud = sub_hit(0.5)
thud[: int(0.18 * SR)] += 0.5 * thock()
sfx_at(norm(thud), 13.5, -12, "READY stamp thud")
stab = sum(pluck(n, 0.5, 5000) for n in (62, 66, 69, 74))
sfx_at(reverb(norm(stab), 1.0, 0.3, 0.3), 13.5, -16, "Major-triad stab (D)")
# stage 1: the matched card travels left and becomes stage 1 (lands 14.40, check 14.55)
# stage 2: slides out at 14.60, check 14.80
for t, land, chk in ((14.0, 14.4, 14.55), (14.5, 14.6, 14.8)):
    sfx_at(whoosh_stereo(0.3, 800, 6000, 1), t, -20, "Stage whoosh")
    sfx_at(thock(), land, -20, "Stage thunk")
    sfx_at(tick(D5 + 12, 0.04), chk, -22, "Verification check tick")
sfx_at(pop(), 15.0, -24, "Caption pop: one stage at a time")

# S6 flood: hit + pitched whoosh every 0.5 s, rising one scale step per cut
sfx_at(IMP_SOFT, 18.0, -10, "Impact on the drop (ring zooms through)")
for k, t in enumerate(beat_times(18.0, 22.0, 0.5)):
    sfx_at(RM, t, -14, f"Rim hit, flood cut {k + 1}/8")
    w = whoosh(0.28, hz(scale_note(62, k)) * 2, hz(scale_note(62, k)) * 16)
    sfx_at(w, t - 0.12, -18, f"Pitched whoosh, step {k + 1}", pan=0.4 if k % 2 else -0.4)

# S7 briefs and matches
for k, t in enumerate((22.0, 22.5, 23.0, 23.5)):
    sfx_at(key_tick(), t, -22, f"Keyboard tick, brief {k + 1}")
    if k:
        sfx_at(whoosh(0.25, 900, 5000), t - 0.1, -24, "Swish between rows")
for t, n in ((22.5, D5), (23.0, D5 + 4), (23.5, D5 + 7)):
    sfx_at(ding(n, 0.7, 0.22), t, -18, "Match ding")
blp = np.sin(2 * np.pi * np.cumsum(np.linspace(hz(57), hz(50), int(0.18 * SR))) / SR) * env_exp(0.18, 0.06, 0.003)
sfx_at(blp, 24.0, -18, "Neutral bloop: shortlist, no READY")
sw = riser(0.25, 62, 81)
sfx_at(sw, 25.75, -16, "Ignition swell into the S8 core")

# S8 pings: 12 ascending pentatonic
for k in range(12):
    n = scale_note(D5, k, PENTA)
    sfx_at(ding(n, 0.45, 0.12), 26.0 + 0.25 * k, -22, f"Agent ping {k + 1}/12", pan=np.sin(k * 1.3) * 0.6)

# S9 daylight
fl = whoosh(0.35, 2000, 12000)
fl[: int(0.12 * SR)] *= np.linspace(1, 1, int(0.12 * SR))
gl = glass(98)
fl[: len(gl)] += 0.5 * gl[: len(fl)]
sfx_at(norm(fl), 30.0, -14, "White flash: bright air hit")
for k, t in enumerate((31.0, 31.5, 32.0, 32.5)):
    sfx_at(glass(scale_note(D5 + 12, k * 2)), t, -22, f"Glass tick, card {k + 1}")
for k, t in enumerate((33.0, 33.25, 33.5)):
    sfx_at(marimba(scale_note(D5, k * 2 + 2)), t, -18, f"Marimba sparkle, pill {k + 1}")

# S10 proof
for k, t in enumerate(beat_times(34.0, 34.75, 0.0625)):
    sfx_at(tick(D5 + 12 + (k % 4), 0.018), t, -26, "Numeral counter tick")
for k, t in enumerate((35.0, 35.25, 35.5, 35.75)):
    sfx_at(tick(D5 + 7 + k * 2, 0.05), t, -22, "Pedigree word tick")

# S11 climax hit + ding
sfx_at(IMP_BIG, 36.0, -4, "Climax impact")
sfx_at(ding(D5 + 12, 0.2, 0.03), 38.0, -16, "Clean pitched ding as the URL pill completes")

# ---------------------------------------------------------------- master
def duck(buf, times, depth_db=-3.5, length=0.15):
    g = np.ones(N)
    for t in times:
        i0 = int(t * SR)
        n = int(length * SR)
        rel = int(0.12 * SR)
        seg = np.concatenate([np.full(n, db(depth_db)), np.linspace(db(depth_db), 1.0, rel)])
        i1 = min(N, i0 + len(seg))
        g[i0:i1] = np.minimum(g[i0:i1], seg[: i1 - i0])
    return buf * g


def section_gain(buf, spans, ramp=0.01):
    g = np.ones(N)
    for t0, t1, gdb in spans:
        i0, i1 = int(t0 * SR), int(t1 * SR)
        g[i0:i1] *= db(gdb)
    k = int(ramp * SR)
    g = np.convolve(g, np.ones(k) / k, mode="same")
    return buf * g


music = section_gain(music, [(8, 16, -1.5), (16, 17.917, -5.5), (18, 22, -1.0), (22, 30, -1.5), (30, 34, -3.0), (34, 35.5, -2.0)])
music = duck(music, [2.0, 6.0, 13.5, 18.0, 30.0, 34.0, 34.5])


def gate(buf, t0, t1, fade=0.004):
    i0, i1 = int(t0 * SR), int(t1 * SR)
    f = int(fade * SR)
    buf[:, i0 - f : i0] *= np.linspace(1, 0, f)
    buf[:, i0:i1] = 0.0


def mono_low(buf, f=120):
    lo = np.vstack([lp(buf[0], f, 4), lp(buf[1], f, 4)])
    hi = buf - lo
    m = lo.mean(axis=0)
    return hi + np.vstack([m, m])


for b in (music, sfx):
    gate(b, 1.917, 2.0)
    gate(b, 17.917, 18.0)
# hard stop of the music at 35.50 except the reverse cymbal we placed after
stop = int(35.5 * SR)
music[:, stop - int(0.003 * SR) : stop] *= np.linspace(1, 0, int(0.003 * SR))
cym = np.zeros_like(music)
place(cym, rev_cymbal(0.5), 35.5, -18)
music[:, stop : int(36.0 * SR)] = cym[:, stop : int(36.0 * SR)]

# tail: silent from 38.20
for b in (music, sfx):
    i0 = int(38.12 * SR)
    i1 = int(38.2 * SR)
    b[:, i0:i1] *= np.linspace(1, 0, i1 - i0)
    b[:, i1:] = 0.0

# climax decay: -19 dB over 37.00-37.50, then -10 dB per 0.5 s (the 38.00 ding is exempt)
tdec = np.arange(N) / SR
dec_db = np.where(tdec < 37.0, 0.0, np.where(tdec < 37.5, -19.0 * (tdec - 37.0) / 0.5, -19.0 - 20.0 * (tdec - 37.5)))
music *= db(dec_db)
sfx_env = np.where(tdec < 37.98, db(dec_db), 1.0)
sfx *= sfx_env

music = mono_low(music)
sfx = mono_low(sfx)


def lufs(x):
    import pyloudnorm as pyln

    meter = pyln.Meter(SR)
    return meter.integrated_loudness(x.T)


def true_peak_limit(x, ceiling_db=-1.6):
    """Look-ahead limiter on a 4x oversampled detector."""
    ceil = db(ceiling_db)
    up = signal.resample_poly(x, 4, 1, axis=1)
    det = np.max(np.abs(up), axis=0).reshape(-1, 4).max(axis=1)[: x.shape[1]]
    need = np.minimum(1.0, ceil / np.maximum(det, 1e-9))
    look = int(0.004 * SR)
    rel = int(0.08 * SR)
    # hold the minimum over the look-ahead window, then smooth release
    from scipy.ndimage import minimum_filter1d

    from scipy.ndimage import uniform_filter1d

    g = minimum_filter1d(need, size=2 * look + 1, origin=0)
    # smooth the attack: a centred box average of the held minimum stays at or below `need`
    # everywhere (each averaged value comes from a window that contains the sample), and it
    # turns the gain step into a 4 ms ramp, so the limiter adds no clicks for AAC to overshoot on
    g = uniform_filter1d(g, size=look + 1, mode="nearest")
    out = np.empty_like(g)
    cur = 1.0
    a_rel = np.exp(-1.0 / rel)
    for i in range(len(g)):
        tgt = g[i]
        cur = tgt if tgt < cur else tgt + (cur - tgt) * a_rel
        out[i] = cur
    return x * out


target = -14.0
music0, sfx0 = music.copy(), sfx.copy()
pre = target - lufs(music0 + sfx0)
for it in range(6):
    music, sfx = music0 * db(pre), sfx0 * db(pre)
    mix = music + sfx
    lim = true_peak_limit(mix)
    # the same limiter gain on both stems, so the stems still sum to the mix
    with np.errstate(divide="ignore", invalid="ignore"):
        ratio = np.where(np.abs(mix) > 1e-9, lim / mix, 1.0)
    ratio = np.clip(np.nan_to_num(ratio, nan=1.0), 0.0, 1.0)
    music *= ratio
    sfx *= ratio
    mix = music + sfx
    err = target - lufs(mix)
    print("master pass", it, "LUFS", round(lufs(mix), 2))
    if abs(err) < 0.1:
        break
    pre += err * 1.1


def write_wav(path, x):
    import wave

    os.makedirs(os.path.dirname(path), exist_ok=True)
    y = np.clip(x, -1, 1)
    i24 = (y.T * (2**23 - 1)).astype(np.int32)
    b = np.zeros((i24.shape[0], 2, 3), dtype=np.uint8)
    for c in range(2):
        v = i24[:, c].astype(np.int64) & 0xFFFFFF
        b[:, c, 0] = v & 0xFF
        b[:, c, 1] = (v >> 8) & 0xFF
        b[:, c, 2] = (v >> 16) & 0xFF
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(3)
        w.setframerate(SR)
        w.writeframes(b.tobytes())


write_wav(os.path.join(HERE, "stems", "music.wav"), music)
write_wav(os.path.join(HERE, "stems", "sfx.wav"), sfx)
write_wav(os.path.join(HERE, "mix.wav"), mix)
write_wav(os.path.join(PROJ, "assets", "audio", "music.wav"), music)
write_wav(os.path.join(PROJ, "assets", "audio", "sfx.wav"), sfx)

os.makedirs(DOCS, exist_ok=True)
with open(os.path.join(DOCS, "audio-cue-sheet.csv"), "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["t_start", "t_end", "layer", "description", "level_dbfs", "source_file", "license"])
    for t0, t1, layer, desc, lvl in sorted(CUES, key=lambda r: (r[0], r[2])):
        src = "audio/stems/music.wav" if layer == "music" else "audio/stems/sfx.wav"
        w.writerow([f"{t0:.3f}", f"{t1:.3f}", layer, desc, f"{lvl:.1f}", src, "Original, synthesised by audio/synth.py (seed %d); MIT with the project" % SEED])

print("integrated LUFS", round(lufs(mix), 2), "sample peak dBFS", round(20 * np.log10(np.max(np.abs(mix))), 2), "cues", len(CUES))
