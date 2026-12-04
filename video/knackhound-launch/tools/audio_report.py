"""Per-0.5 s RMS, loudness and silence report for a WAV/MP4. Usage: python3 tools/audio_report.py <file>"""
import subprocess, sys, numpy as np
f = sys.argv[1]
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", "48000", "-f", "f32le", "-"], capture_output=True).stdout
x = np.frombuffer(raw, dtype=np.float32); sr = 48000; n = sr // 2
r = [20 * np.log10(np.sqrt(np.mean(x[i:i + n] ** 2)) + 1e-9) for i in range(0, len(x) - n + 1, n)]
print("RMS per 0.5 s (dBFS):")
print(" ".join(f"{i*0.5:.1f}:{v:.1f}" for i, v in enumerate(r)))
def win(a, b):
    s = x[int(a * sr):int(b * sr)]
    return 20 * np.log10(np.max(np.abs(s)) + 1e-12)
for a, b in [(1.917, 2.0), (17.917, 18.0), (35.52, 35.98), (38.2, 40.0)]:
    print(f"peak {a:.3f}-{b:.3f}: {win(a, b):.1f} dBFS")
out = subprocess.run(["ffmpeg", "-hide_banner", "-i", f, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
print("\n".join(l for l in out.splitlines()[-12:] if l.strip()))
