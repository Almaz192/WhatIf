"""What If 14: rendered parts + the mix -> the full file and the phone file.
python tools/qa/rewind_join.py <tag, e.g. draft1> <parts dir> [<dir of newer parts> ...]     (after tools/env.sh)
A part is p_<first frame>.mp4; where parts overlap, the later folder wins. Every frame 0..2171 must be covered."""
import glob, os, re, subprocess, sys
TOTAL, HERE = 2172, os.path.dirname(os.path.abspath(__file__)); V = os.path.join(HERE, "..", "..", "videos", "14-rewind-life"); O = os.path.join(V, "out"); os.makedirs(O, exist_ok=True)
tag, dirs = sys.argv[1], sys.argv[2:]; own = [None] * TOTAL
def count(p): return int(re.sub(r"\D", "", subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", p], capture_output=True, text=True).stdout))
for d in dirs:
    for p in glob.glob(os.path.join(d, "p_*.mp4")):
        a = int(re.search(r"p_(\d+)\.mp4", p).group(1))
        for k in range(count(p)): own[a + k] = (p, a)
assert all(own), f"frame {own.index(None)} is missing"
runs, i = [], 0
while i < TOTAL:
    j = i
    while j < TOTAL and own[j] == own[i]: j += 1
    runs.append((own[i][0], i - own[i][1], j - own[i][1])); i = j
inp, flt = [], []
for n, (p, a, b) in enumerate(runs): inp += ["-i", p]; flt.append(f"[{n}:v]trim=start_frame={a}:end_frame={b},setpts=PTS-STARTPTS[v{n}]")
flt.append("".join(f"[v{n}]" for n in range(len(runs))) + f"concat=n={len(runs)}:v=1:a=0,scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,fps=30[v]")
T = "-pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart".split()
F, P = os.path.join(O, f"WhatIf14_RewindLife_{tag}.mp4"), os.path.join(O, f"whatif14_{tag}_phone.mp4")
subprocess.run(["ffmpeg", "-y", "-v", "error", *inp, "-i", os.path.join(V, "audio", "mix.wav"), "-filter_complex", ";".join(flt), "-map", "[v]", "-map", f"{len(runs)}:a", "-c:v", "libx264", "-preset", "medium", "-crf", "16", *T, "-c:a", "aac", "-b:a", "256k", F], check=True)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", F, "-vf", "scale=720:1280:flags=lanczos", "-c:v", "libx264", "-preset", "medium", "-b:v", "2050k", "-maxrate", "3500k", "-bufsize", "6000k", *T, "-c:a", "aac", "-b:a", "176k", P], check=True)
for x in (F, P): print(os.path.basename(x), count(x), "frames", round(os.path.getsize(x) / 1e6, 1), "MB")
print(" | ".join(l.strip() for l in subprocess.run(["ffmpeg", "-v", "info", "-i", P, "-af", "ebur128=peak=true", "-vn", "-f", "null", "-"], capture_output=True, text=True).stderr.splitlines()[-14:] if "I:" in l or "Peak:" in l or "LRA:" in l), "|", len(runs), "pieces")
