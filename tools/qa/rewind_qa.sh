#!/bin/bash
# all picture checks of a finished file side by side.  bash tools/qa/rewind_qa.sh <video.mp4> <outdir>   (What If 14, 2172 frames)
V=$1; O=$2; HERE=$(cd "$(dirname "$0")" && pwd); G="$HERE/../../../Generations/tools/qa"; mkdir -p "$O"; source "$HERE/../env.sh"; P=()
for a in 0 440 880 1320 1760; do b=$((a+441)); [ $b -gt 2171 ] && b=2171
  python "$HERE/patchflip.py" "$V" $a $b > "$O/flip_$a.txt" 2>&1 & P+=($!)
  python "$HERE/speed.py" "$V" $a $b > "$O/speed_$a.txt" 2>&1 & P+=($!)
done
python "$G/cut_glitch.py" "$V" > "$O/cut_glitch.txt" 2>&1 & P+=($!)
ffmpeg -v error -i "$V" -vf "scale=270:-1,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-" -f null - 2>/dev/null | grep -o "YAVG=.*" | cut -d= -f2 > "$O/yavg.txt" & P+=($!)
wait "${P[@]}"
echo "== cut_glitch"; tail -12 "$O/cut_glitch.txt"
echo "== patchflip, worst frames (per mille)"; cat "$O"/flip_*.txt | grep -E "^ *[0-9]+[[:space:]]" | sort -k2 -nr | head -14 | tr '\n' ';'; echo
echo "== speed over 8 px/frame (median of tiles)"; cat "$O"/speed_*.txt | awk '$3>8{print $1":"$3}' | tr '\n' ' '; echo
echo "== brightness"; awk '{s+=$1; if($1<45) d=d" "NR-1; if($1>205) l=l" "NR-1} END{print "mean",s/NR,"| dark:",d,"| burnt:",l}' "$O/yavg.txt" | cut -c1-400
