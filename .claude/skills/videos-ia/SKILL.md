---
name: videos-ia
description: "Videos IA — convierte cualquier idea (de cualquier tema: fútbol, granja, ciudad, colegio, espacio…) en un vídeo vertical 9:16 con el estilo VALIDADO de los vídeos de referencia del proyecto: personajes 3D de bloques tipo juguete, cámara con la gramática medida, expresiones, colores, texturas y subtítulos palabra a palabra. Úsala siempre que el usuario envíe una idea, un guion o una historia para convertir en vídeo, pida rehacer o corregir un vídeo del proyecto, o pida añadir a la biblioteca un personaje, prop, set, movimiento o receta nueva."
---

> **¿Máxima calidad o una narración nueva?** Usa la skill `video-blender` (Blender, calidad de la colmena). Esta es para vídeos rápidos en Three.js.
> **¿Hay que inventar la historia?** Lee `docs/GIROS.md`.


# Videos IA

Proceso completo y repetible para crear vídeos con este proyecto. **Objetivo: fidelidad del 100 % a los vídeos de referencia** (`docs/ANALYSIS.md`): mismo lenguaje visual y mismo ritmo, con un movimiento más suave que el de las referencias. El tema de la idea solo cambia el decorado, los roles y los props; **nunca cambia el estilo**.

## Reglas que no se negocian

1. **La biblioteca es la única fuente.** Solo se usan los ids que existen en `src/library` (clips, expresiones, personajes, recetas), `src/scene` (props, sets, texturas, luces) y `src/camera` (planos y encuadres). Si algo no existe, se **añade a la biblioteca** (ver el paso 4), nunca se improvisa en el guion.
2. **El estilo validado manda**, por este orden:
   1. `brain/MEMORY.md`: las preferencias del usuario están por encima de todo.
   2. `brain/STYLE.md` y `src/brain/style.js`: las reglas medidas.
   3. `docs/ANALYSIS.md`: las referencias.

   No se cambia ningún valor medido (ritmo, mezcla de planos, paleta, captions) sin que el usuario lo pida.
3. **Antes de combinar, mira.** Abre con Read las hojas del atlas visual (`atlas/*.jpg`) del recurso que vas a usar y comprueba en ellas cómo se ve de verdad.
4. **Revisión fotograma a fotograma**: no se entrega nada sin haber mirado la hoja de contactos y los fotogramas clave del MP4.
5. **No se inventa nada de las referencias.** Si algo no se pudo analizar (por ejemplo, los enlaces de TikTok o el artifact inaccesible), se dice.

## El estilo de las referencias, en resumen (medido)

| Aspecto | Regla |
|---|---|
| Formato | 9:16, 1080×1920 (dibujado al doble), 30 fps; vídeos de 8 a 20 s por idea |
| Ritmo | cada plano dura **1,0–1,5 s**; se habla desde 0,25 s; unas 2,7 palabras/s |
| Cámara | **un movimiento lineal por plano, del 5 al 12 % del encuadre**: `dollyIn`, `pullOut`, `truck`, `pedestal`, `follow`, nunca el mismo dos veces seguidas; sin zoom, temblor ni inclinación. `planMoves` y el explorador de cámara lo aplican solos (`brain/STYLE.md` §3) |
| Cara siempre legible | el azimut es relativo, \|az\| ≤ 0,55, del lado al que mira quien habla; nunca la nuca; plano y contraplano sin repetir el mismo plano seguido |
| Personajes | R6 de bloques (torso 2×2×1, extremidades 1×2×1, cabeza ≈1,25); como máximo 3 colores saturados más la piel; roles nuevos con `variant()` |
| Cara | ojos ovalados negros con brillo, cejas gruesas, boca granate y rubor en la alegría o el cariño |
| Color | primarios `#e94b3c #2d63c8 #f3c623 #3fae5a #d457b8 #f27b3d #7b4fd6 #34bfae`; los personajes son siempre lo más saturado del plano |
| Luz | `sunny`, `goldenHour`, `softIndoor`, `warmInterior` o `nightGlow`, según el ánimo |
| Texturas | PBR sutil que nunca cambia el color base: plastic en piel y props, fabric/knit en la ropa, el material real en los sets |
| Subtítulos | una palabra cada vez, amarillo `#ffe14a` con contorno negro, al 72 % de la altura, pop `backOut(2.2)` en 0,15 s, énfasis en ≤40 % de las palabras |
| Movimiento | solo clips de la biblioteca más el gait procedural; anticipación → acción → overshoot; nunca claves lineales ni poses congeladas |

