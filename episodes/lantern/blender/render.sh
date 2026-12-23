#!/bin/sh
# resumable full render with two workers: sh render.sh   (frames already on disk are skipped)
cd "$(dirname "$0")"
F=../../../renders/lantern_frames
python3 film.py --render $F 01 03 05 07 09 11 13 15 17 19 21 23 25 27 29 > /tmp/lantern_a.log 2>&1 &
python3 film.py --render $F 02 04 06 08 10 12 14 16 18 20 22 24 26 28 30 > /tmp/lantern_b.log 2>&1 &
wait
ls $F/*.jpg | wc -l
