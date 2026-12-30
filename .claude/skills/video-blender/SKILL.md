---
name: video-blender
description: "Vídeo Blender — crea un vídeo vertical 9:16 con la calidad de la colmena (hive-completo-v3-voz.mp4): Blender/Cycles, decorados tipo juguete con mucho detalle, luz cálida, personajes que caminan y agarran de verdad, mariposas, subtítulos palabra a palabra, voz del usuario y música. Úsala cuando el usuario dé una idea, un guion o una narración nueva y quiera «la misma calidad que la colmena», «máxima calidad» o «como el último vídeo», cuando pida imitar un vídeo de referencia, cuando pida una pieza cinematográfica, inmobiliaria o «al siguiente nivel», o cuando haya que retocar la colmena. Incluye el flujo que empieza por la narración y el reparto del render en varias sesiones."
---

# Vídeo Blender (calidad colmena)

Es la forma de trabajar aprobada por el usuario («perfecto», 2026-12-27). Los valores, materiales, luces, cámaras y errores ya resueltos están en **`docs/BLENDER-VIDEO.md`: léelo entero antes de construir nada**. Las preferencias de `brain/MEMORY.md` mandan sobre todo lo demás. Para que una pieza **asombre** (gancho, cámara, ritmo, ideas, vídeos inmobiliarios) lee también **`docs/CINE.md`**, y para el giro, `docs/GIROS.md`.

La skill `videos-ia` (Three.js) sirve para vídeos rápidos; esta, para los de máxima calidad. Si el usuario no dice cuál, y pide calidad, es esta.

## Reglas que no se negocian
1. **Primero la narración, después los planos, al final el render.** No se renderiza nada definitivo sin la voz (o sin que el usuario diga que va sin voz): los cortes salen de sus palabras.
2. **Nadie se desliza.** Todo personaje se mueve con `motion.py`; lo que se sujeta se agarra con la mano.
3. **Nada tapa una cara**: ni el subtítulo, ni un objeto, ni una mariposa. Nada importante queda cortado por el borde.
4. **Cámara tranquila**: un solo movimiento suave por plano, sin zooms bruscos. Cortes secos.
5. **Si hay referencia, se copia, no se interpreta**: comparar lado a lado cada plano y decir las diferencias que queden. Lo que se copia es la técnica y la estética; los personajes de sagas o marcas no se dibujan.
6. **No se entrega nada sin mirarlo**: hoja de contactos, fotogramas a tamaño completo y el MP4 final, no solo el PNG.
7. **La voz, la música, los vídeos y los fotogramas no se suben a GitHub** (el repositorio es público) **ni la voz a ningún servicio externo.** Van en `renders/` (ignorado) y se entregan con `SendUserFile`.

## Aprendizaje acumulativo (encargo permanente del usuario, 2026-12-29)
El usuario no quiere repetir instrucciones. En **cada** producción, sin que lo pida:
1. **Al empezar**: leer `brain/MEMORY.md`, `docs/BLENDER-VIDEO.md`, `docs/CINE.md` y `docs/GIROS.md`, y aplicarlo todo.
2. **Con cada comentario suyo**: apuntarlo en `brain/MEMORY.md` con sus palabras y la causa del fallo, no solo el arreglo.
3. **Al aprobar un vídeo**: pasar lo que funcionó a la guía, y lo reutilizable (herramienta, sonido, montaje de luz, movimiento) a `blender/studio/`.
4. **Nunca borrar conocimiento**. Si algo nuevo lo contradice, se escribe la regla nueva con fecha y se dice cuál sustituye.
5. Commit y push de las notas. Sin historias sin publicar ni datos de clientes: el repositorio es público.

## Lo que ha aprobado y lo que ha rechazado
| Aprobado | Rechazado |
|---|---|
| Primera imagen de lejos, con todo a la vista y algo en marcha | Empezar con un detalle cortado |
| Acercarse hasta la cara, frenar y cortar al acabar la frase | Cortar a mitad de frase o con la cámara en marcha |
| Segunda toma muy distinta y casi quieta | Dos tomas seguidas desde un ángulo parecido |
| La música de siempre, sin que tenga que pedirla | Entregar sin música |
| Detalle máximo, color cálido y saturado, verdes variados | Aligerar la calidad para ir más rápido |
| Pueblo que nace del cuerpo de la criatura, ordenado desde arriba | Pueblo puesto encima, «artificial» |
| Giro que cambia el significado de lo visto | Giro que solo revela dónde estaban |
| Decir las diferencias que quedan | Entregar algo sin estar seguro |
| Gancho con un punto de vista distinto en cada trozo de frase (2026-12-30) | La misma acción tres veces desde el mismo sitio: «no retiene» |
| Primera frase: lugar + hecho imposible, nada más | Incisos y coletillas en el gancho («cada domingo», «solo una») |
| Pausas de 0,2–0,3 s entre frases, 0,5 antes de un golpe | Silencios sin recortar |
| Hook vivido desde dentro, a la altura de los ojos | Vista general bonita y lejana como única apertura |

