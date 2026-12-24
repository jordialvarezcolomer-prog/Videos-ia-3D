#!/bin/sh
# resumable: run again until the frame count stops growing
cd "$(dirname "$0")"
F=../../../renders/bigmouth3_frames
A=""; B=""; i=1
while [ $i -le 37 ]; do n=$(printf %02d_ $i); if [ $((i % 2)) = 1 ]; then A="$A $n"; else B="$B $n"; fi; i=$((i+1)); done
xvfb-run -a -s "-screen 0 1280x1024x24" python3 film.py --render $F $A --budget 6900 > /tmp/bm3_a.log 2>&1 &
xvfb-run -a -s "-screen 0 1280x1024x24" python3 film.py --render $F $B --budget 6900 > /tmp/bm3_b.log 2>&1 &
wait
echo frames $(ls $F | grep -c 'jpg$')
tail -n1 /tmp/bm3_a.log /tmp/bm3_b.log
