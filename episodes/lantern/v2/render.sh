#!/bin/sh
# resumable full render with two workers: sh render.sh   (frames already on disk are skipped)
cd "$(dirname "$0")"
F=../../../renders/bigmouth2_frames
A="01 03 05 07 09 11 13 15 17 19 21 23 25 27 29"
B="02 04 06 08 10 12 14 16 18 20 22 24 26 28 30"
xvfb-run -a -s "-screen 0 1280x1024x24" python3 film.py --render $F $A --budget 6900 > /tmp/bm2_a.log 2>&1 &
xvfb-run -a -s "-screen 0 1280x1024x24" python3 film.py --render $F $B --budget 6900 > /tmp/bm2_b.log 2>&1 &
wait
echo frames $(ls $F | grep -c 'jpg$')
tail -n1 /tmp/bm2_a.log /tmp/bm2_b.log
