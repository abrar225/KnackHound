"""QA for a rendered film: container specs, scene-boundary timing, audio/visual hit alignment,
loudness and silent windows. Usage: python3 tools/qa.py out/film.mp4 > report.json"""
import json, subprocess, sys
import numpy as np

src = sys.argv[1]
FPS = 60


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True, check=False)


probe = json.loads(run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", src]).stdout)
v = next(s for s in probe["streams"] if s["codec_type"] == "video")
a = next(s for s in probe["streams"] if s["codec_type"] == "audio")
specs = {
    "duration_s": float(probe["format"]["duration"]),
    "video": f'{v["codec_name"]} {v.get("profile")} {v["width"]}x{v["height"]} {v["pix_fmt"]} {v["r_frame_rate"]} frames={v.get("nb_frames")}',
    "audio": f'{a["codec_name"]} {a["sample_rate"]} Hz ch={a["channels"]} {int(a.get("bit_rate", 0)) // 1000} kb/s',
}

# ---- per-frame luma difference (64x36 grey)
W, H = 64, 36
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-vf", f"scale={W}:{H},format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
frames = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
diff = np.concatenate([[0], np.abs(np.diff(frames, axis=0)).mean(axis=(1, 2))])
mean_luma = frames.mean(axis=(1, 2))

boundaries = [2, 6, 8, 16, 18, 18.5, 19, 19.5, 20, 20.5, 21, 21.5, 22, 26, 30, 34, 36]
cuts = []
for t in boundaries:
    f = round(t * FPS)
    lo, hi = f - 3, f + 3
    k = lo + int(np.argmax(diff[lo:hi + 1]))
    cuts.append({"t": t, "expected_frame": f, "max_change_frame": k, "offset_frames": k - f, "change": round(float(diff[k]), 1)})

# ---- audio
pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", src, "-ac", "2", "-ar", "48000", "-f", "f32le", "-"], capture_output=True).stdout
x = np.frombuffer(pcm, np.float32).reshape(-1, 2)
SR = 48000
mono = np.abs(x).max(axis=1)


def onset(t, win=0.06):
    """First sample in [t-win, t+win] where the 1 ms envelope jumps above 50 % of the window peak."""
    i0, i1 = int((t - win) * SR), int((t + win) * SR)
    seg = mono[i0:i1]
    env = np.convolve(seg, np.ones(48) / 48, mode="same")
    pk = env.max()
    j = int(np.argmax(env > 0.5 * pk))
    return (i0 + j) / SR


hits = []
for t in (2.0, 6.0, 8.0, 18.0, 30.0, 34.0, 36.0):
    at = onset(t)
    hits.append({"t": t, "audio_onset_s": round(at, 4), "offset_ms": round((at - t) * 1000, 1),
                 "visual_frame": next(c["max_change_frame"] for c in cuts if c["t"] == t)})


def peak_db(t0, t1):
    seg = np.abs(x[int(t0 * SR):int(t1 * SR)])
    return round(float(20 * np.log10(max(float(seg.max()), 1e-9))), 1)


silences = {"S1 last 5 frames 1.917-2.000": peak_db(1.9175, 1.9995), "S5 last 5 frames 17.917-18.000": peak_db(17.9175, 17.9995),
            "tail 38.2-40.0": peak_db(38.2, 40.0)}
rms = []
for i in range(80):
    seg = x[int(i * 0.5 * SR):int((i + 1) * 0.5 * SR)]
    rms.append(round(10 * np.log10(max(float((seg ** 2).mean()), 1e-12)), 1))
ebu = run(["ffmpeg", "-nostats", "-i", src, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr
summ = ebu[ebu.rfind("Summary:"):]
pick = lambda key: summ.split(key)[1].split("\n")[0].strip() if key in summ else None
loud = {"integrated": pick("I:"), "lra": pick("LRA:"), "true_peak": pick("Peak:")}

flips = {"luma_29.95": round(float(mean_luma[round(29.95 * FPS)]), 1), "luma_30.10": round(float(mean_luma[round(30.10 * FPS)]), 1),
         "luma_33.95": round(float(mean_luma[round(33.95 * FPS)]), 1), "luma_34.00": round(float(mean_luma[round(34.0 * FPS)]), 1)}

print(json.dumps({"specs": specs, "cuts": cuts, "hits": hits, "silence_peaks_dbfs": silences, "loudness": loud,
                  "rms_per_half_second": rms, "palette_luma": flips, "frames": int(frames.shape[0])}, indent=1))