## Flujo con voz del usuario (preferido)
1. **Acordar la idea.** Propón 3–5 ideas que encajen con los sets de la biblioteca (o que se puedan añadir) y espera a que el usuario elija.
2. **Entregar el guion para el generador de voz**, en inglés salvo que se pida otro idioma, con esta estructura:
   - contexto ("You have no previous context…");
   - la tarea;
   - la voz (acento, timbre, calidad de estudio sin reverb ni música);
   - el ritmo (palabras por minuto, sin pausas);
   - la paleta de colores de voz (cheerful narrator, crisp announcer, deadpan, confiding, excited commentator, urgent, warm/wry);
   - la pronunciación;
   - los bloques de archivos (01_HOOK…);
   - la historia en 3 líneas;
   - las líneas numeradas `N. [color; dirección] [duración s] texto`, con escenas de 1–1,5 s; solo las cifras clave van más lentas.
   - **Siempre empieza por "In this town, …"**: es la fórmula de apertura del usuario en todos sus vídeos (`In this town, <regla rara del mundo>`), sea cual sea el tema. La línea 1 es "In this town," y la 2 dice la regla.
   - **Narrador rápido:** pide ~200 ppm ("fast, energetic, every word clear", ~0,2 s entre líneas), no 150.
   - **Siempre largo (el usuario quiere vídeos largos):** apunta a **110–130 s**, es decir **≥380 palabras** (unas 105–115 líneas de 3–4 palabras). Antes se decía ≥80 s.
   - (Antiguo, para referencia) ≥80 s reales. La voz del usuario va a ≈3,3 palabras/s, así que hacen falta **≥260 palabras** (unas 74 líneas de 3–4 palabras). Pide unas 150 ppm "not rushed" y "at least 75 seconds". Cuenta las palabras antes de entregar.
3. **El usuario genera la voz** y la sube.
4. **Render sincronizado con el audio real** (ejemplo completo: `episodes/in-this-town/`):
   - descomprime el audio en el scratchpad, une los archivos **originales a 48 kHz** en el orden de los bloques (01_HOOK…) y guárdalo sin pérdida como `episodes/<nombre>/voice.flac`. Las copias a 16 kHz solo sirven para alinear: si se usan como máster, la voz suena "rara";
   - alinea el texto conocido con el audio (alineación forzada con pocketsphinx, que trae su modelo; Hugging Face está bloqueado por el proxy). El resultado va en `episodes/<nombre>/align.json`: `{duration, words:[{line, w, t, end}]}`; añade al diccionario las palabras raras;
   - escribe `episodes/<nombre>/episode.mjs`: un **segmento por set** (una escena de la biblioteca cada uno), un plano por línea que corta en la primera palabra (`c.shot(n, …)`) y acciones relativas a la línea (`c.at(n, dt, …)`). Los personajes que aparecen más tarde entran con `c.enter(n, dt, …)` (ocultos hasta entonces, para no llenar planos anteriores);
   - `node tools/episode.mjs episodes/<nombre>/episode.mjs --sheet`: una hoja por segmento con un fotograma por línea. Revísalas todas y repite hasta que todo se lea;
   - añade `export const MUSIC = { duration, sections: [{ t, mood }] }`, con moods playful, playful2, night, tension, cliff o hit, según el tono de cada tramo. **Siempre hay música**, baja (`--music-db -11`) y con ducking bajo la voz;
   - los exteriores son **gigantes** y llenos de detalle, como en las referencias. Los árboles y las farolas que tapan al sujeto se ocultan solos; las casas no, así que mueve la cámara;
   - `--render`: renderiza los segmentos, los une y mezcla la voz y la música en `renders/<nombre>.mp4` (`--mix-only` rehace solo el audio). Los cortes de segmento caen en la rejilla de 30 fps para que no haya deriva.

## Proceso (siempre en este orden)

### 0. Preparar
```bash
npm install
```
```bash
npm run build
```
Si `atlas/` no existe o la biblioteca cambió, regenera el atlas:
```bash
npm run atlas
```

### 1. Leer el contexto
- Lee `brain/MEMORY.md` y `brain/STYLE.md`.
- Lee `atlas/README.md`: tiene el índice de hojas, las reglas de combinación y las recetas en JSON.

### 2. Generar el guion inicial
```bash
node tools/idea.mjs "<idea del usuario>"
```
Esto escribe `ideas/<slug>.beats.json` y el informe correspondiente. El parser es heurístico, así que el guion siempre se revisa a mano.

### 3. Mejorar el guion a mano, mirando el atlas
Abre con Read las hojas que vas a usar. Lo mínimo es:
- `atlas/environments.jpg`: el set y su mapa de spots;
- `atlas/characters.jpg`;
- `atlas/expressions.jpg`;
- la hoja `atlas/motions_*.jpg` de cada clip;
- `atlas/recipes.jpg`.

