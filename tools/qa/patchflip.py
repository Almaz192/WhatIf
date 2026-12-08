"""Z-fight / popping detector: whole PATCHES that flip brightness up-down (or down-up) over 3 frames.
Moving edges give thin lines of flips; popping surfaces give solid blobs. A pixel counts if it and its whole
(2r+1)^2 neighbourhood flip with |d| > thr. usage: patchflip.py video f0 f1 [--w 360] [--r 3] [--thr 10] [--map out.png]
prints frame, blob pixels (per mille of frame)."""
import subprocess, sys, numpy as np

a = sys.argv[1:]
def opt(name, d, cast=float):
    if name in a:
        i = a.index(name); v = cast(a[i + 1]); del a[i:i + 2]; return v
    return d
w = opt("--w", 360, int); r = opt("--r", 3, int); thr = opt("--thr", 10.0); out = opt("--map", None, str)
path, f0, f1 = a[0], int(a[1]), int(a[2])
h = w * 16 // 9
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"select=between(n\\,{f0}\\,{f1}),scale={w}:{h}", "-vsync", "0",
                      "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
n = len(raw) // (w * h)
fr = np.frombuffer(raw[: n * w * h], np.uint8).reshape(n, h, w).astype(np.float32)
acc = np.zeros((h, w), np.float32)
for k in range(1, n - 1):
    d1 = fr[k] - fr[k - 1]; d2 = fr[k + 1] - fr[k]
    m = (d1 * d2 < 0) & (np.abs(d1) > thr) & (np.abs(d2) > thr)
    e = m.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            e[r:h - r, r:w - r] &= m[r + dy:h - r + dy, r + dx:w - r + dx]
    e[:r] = e[-r:] = False; e[:, :r] = e[:, -r:] = False
    acc += e
    print(f"{f0 + k}\t{e.mean() * 1000:.2f}")
if out:
    hm = np.clip(acc * 60, 0, 255).astype(np.uint8)
    mid = fr[n // 2].astype(np.uint8)
    rgb = np.stack([np.maximum(mid // 2, hm), mid // 2, mid // 2], -1)
    both = np.concatenate([np.stack([mid] * 3, -1), rgb], 1)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w * 2}x{h}", "-i", "-", out],
                   input=both.tobytes())