## Flujo

### 0. Preparar la máquina
```bash
blender/studio/farm.sh setup
```

### 1. Idea → guion
- Si hay vídeo de referencia, primero `python3 blender/studio/refscan.py video.mp4 salida` y mirar **todas** sus hojas.
- **Lee `docs/GIROS.md` antes de proponer ninguna idea.** Se diseña primero el giro (qué significaba de verdad la regla) y la pista que lo prepara; después, el resto hacia atrás. Revelar «dónde están» no es un giro.
- Propón la historia en 8 actos cortos: mundo asombroso → vida diaria → una regla → la regla se rompe → descubrimiento → peligro → solución → remate con gracia.
- **Prueba del inciso**: lee la primera frase quitando cada inciso. Si se entiende igual, fuera **antes** de grabar.
- **Escribe el gancho por trozos**: cada trozo de la primera frase con su punto de vista y su duración (0,75–1,3 s). El verbo del hecho imposible va justo después de una pausa: ahí se asustan los personajes y el corte cae en el verbo.
- Empieza por «In this town, …». Frases de 4 a 9 palabras. De 170 a 240 palabras dan de 65 a 90 s; máximo 1:30.
- Entrega al usuario una tabla con el texto en inglés y su significado en español (modelo: `narracion-colmena.md`).
- Decide con él los decorados. Reutiliza lo que ya existe (tabla de decorados de la guía).

### 2. Narración → cortes
El usuario graba y manda la voz (y la música). Escribe `guion.txt`, una línea por plano:
```
S1 | In this town, we live inside a tree
S2 +0.4 | He stopped.
```
(`+0.4` = medio segundo escaso más de pausa antes de esa frase, para los golpes de efecto). Después:
```bash
blender/studio/farm.sh plan mi_episodio voz.mp3 guion.txt
```
Sale `renders/mi_episodio/plan.json` con el tiempo de cada palabra y de cada plano. Revisa las líneas `CHECK` (palabras oídas de otra forma), los planos `short` (< 0,8 s) y `long` (> 4 s): se juntan o se parten en el guion. Si la voz dice algo distinto del guion, se avisa al usuario.

### 3. Escenas
Copia `blender/studio/example.py`. Un episodio es un archivo con `CAMS` (una cámara por plano), `LOOK` (forest, room o night), `build()` y `pose(t)`. Las acciones se anclan a las palabras con `F.when('blade')`.
```bash
blender/studio/farm.sh build mi_episodio
```
Pruebas sueltas a 540 px, dos o tres instantes por plano (principio, acción y final):
```bash
PLAN=renders/mi_episodio/plan.json HIVE_CACHE=renders/mi_episodio/cache renders/tools/bl/bin/python blender/studio/mi_episodio.py still /ruta/pruebas 540 10 0.5 1.8 4.2
```

**Movimientos ya aprobados**: `blender/studio/moves.py` tiene la cámara a pie de calle (`eyes`), la caída desde lo más alto (`zenith`), lo que viene contra el objetivo (`into_lens`), la amenaza tras la ventana (`behind_window`), el tirón (`pull_out`), el temblor (`shake`) y el cambio de cara sin salto (`takeover`). Se parte de ellos, no se inventan otra vez. Para ver el encuadre con cajas grises antes de vestirlo:
```bash
renders/tools/bl/bin/python blender/studio/moves.py demo renders/prueba-movimientos
```

### 4. Color
Escribe `renders/mi_episodio/episode.json` con el aspecto de cada plano (lista: `python3 blender/studio/finish.py looks`):
```json
{"plan": "plan.json", "shots": {"S1": {"look": "forest_day", "strength": 0.35, "bloom": 0.08, "caption": 0.7335}}}
```
```bash
python3 blender/studio/finish.py fit renders/mi_episodio/episode.json /ruta/pruebas
```
Un ajuste por toma continua. Si un color importante cambia (un rojo que sale naranja), baja `strength`. Con vídeo de referencia se usa `blender/hive/post.py fit`, que iguala contra sus fotogramas.

### 5. Prueba de movimiento de TODO el vídeo
```bash
blender/studio/farm.sh motion mi_episodio
```
Aquí se arregla la actuación, no en el render final. Comprueba pies en el suelo, manos que agarran, nada que se atraviese (`blender/hive/clip.py`), nada delante de la cámara, ni saltos. Enséñasela al usuario antes de gastar horas de render.