Después, en el `.beats.json`:
- **Quién habla y a quién**: `who` y `to`. Usa `talk: false` cuando el narrador describe a otro personaje.
- **La emoción exacta** de cada frase: un id de `expressions.jpg`.
- **Las acciones en orden**, por ejemplo run → kick. Empieza por una **receta** (`src/library/recipes.js`) si alguna encaja: `greetWave`, `walkAndWave`, `shockReaction`, `pointAndLook`, `dialogueBeat`, `laughTogether`, `celebrate`, `sadBeat`, `runUpKick`, `plantSeed`, `thinkShrug` o `fleePanic`. Para los primeros 4–5 segundos: `hookFourViews`.
- **El sitio**: `place`, a partir de los spots del mapa del escenario. Indica también `everyone`.
- **El verbo correcto** de cada clip:
  - los gestos son `overlay` y se suman al cuerpo;
  - el resto se reproduce con `play`;
  - para desplazarse se usa `moveTo` con `style` walk, run o sneak.
  `atlas/catalog.json` dice qué verbo lleva cada clip.

Reglas de combinación comprobadas en el atlas:
- Un solo `play` a la vez; los `overlay` se apilan encima.
- `kick` va siempre seguido de un `propThrow` del balón a +0,30 s.
- `crashZoom` dura 0,7 s y siempre se corta a otro plano.
- Un brazo levantado (wave, cheer, pointUp) necesita encuadre `full`.
- Con hierba alta, `el` ≥ −0,15.
- Nunca una cámara `follow` delante de alguien que corre.

### 4. Si falta algo, añadirlo a la biblioteca
Sigue `brain/README.md`, sección "Enseñar al cerebro un tema nuevo":
- **Set**: en `src/scene/environments.js`, con `spots`.
- **Prop**: en `src/scene/props.js`, usando `toonMat` con `surface` y un `rng` determinista.
- **Rol**: en `src/brain/themes.js`, con `variant()` y la paleta.
- **Clip**: en `src/library/motions.js`, con poses clave, una curva por acción y su `description`.
- **Receta**: en `src/library/recipes.js`.

Después:
```bash
npm run atlas
```
Mira la hoja nueva. Si no se lee bien, corrige y repite.

### 5. Hoja de contactos y revisión
```bash
node tools/idea.mjs ideas/<slug>.beats.json --sheet
```
Abre `renders/<id>_sheet.jpg` y comprueba, plano a plano, que:
- cada cara es legible, sin nucas ni perfiles cerrados;
- nada tapa a los personajes;
- la acción se lee entera: la mano, el balón, los pies;
- no hay dos planos iguales seguidos;
- la duración de plano y los cinco movimientos alternados cumplen la tabla de arriba;
- los colores, la luz y las texturas son los de la paleta y el set.

Si algo falla, corrige el guion (o la biblioteca) y repite.

### 6. Render y verificación fotograma a fotograma
```bash
node tools/idea.mjs ideas/<slug>.beats.json --render
```
Saca una tira de los momentos clave y revísala:
```bash
ffmpeg -ss <t> -t 1.6 -i renders/<id>.mp4 -vf "fps=7.5,scale=192:341,tile=6x2" -frames:v 1 <scratch>/tira.jpg
```
Comprueba sobre todo los contactos (el pie con el balón, las manos), las transiciones y los cortes.

### 7. Cerrar
```bash
npm test
npm run audit
```
`npm run audit` revisa cada set y tiene que dar 0 en todo: solapes entre objetos, cuerdas que atraviesan sólidos, muebles flotando y z-fighting. Si añades props a un set, vuelve a pasarlo.
Tiene que pasar todo:
- continuidad C1 y jerk;
- fidelidad del cerebro;
- recetas y cobertura del atlas.

Después:
- Apunta en `brain/MEMORY.md`, con fecha, cada decisión nueva o comentario del usuario.
- Envía el MP4 al usuario y, si ayuda, también la hoja de contactos.
- Haz commit en la rama de trabajo, sin PR salvo que el usuario lo pida.

