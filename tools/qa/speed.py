"""per-frame image speed (px/frame at 1080 width) by phase correlation over the upper 2/3 of the frame, 4 tiles; prints
frame, max tile speed. usage: speed.py video f0 f1"""
import sys, subprocess, numpy as np
src, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); W, H = 540, 960
raw = subprocess.run(["ffmpeg","-v","error","-i",src,"-vf",f"select=between(n\,{a}\,{b}),scale={W}:{H}","-vsync","0","-f","rawvideo","-pix_fmt","gray","-"],capture_output=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
tiles = [(60, 380, 0, 270), (60, 380, 270, 540), (380, 700, 0, 270), (380, 700, 270, 540)]
wins = {t: np.outer(np.hanning(t[1]-t[0]), np.hanning(t[3]-t[2])) for t in tiles}
def pc(p, q, win):
    F = np.fft.fft2((p-p.mean())*win); G = np.fft.fft2((q-q.mean())*win); R = F.conj()*G; R /= np.abs(R)+1e-9; r = np.fft.ifft2(R).real
    i, j = np.unravel_index(r.argmax(), r.shape); h, w = r.shape
    return (j if j < w/2 else j-w), (i if i < h/2 else i-h)
for k in range(1, len(fr)):
    sp = []
    for t in tiles:
        dx, dy = pc(fr[k-1][t[0]:t[1], t[2]:t[3]], fr[k][t[0]:t[1], t[2]:t[3]], wins[t]); sp.append(2*np.hypot(dx, dy))
    print(a+k, f"{max(sp):.0f}", f"{np.median(sp):.0f}")
