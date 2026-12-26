#!/bin/bash
# Render final repartido entre máquinas. Todo queda en $HIVE_WORK (por defecto <repo>/renders/hive, ignorado por git).
#   farm.sh setup                 instala Blender (bpy) y construye los decorados
#   farm.sh render 0|1 acto…      una mitad (fotogramas pares o impares) de cada acto; se salta los que ya existen
#   farm.sh check                 borra fotogramas ilegibles (cortados a medias) y cuenta los que hay
#   farm.sh post acto             color, subtítulos y MP4 del acto
H=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd); W=${HIVE_WORK:-$H/../../renders/hive}; mkdir -p "$W"; W=$(cd "$W" && pwd)
export HIVE_CACHE=${HIVE_CACHE:-$W/cache} DIFF=2 ADAPT=.02 THR=2; PY=${HIVE_PY:-$W/bl/bin/python}; cd "$H"
declare -A S=([1]=render [2]=life [3]=rule [4]="canopy mayor" [5]=climb [6]=room [7]=sos [8]=end) N=([1]=308 [2]=420 [3]=240 [4]=450 [5]=300 [6]=450 [7]=300 [8]=240)
case $1 in
setup)
  [ -x "$PY" ] || { python3 -m venv "$W/bl" && "$PY" -m pip install -q bpy==5.3.1 pillow; } || exit 1
  python3 -c 'import cv2, numpy, PIL' 2>/dev/null || python3 -m pip install -q opencv-python-headless numpy pillow || python3 -m pip install -q --break-system-packages opencv-python-headless numpy pillow
  command -v ffmpeg >/dev/null || (apt-get update -qq; apt-get install -y -qq ffmpeg)
  mkdir -p "$HIVE_CACHE"; b() { [ -s "$HIVE_CACHE/$2.blend" ] || "$PY" $1.py build > "$W/build_$1.log" 2>&1 || echo "FALLO $1"; }
  b render hive; b room room & b canopy canopy & b sos sos & wait; b end end & b climb branch & b rule wall & b life farm & wait; ls -la "$HIVE_CACHE"/*.blend ;;
render) k=$2; shift 2; for n; do for p in ${S[$n]}; do "$PY" $p.py seq "$W/v$n" 1080 10 $k ${N[$n]} 2 > "$W/v$n-$p$k.log" 2>&1 || echo "FALLO acto $n $p"; done; echo "hecho acto $n $(date +%T)"; done ;;
check) python3 - "$W" <<'P'
import glob, os, sys
from PIL import Image
for d in sorted(glob.glob(sys.argv[1] + '/v[1-8]')):
    n = 0
    for p in glob.glob(d + '/*.png'):
        try: Image.open(p).load(); n += 1
        except Exception: os.remove(p); print('borrado', p)
    print(os.path.basename(d), n)
P
;;
post) p=${S[$2]%% *}; [ $p = render ] || export PART=$p; python3 post.py seq "$W/v$2" "$W/acto$2.mp4" 0 ${N[$2]} ;;
esac