## Estándar de producción (para todos los vídeos NUEVOS, se aplica solo)
Detalle y cifras en `brain/MEMORY.md`, sección "Estándar de producción para los PRÓXIMOS vídeos". En resumen, antes de entregar cualquier vídeo nuevo:
1. **Música claramente presente**: empieza en −12/−14 dB bajo la voz (más alta que la v5), efectos equilibrados, voz siempre inteligible.
2. **Luz cinematográfica**: sol potente con sombras nítidas, contraste y profundidad; nada plano ni apagado, interiores incluidos.
3. **Texturas prémium**: PBR con detalle en árboles, vegetación, fachadas, suelos y materiales; sin acabados plásticos genéricos. Mira una captura de cerca antes de renderizar.
4. **Retención**: hook de impacto en los 2 primeros segundos, con **un punto de vista distinto en cada trozo de la primera frase** (receta `hookFourViews`; repetir la misma acción más cerca «no retiene») y sin incisos en esa frase, un momento de sorpresa visual cada pocos segundos, cámara con intención y profundidad. Iniciativa creativa sin que el usuario lo pida.
Si algo choca con una orden concreta del usuario en el mismo encargo, manda la orden concreta.

## Calidad visual y sonora (obligatoria)
- Exteriores con `lens: 'epic'` (FOV de 65–72°), FogExp2 #cbe5ff (0,004), horizonte de rascacielos, colinas, nubes en tres capas, pájaros y polen.
- Luz de tres puntos: sol #fff4e0 a 2,4 con sombras de 2048; hemisférica #87ceeb / #4a5568 a 0,85; IBL del cielo. Sin luz ambiente plana.
- Materiales PBR procedurales: ladrillo y estuco en fachadas, hormigón en aceras, asfalto granuloso, madera con vetas, `GLASS()` en ventanas y `METAL()` en piezas metálicas.
- Subtítulos de `CAPTION_STYLE`: contorno de 6 px, sombra, blanco en las palabras inactivas y #FFD600 a ×1,08 en la activa.
- Música: la canción fija del usuario (`MUSIC_FILE` del episodio, p. ej. `episodes/in-this-town/music.mp3`), en bucle desde 0 s, corte seco al final, a −18 dB respecto a la voz. No se sintetiza otra. Si el episodio no tiene `MUSIC_FILE`, `tools/audio/score.py` hace de alternativa.
- Cámara tranquila: 1 de cada 3 planos se mueve (dolly ≤ 7 %), el resto fijo o con paneo lateral lento. Lente exterior de 68° con la cámara más lejos (`LENS_SCALE`). En exteriores, los `wide` alternan vista general y contrapicado de 17°–25°.
- Objetos secundarios flotando con vida propia (seno desfasado + giro lento en 3 ejes, esfera reservada: cero colisiones).

## Mapa rápido
- `src/library`: clips, expresiones, personajes y **recetas**.
- `src/scene`: sets, props, texturas y luces.
- `src/camera`: planos y encuadres.
- `src/director`: verbos.
- `src/brain`: estilo, léxico, temas y compilador.
- `tools/`:
  - `idea.mjs`: idea → guion → escena → hoja de contactos / MP4;
  - `atlas.mjs`: atlas visual;
  - `contact-sheet.mjs`;
  - `render.mjs`.
- `atlas/`: hojas visuales, `catalog.json` (id → hoja, fila, verbo y duración) y `README.md`.


## Equipos, países y torneos (Sky League)
- Para ideas con **equipos o países** usa `src/library/kits.js` (colores reales, dorsal, portero, árbitro) y los escenarios `sky*` (`src/scene/skyleague.js`). El hook es el entorno `skyIsland` (v5): UNA isla elíptica con roca marrón profunda (`skyrock.js`), nubes 3D, un estadio en pista con los 32 campos-país y su bandera (`skystadium.js`) y la ciudad con calles, edificios, coches y peatones (`skytown.js`); los balones que salieron caen en bucle por fuera del borde. Reglas completas en `brain/STYLE.md` §10. Ningún balón se queda quieto en el aire (`floatBall`). Nombres: país + mote del equipo; jugadores solo con dorsal (no personas reales, salvo que el usuario los pida).
- **Audio del usuario en bloques** (un archivo por bloque del guion): `python3 tools/audio/align.py episodes/<n>/script.md episodes/<n>/align.json <audios en orden>` y `ffmpeg concat` de los originales a 48 kHz para `voice.flac`. Si el narrador va rápido las líneas < 0,6 s comparten plano.
- **Hook de escala**: varios planos de 1,0–1,5 s cada vez más cerca (`pullOut` → `truck` → `dollyIn`) sobre el mismo decorado, sin una toma larga de acercamiento.
- Gags de "fuera = cae": receta `ballFallsOffEdge` (patada + `propThrow` + `propPath` por el borde z > 36) y `ballComesBack`.

## Subtítulos (regla general, `brain/STYLE.md` §8)
Estilo **pop1**: UNA palabra en minúsculas, Baloo 2 ExtraBold amarillo-lima `#F4EE1C` con contorno negro y sombra dura, al 70 % de la altura, con un pop suave de 0,24 s. Pon `captionStyle: 'pop1'` en cada escena (el compilador y los episodios ya lo hacen).