### 6. Render final
Cada fotograma cuesta entre 40 y 70 s por máquina de 4 núcleos: 75 s de vídeo son unas 25–44 horas de una máquina. Con 3 sesiones más, de 7 a 11.
```bash
blender/studio/farm.sh final mi_episodio 0 600
```
**Con varias sesiones** (el usuario ya ha dicho que se pueden usar 3; crea sesiones solo cuando él lo pida o lo confirme para ese vídeo):
1. Haz commit y push de todo el código del episodio, más `plan.json` copiado dentro del repo (solo texto y tiempos).
2. Crea cada sesión con el repositorio en la rama de trabajo y un encargo completo: `farm.sh setup`, copiar el plan a `renders/<episodio>/`, `build`, `final` con su tramo (siempre planos enteros, acabados en un corte), `status`, y qué devolver.
3. Las máquinas dan la misma imagen píxel a píxel, así que los tramos se pueden mezclar.
4. Devuelven MP4 **sin subtítulos** (`-crf 12`, partes de menos de 30 MB) en una página privada de artefactos, con sha256 de cada archivo. Límites: 64 MB por subida y 256 MB por página; los archivos no pueden ser enlaces duros. Aquí se bajan con `read_file` y `paths: [archivo, archivo.gz.part1]`, luego `part2`…; se juntan con `cat … | gunzip` y se comprueba el sha256.
5. Que **conserven los PNG** hasta que el usuario dé el vídeo por bueno.
6. Los contenedores se reinician: `seq` se salta lo hecho; borra los fotogramas a medias con `status`.

### 7. Montaje, voz y música
Efectos de sonido propios: `blender/studio/sounds.py` (campanas, pasos, soplidos, clics, agua… y los golpes del gancho: `rip`, `dive`, `incoming`, `rattle`), colocados en la palabra o la acción exacta.

Copia la música como `renders/mi_episodio/music.mp3`:
```bash
python3 blender/hive/voice.py mix renders/mi_episodio renders/mi_episodio/mix.wav
```
Haz primero la versión limpia y ponle los subtítulos después; así un cambio de voz no obliga a repetir nada:
```bash
CLEAN=1 python3 blender/studio/finish.py all renders/mi_episodio/episode.json renders/mi_episodio/frames renders/mi_episodio/limpio.mp4
```
```bash
python3 blender/studio/finish.py captions renders/mi_episodio/episode.json renders/mi_episodio/limpio.mp4 mi_episodio.mp4 renders/mi_episodio/mix.wav
```
La mezcla aprobada: voz nivelada palabra a palabra, música unos 8 dB por debajo mientras habla y 3,5 dB más en las pausas, −14 LUFS. Se cambia con `UNDER` y `PAUSE` en `voice.py`, sin tocar la imagen.

### 8. Comprobar y entregar
```bash
python3 blender/studio/finish.py check mi_episodio.mp4 renders/mi_episodio/plan.json renders/mi_episodio/hoja.jpg
```
```bash
renders/tools/wh/bin/python blender/studio/narration.py heard mi_episodio.mp4 renders/mi_episodio/plan.json
```
Mira la hoja con Read. Entrega con `SendUserFile` el vídeo y una copia ligera (`-crf 23`), di lo que no quede perfecto, apunta sus comentarios en `brain/MEMORY.md`, `npm test`, commit y push en la rama de trabajo.

## Retoques después de entregar
Casi ningún retoque obliga a renderizar todo. Por orden de coste:
1. **Sobra una frase** → `python3 blender/studio/rephrase.py <episodio> <salida> "frase" --layout plan.json`. Corta de silencio a silencio, recoloca las escenas sobre otras palabras y conserva los demás archivos de vídeo tal cual. Minutos.
2. **Pausas largas** → `python3 blender/studio/tighten.py <episodio>`. Minutos.
3. **Un fallo pequeño en un plano** → volver a renderizar solo el recuadro y pegarlo.
4. **Cambiar el gancho** → planos nuevos con `moves.py`, probados a 400 px en 3 o 4 procesos a la vez; al final solo esos fotogramas (unos 105 fotogramas: 80 minutos en una máquina).

Siempre: conservar los fotogramas PNG y los planos limpios hasta que lo apruebe; comprobar que los planos no tocados son **idénticos** (`cmp`); mover a mano los sonidos atados a un plano que cambia; versión nueva con número nuevo, sin pisar la anterior.

## Si la voz llega cuando el vídeo ya está hecho
No aceleres la imagen. `blender/hive/voice.py` recorta el principio o el final de cada plano y alarga alguna pausa (`EDL` y `GAPS`); los datos de la colmena están en `voice_words.json` y `voice_plan.json` como ejemplo. Hacen falta los planos sin subtítulos: **guarda siempre esa versión**.
