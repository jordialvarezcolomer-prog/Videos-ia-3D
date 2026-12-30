# Videos-ia-3D: instrucciones para Claude

Proyecto: una biblioteca de animación 3D (Three.js) más un **cerebro local** que convierte cualquier idea en un vídeo vertical con el estilo de las referencias (personajes de bloques tipo juguete, cámara medida y captions palabra a palabra).

## Calidad colmena (Blender)
Si pide la calidad del vídeo de la colmena, máxima calidad, o manda una **narración** para un vídeo nuevo, usa la skill **video-blender** (`.claude/skills/video-blender/SKILL.md`) y lee `docs/BLENDER-VIDEO.md`. Para que asombre, o si es una pieza cinematográfica o inmobiliaria, lee también `docs/CINE.md`. El aprendizaje es **acumulativo**: cada comentario del usuario se guarda sin que lo pida y nada aprendido se borra. Primero la narración, luego los planos, al final el render. Los pasos de abajo son para los vídeos rápidos en Three.js.

## Cuando el usuario envía una IDEA (de cualquier tema)
> El proceso completo está guardado como la skill **Videos IA** (`.claude/skills/videos-ia/SKILL.md`): úsala siempre. Antes de combinar recursos, **mira el atlas visual** (`atlas/README.md` y las hojas `atlas/*.jpg`; se regenera con `npm run atlas`) y empieza por las recetas de `src/library/recipes.js`.

1. Lee `brain/STYLE.md` y `brain/MEMORY.md`. Las preferencias del usuario mandan.
2. Ejecuta `node tools/idea.mjs "<idea>"` para obtener el guion de beats inicial en `ideas/<slug>.beats.json`.
3. **Mejora el guion a mano**, porque el parser es heurístico:
   - quién habla (`who`) y a quién (`to`);
   - la `emotion` exacta de cada frase;
   - las `actions` en orden (run → kick…);
   - `talk: false` cuando el narrador describe a otro personaje;
   - `place` y `everyone`.
   Usa solo los ids listados en `brain/README.md`.
4. Si la idea necesita un set, prop, rol o clip que no existe, **añádelo a la biblioteca** con las reglas de `brain/README.md`, en la sección "Enseñar al cerebro un tema nuevo". Nunca lo resuelvas fuera de la biblioteca.
5. Ejecuta `node tools/idea.mjs ideas/<slug>.beats.json --sheet` y **mira la hoja de contactos**. Comprueba:
   - que cada cara sea legible;
   - que nada tape a los personajes;
   - que la acción se lea;
   - que no se repita el mismo plano dos veces seguidas.
   Corrige y repite.
6. Ejecuta `--render` para obtener el MP4 en `renders/`. Ejecuta `npm test` antes de hacer commit.
7. Apunta cualquier decisión nueva o comentario del usuario en `brain/MEMORY.md`.

## Mapa del código
- `src/core`: easing, springs, curvas Hermite C1.
- `src/rig`: personaje R6 y cara.
- `src/anim`: Animator (inercialización, gait, look-at) y FaceAnimator.
- `src/library`: clips, expresiones, presets de personaje y recetas (combinaciones probadas). **Es la fuente de verdad.**
- `atlas/`: biblioteca visual generada desde el código (hojas etiquetadas + `catalog.json`).
- `src/scene`: Stage, props, environments y textures (PBR procedural).
- `src/camera`: CameraRig (SHOT_TYPES, FRAMING), `moves.js` (los cinco movimientos y sus límites) y `scout.js` (corrige los planos donde no se ve la cara).
- `src/core/quality.js`: nitidez (resolución de texturas, sombras, niebla, exposición) y el perfil `classic` de «In this town».
- `src/scene/props_solid.js`: roturas reales, carteles con apoyo, texto en el suelo, copas, raíces e islas que cierran los decorados.
- `src/director`: ejecuta guiones (verbos de cast y de escena: fx, propSet, propThrow, propPath).
- `src/brain`: style, lexicon, themes, compiler.
- `tools`: build, render, idea, contact-sheet y `analysis/` (medición de vídeos con OpenCV).
- `blender/hive`: la colmena y todas sus piezas (casas, personajes, gigante, luz, movimiento, efectos).
- `blender/studio`: herramientas para vídeos nuevos en Blender: `narration.py` (voz → cortes), `scene.py` (luces, cámara, render), `example.py` (plantilla), `finish.py` (color, subtítulos, montaje, comprobaciones), `looks.json` (colores medidos), `refscan.py` (desmonta una referencia fotograma a fotograma), `tighten.py` (recorta pausas), `rephrase.py` (quita frases ya grabadas y recoloca las escenas), `moves.py` (biblioteca de movimientos aprobados: gancho de cuatro vistas), `sounds.py` (efectos de sonido) y `farm.sh`.
- `docs`: BLENDER-VIDEO (guía completa de la colmena), CINE (nivel cine: qué hace que asombre), GIROS (historias con giro), ANALYSIS (referencias), MOTION (matemática del movimiento), LIBRARY (catálogo).

## Comandos
- `npm run build`: genera `dist/index.html`, la demo de un solo archivo con el panel del cerebro.
- `npm test`: tests de movimiento (continuidad C1, jerk PRO frente a LEGACY) y del cerebro (fidelidad a la biblioteca y al estilo).
- `node tools/render.mjs <sceneId|scene.json> [--legacy]`: genera el MP4 de forma determinista a 30 fps, 1080×1920, CRF 14. `--draft` hace una prueba rápida.
