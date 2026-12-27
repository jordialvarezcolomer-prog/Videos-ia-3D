# Colmena en Blender (Cycles)

Reproduce los primeros 10,27 s de la referencia de la colmena con geometría, materiales y cámaras hechos a medida.

- `kit.py`: constructor de mallas y materiales de nodos (corteza, musgo, tablones, vidriera, agua, niebla).
- `assets.py`: casas, linterna, insectos y personajes de bloques.
- `hive.py`: tronco, terrazas, pueblo, ramas, puentes, cascadas.
- `street.py`: plaza de tablones de la toma 5 (posiciones trianguladas de la referencia).
- `shots.py`: cámaras, luces y animación de cada toma. `aim()` coloca un punto del mundo en una posición exacta del encuadre.
- `render.py`: `build`, `still`, `seq`.
- `motion.py`: actuación de los personajes (andar con pies clavados, reposo, escalada, IK de manos y pies).
- `hands.py`: brazos, dedos, tijeras y agarres del gigante.
- `fx.py`: mariposas, pétalos, motas, haces de luz y contraluz.
- `post.py`: color por toma (`fit` lo ajusta a los fotogramas de referencia y lo guarda en `grade.json`), brillo, subtítulos (`words.json`, `caption.ttf` = Outfit ExtraBold, licencia OFL) y codificación.

```bash
python3 -m venv .venv-blender && .venv-blender/bin/pip install bpy pillow
```
```bash
export HIVE_CACHE=/tmp/hive_cache; .venv-blender/bin/python blender/hive/render.py build
```
```bash
.venv-blender/bin/python blender/hive/render.py seq /tmp/hive_frames 864 6 0 308 1
```
```bash
python3 blender/hive/post.py seq /tmp/hive_frames hive-ref.mp4 0 308
```

`post.py` usa el Python del sistema con `opencv-python`, `numpy` y `pillow`. Cada fotograma tarda unos 20 s en 4 núcleos; `seq` se salta los que ya existen, así que se puede cortar y reanudar.

Para repartir el render final entre varias máquinas: `farm.sh setup`, `farm.sh render 0|1 acto…` (una mitad cada proceso, reanudable), `farm.sh check` y `farm.sh post acto`. Una copia nueva del repositorio da la misma imagen, píxel a píxel.

## Para hacer un vídeo nuevo con esta calidad
El proceso está en `.claude/skills/video-blender/SKILL.md`, los valores en `docs/BLENDER-VIDEO.md` y las herramientas genéricas en `blender/studio/`. `voice_words.json` (palabras oídas en la grabación) y `voice_plan.json` (cortes de la v3) guardan los tiempos del montaje con voz.
