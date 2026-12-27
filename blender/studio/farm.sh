#!/bin/bash
# One command line for any episode, on one machine or shared between several cloud sessions. Work goes to $WORK (default <repo>/renders/<episode>, ignored by git).
#   farm.sh setup                                    Blender 5.3.1 (bpy), whisper, opencv, ffmpeg
#   farm.sh plan   <episode> <voice.mp3> <script.txt>   cuts and word times from the narration
#   farm.sh build  <episode>                         the sets → .blend
#   farm.sh motion <episode>                         whole film small (360 px, 15 fps) to check acting and cameras: $WORK/motion.mp4
#   farm.sh final  <episode> <first> <last>          1080x1920 frames of a tranche, two processes, resumable (whole shots: end on a cut)
#   farm.sh status <episode>                         deletes half-written frames, counts the good ones, lists what is missing
# <episode> is the .py file without the extension (in blender/studio or a path)
H=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); R=$H/../../renders; mkdir -p "$R/tools"; R=$(cd "$R" && pwd); BL=${BLPY:-$R/tools/bl/bin/python}; WH=${WHPY:-$R/tools/wh/bin/python}
c=$1; e=$2; n=$(basename "${e:-x}" .py); [ -f "$H/$n.py" ] && f=$H/$n.py || f=$(realpath "${e%.py}.py" 2>/dev/null); W=${WORK:-$R/$n}
export PLAN=$W/plan.json HIVE_CACHE=${HIVE_CACHE:-$W/cache} PYTHONPATH=$H:$PYTHONPATH; [ -n "$e" ] && mkdir -p "$W" "$HIVE_CACHE"
case $c in
setup) [ -x "$BL" ] || { python3 -m venv "$R/tools/bl" && "$BL" -m pip install -q bpy==5.3.1 pillow; } & [ -x "$WH" ] || { python3 -m venv "$R/tools/wh" && "$WH" -m pip install -q faster-whisper; } & wait
  python3 -c 'import cv2, numpy, PIL' 2>/dev/null || python3 -m pip install -q opencv-python-headless numpy pillow || python3 -m pip install -q --break-system-packages opencv-python-headless numpy pillow
  command -v ffmpeg >/dev/null || (apt-get update -qq; apt-get install -y -qq ffmpeg); "$BL" -c 'import bpy; print("bpy", bpy.app.version_string)'; "$WH" -c 'import faster_whisper; print("whisper ok")' ;;
plan) "$WH" "$H/narration.py" "$3" "$4" "$W" ${5:-small.en} ;;
build) "$BL" "$f" build 2>&1 | tail -3 ;;
motion) N=$(python3 -c "import json; print(json.load(open('$PLAN'))['frames'])"); export THR=1; for k in 0 2 4 6; do "$BL" "$f" seq "$W/motion" 360 3 $k $N 8 > "$W/motion$k.log" 2>&1 & done; wait
  ffmpeg -y -v error -framerate 15 -pattern_type glob -i "$W/motion/*.png" -c:v libx264 -crf 20 -pix_fmt yuv420p "$W/motion.mp4"; ls "$W/motion" | wc -l ;;
final) export DIFF=2 ADAPT=.02 THR=2; for k in 0 1; do "$BL" "$f" seq "$W/frames" 1080 10 $(($3+k)) $4 2 > "$W/final$3-$k.log" 2>&1 & done; wait; echo "tranche $3-$4 finished $(date +%T)" ;;
status) python3 - "$W" <<'P'
import glob, json, os, sys
from PIL import Image
W = sys.argv[1]; n = json.load(open(W + '/plan.json'))['frames']; ok = set()
for p in glob.glob(W + '/frames/*.png'):
    try: Image.open(p).load(); ok.add(int(os.path.basename(p)[:4]))
    except Exception:
        if __import__('time').time() - os.path.getmtime(p) > 120: os.remove(p); print('deleted', p)
miss = [k for k in range(n) if k not in ok]; print(len(ok), 'of', n, 'frames; missing', len(miss), miss[:12])
P
;;
*) sed -n 2,10p "$0" ;;
esac
