# Memoria del cerebro: preferencias y decisiones del usuario

Lo que el usuario ha pedido explícitamente. Tiene prioridad sobre cualquier valor por defecto. Añade una línea con fecha cada vez que des o recibas un comentario nuevo.

## Preferencias del usuario
- **2026-12-07.** "No importa si la idea es sobre fútbol o agricultura o lo que sea, debes dejarla en este mismo estilo." Por tanto, el tema solo cambia el set, los roles y los props; nunca cambia el estilo.
- **2026-12-07.** "Refina cada detalle, sigue fielmente la biblioteca, desde los movimientos, expresiones, movimiento de cámara y los colores. Valora también las texturas." Por tanto, `validate()` rechaza los assets ajenos a la biblioteca, los colores salen de la paleta y las texturas PBR son sutiles.
- **Petición original.** Superar la calidad de movimiento de las referencias conservando su lenguaje visual. Comprobar el resultado visualmente, "sobre todo fotograma por fotograma". No inventar detalles de los vídeos.
- **2026-12-07.** "Crea una biblioteca visual que facilite el entendimiento de la propia inteligencia artificial." Por tanto, existe `atlas/` (generado con `npm run atlas`) y las recetas de `src/library/recipes.js`. Hay que mirarlos antes de combinar recursos.
- **2026-12-07.** "Guárdalo como una skill que se llame Videos IA… Siempre revisa la biblioteca y sigue el mismo estilo que fue validado, de preferencia sigue el 100% de los vídeos de referencia." Por tanto, el proceso está en `.claude/skills/videos-ia/SKILL.md` y la fidelidad a las referencias es la prioridad.
- **2026-12-07.** Flujo de trabajo del usuario con voz propia:
  1. Acordamos la idea.
  2. Entrego el guion con contexto, tono y narración, en el formato de instrucciones para un generador de voz: líneas numeradas, una escena por línea, cada una con `[color de voz; dirección] [duración objetivo]`; bloques de archivos; pronunciación; la historia en 3 líneas.
  3. El usuario genera la voz.
  4. Me pasa el audio y renderizo con todo aplicado: una imagen por línea, sincronizada con el audio real.
- **2026-12-07.** "Hazlo más largo porque dura 52 segundos, tira siempre largo." Con 170 palabras, la voz real del usuario duró 52 s (≈3,3 palabras/s, más rápida que las 2,6 previstas). Por tanto, los guiones apuntan siempre a ≥80 s reales, es decir, ≥260 palabras (unas 74 líneas de 3–4 palabras). La duración se calcula con la velocidad medida de su voz, no con la teórica, y en las instrucciones se pide un ritmo de unas 150 ppm "not rushed".

## Decisiones tomadas al revisar fotograma a fotograma
- La cámara nunca ve la nuca de quien habla: el azimut es relativo y se pone del lado al que mira.
- La amenaza o el objeto que se mira queda **detrás de la cámara**, para que los personajes miren hacia el objetivo (meadowAlarm).
- Diálogo con "cheat" 3/4 hacia la cámara; si el oyente está lejos, se habla a cámara.
- El crash zoom empieza en plano medio, no en primer plano, para que la cara no se recorte.
- El portero se coloca en la portería: entra tarde en la estirada y luego reacciona con tristeza.
- La valla de la granja tiene una puerta, para que los personajes entren al huerto sin atravesarla.
- En clase, la acción se coloca delante de la pizarra y alineada con un pasillo, para que los pupitres no tapen a los personajes.
- Los párpados se recortan al ojo con stencil, para que no aparezcan "parches" de piel en la frente.
- La boca abierta tiene forma de "O" redondeada; el ceño es una media luna simétrica a la sonrisa.
- Antes de ir hacia arriba, la mirada se limita suavemente (tanh) para no sobre-rotar la cabeza cuando el clip ya la inclina.
- Atlas: un brazo levantado sale de un plano cowboy o medium, así que en saludos y celebraciones el encuadre es `full`.
- Atlas: el `crashZoom` se corta a 0,7 s. Si se deja correr, acaba dentro del personaje.
- Atlas: nunca una cámara `follow` delante de quien corre; se usa un plano fijo amplio.
- Atlas: en sets con hierba alta, `el` ≥ −0,15, porque la hierba tapa la cara en contrapicado.
- Episodio "In this town" (voz del usuario, 74 líneas, 76 s), lecciones de las hojas:
  - un personaje que flota ya lleva la altura en la raíz: el encuadre lo sigue solo, **sin `offset`**;
  - para quien flota, `wide` o `full`; los `close` y `medium` sobre personajes que suben y bajan se recortan;
  - en clase, los niños miran a la pizarra (−Z): la cámara se pone del lado de la pizarra (`az ≈ π`);
  - en el salón, la mesa está en [0,−2]: la familia se coloca detrás, mirando a cámara;
  - una línea de 0,5 s no da tiempo a levantar un brazo: el gesto empieza en la línea anterior;
  - los objetos de mano largos (red, martillo, tijeras, tarro) se sujetan con rotación `[π,0,0]` para que salgan de la mano; se muestran (`propShow`) al levantar el brazo;
  - un `follow` con encuadre cerrado sobre algo rápido (paloma, corredor) se queda atrás: usar `wide`;
  - un perro-globo se cuelga del slot `back` (va con el personaje) y la cuerda sale de la mano.

- Comentarios del usuario sobre la v1 de "In this town" (aplicados en la v2):
  - **Voz**: el máster sale siempre de los archivos originales de 48 kHz (`voice.flac`), nunca de las copias de 16 kHz que se usan para alinear. Cadena: highpass 75 Hz → compresor suave → loudnorm −16 LUFS.
  - **Música**: siempre, baja y acorde al episodio. `tools/audio/score.py` genera una partitura por secciones (`MUSIC` en el episodio: playful, night, tension, cliff, hit). Se mezcla a `--music-db -11` con ducking por sidechain bajo la voz (queda ~18 dB por debajo). *(Sustituido en la v3: ver abajo.)*
  - **Escala gigantesca** como en las referencias: casas de 11–16 de alto y 15 de ancho, una calle de 14 de ancho a lo largo de Z con aceras, edificios de 30–50 detrás y un skyline de 45–115 al fondo. Islas flotantes con barrios enteros, decenas de vecinos flotando y banderines cruzando la calle.
  - **Detalle**: jardines con valla, buzón, macetero, seto y flores; ventanas con contraventanas y jardineras; porche; farolas sobre la calle; árboles; bocas de incendio.
  - **Luz**: preset `brightDay` (clave alta, cálida, con neblina) y bloom suave. El umbral del bloom está en HDR lineal, así que debe ser alto (~2) o quema los blancos.
  - Con tanto atrezo, los árboles y las farolas (`userData.occluder`) se ocultan solos cuando tapan al sujeto (`Stage.clearLineOfSight`). Las casas no se ocultan: se mueve la cámara.

- Mejora "calidad de alto presupuesto" (v3), pedida por el usuario. **Obligatoria a partir de ahora:**
  - **Cámara épica en exteriores**: `lens: 'epic'` en el entorno. El Director pone el FOV por encuadre (`LENSES` en `src/camera/CameraRig.js`): 65° en planos cerrados para no deformar caras, 72° en generales. Los interiores siguen a 40°. Alternar contrapicados (`el` negativo) con planos generales.
  - **Mega-entorno**: FogExp2 #cce6ff, anillo de rascacielos de cristal en el horizonte, colinas perimetrales, tres capas de nubes (cúmulos bajos y medios, estratos altos), bandadas de pájaros y polen en el aire. Bordillos elevados, aceras de hormigón a 0,4 (`env.heightAt` sube a los personajes), líneas de carretera desgastadas, bancos, bocas de incendio y farolas altas de metal.
  - **Luz**: sol #fff5e4 a 2,2 con sombras de 4096 y bias −0,0005; hemisférica #87ceeb / #5c4d3c a 0,8; sin luz ambiente plana. Relleno y contraluz pegados a la cámara (tres puntos) e IBL (PMREM) generado del propio cielo.
  - **PBR procedural** (`src/scene/textures.js`): ladrillo, estuco, hormigón, pintura gastada, madera con vetas y albedo, asfalto granuloso. Cristal: roughness 0,1 y metalness 0,8 (`GLASS()`). Metal (`METAL()`) en yunques, hebillas y farolas.
  - **Geometría sin errores**: `npm run audit` debe dar 0/0/0/0 (solapes, cuerdas que atraviesan, muebles flotando, z-fighting) en todos los sets antes de renderizar. Las casas flotantes llevan cimientos (losa con vigas y anillas, o tierra con raíces) y las cuerdas salen de `userData.anchors` hasta una estaca libre en el suelo. Las piezas coplanarias se separan con un offset ≥ 0,006.
  - **Subtítulos**: `CAPTION_STYLE` en `src/fx/Captions.js`. Contorno negro de 6 px (trazo pintado antes del relleno), sombra 0 4 10 rgba(0,0,0,0.9), palabras inactivas #FFFFFF y la activa #FFD600 a escala 1,08. Frases de hasta 3 palabras.
  - **Música**: "Quirky Comedy Pizzicato" a 120 BPM (`tools/audio/score.py`). Pizzicato de violín y cello (Karplus-Strong) con resonancia de caja de madera (paso-bajo resonante + IR de cuerpo) y reverb de sala; marimba una octava arriba; bajo pizzicato en 1 y 3; shaker suave y chasquido en 2 y 4. Mezcla a **−23 dB respecto a la voz**, sin ducking (`--music-db -23`; `--duck` es opcional).
  - Las hojas de contactos se dibujan con otro viewport y pueden recortar cabezas que en el MP4 sí salen. Ante la duda, mira un fotograma del render.

- Correcciones del usuario sobre la v3 (v4, **sustituyen** lo anterior donde choquen):
  - **Música fija**: la canción base del usuario (`episodes/in-this-town/music.mp3`, "Numbers · TEMPOREX · Instrumental") es la pista de fondo SIEMPRE. No se sintetiza música nueva ni se cambia de canción (`score.py` queda solo como alternativa cuando un episodio no define `MUSIC_FILE`). Entra en el segundo 0 en bucle y se corta en seco en el último fotograma, sin fade-out. Mezcla a **−22 dB respecto a la voz** (la voz queda a 1.0, −16 LUFS, y la pista se ajusta por LUFS, no por ganancia fija; con esta canción, masterizada fuerte, 0,16 lineal quedaría ~−15 dB, por eso se mide). Sin ducking.
  - **Cámara tranquila**: solo 1 plano de cada 3 se mueve, con dolly ≤ 7 %. Los otros dos van fijos o con un paneo lateral muy lento (`truck` 0,06). Sin crash zoom. Está en `direct()` de `episode.mjs`: se aplica a todos los planos al construir.
  - **Lente exterior fija a 68°** (`LENSES.epic`) y cámara más lejos: `LENS_SCALE.epic = 1.25` (Director pasa `distScale`). En exteriores los planos `close`/`medium` se abren a `cowboy`/`full`, para no cortar a nadie con el borde. `env.cameraBounds` (floatTown, x ±11,4) impide que la cámara alejada entre en una casa.
  - **Contrapicados**: en exteriores, los planos `wide` alternan entre vista general y contrapicado de 17°–25° (`el` −0,27…−0,43), con la cámara a ~1,4 sobre la calle mirando hacia arriba.
  - **Atmósfera**: niebla FogExp2 #cbe5ff, densidad 0,004; sol #fff4e0 a 2,4 y bajo (sombras largas), sombras 2048², hemisférica #87ceeb / #4a5568 a 0,85, exposición 1,1. Megatorres de 240–360 y cordillera nevada a 400 de distancia, difuminadas por la niebla.
  - **Objetos con vida propia** (floatTown, `flyer`): coches, bancos, farolas, bicicletas (`bicycle`), rocas con césped (`grassRock`), cajas (`crate`), árboles pequeños, perros y vacas. Cada uno levita con su seno desfasado (`sin(t·f + fase)·amp`) y rota despacio en los 3 ejes alrededor de su centro. Se reserva la esfera completa de giro en `solids`, así que nunca toca casas, árboles, cuerdas ni a otros.
- Comentarios del usuario sobre la v4 (v5):
  - **Música más alta**: pasa de −22 a **−18 dB respecto a la voz** (`--music-db`, por defecto −18). Sigue siendo la canción fija, sin ducking.
  - **Árboles**: textura propia de follaje (`foliage` en `textures.js`: racimos de hojas celulares con tinte propio, huecos oscuros y venas) en copas y pinos, con gradiente de luz por vértice (vientre oscuro, copa cálida). Corteza con fisuras profundas **a lo largo del tronco** (la textura se gira 90° en el tubo), contrafuertes en la base y dos ramas que bifurcan hacia la copa. Los árboles llevan `userData.occluder`, así que el auditor ya no los confunde con nubes (el criterio de nube es vertexColors sin `occluder`).
  - **Hook = una ciudad gigante flotando**: ~150 personas más (≈190 en total) suben y bajan con senos grandes (2,5–6 studs, ciclos de 5–9 s) sobre la calle, los jardines y el fondo. Reservan su columna vertical completa (±4 de ancho: los brazos llegan a ±3,7), así que no tocan casas, árboles, cuerdas ni a otros. La primera multitud queda paddeada a ±3,8 para lo que se coloque después.

## Estándar de producción para los PRÓXIMOS vídeos (indicación del usuario; no cambia "In this town", que queda como está)
Se aplica solo, sin que el usuario lo recuerde en cada encargo. Prioridad: estética cinematográfica, inmersiva y de alto presupuesto, sin efectos excesivos ni artificiales.
- **Música y sonido**
  - La música de fondo tiene que notarse **mucho más** que en la v5 (que iba a −18 dB bajo la voz). Punto de partida para un vídeo nuevo: **−12 a −14 dB** respecto a la voz (`--music-db -13`), y se afina midiendo.
  - Equilibrio música / efectos / voz: los efectos (whoosh, golpes, chasquidos) van por encima de la música en su momento y la voz por encima de todo. Si la música tapa alguna palabra, se baja o se usa `--duck` suave, nunca se vuelve a la música inaudible.
  - La narración se entiende siempre; la música no puede pasar desapercibida. Antes de entregar, escuchar (o medir con ebur128) tramo a tramo.
- **Iluminación y calidad visual**
  - Luz potente, atractiva y cinematográfica: sol cálido de contraluz o lateral con sombras largas nítidas, relleno azulado, contraluz, IBL del cielo. Contrastes, sombras, profundidad y color trabajados; nada apagado, plano o con luz artificial poco realista.
  - Interiores incluidos: lámparas con luz real, rayos de luz, viñeteado suave; no luz ambiente plana.
- **Texturas y realismo**
  - Todo lleva textura PBR con detalle: árboles y vegetación (foliage, corteza con fisuras), fachadas (ladrillo, estuco, cristal), pavimentos (asfalto, hormigón), maderas, metales, telas. Cero acabados plásticos o genéricos: si un material nuevo no tiene `surface`, se añade a `textures.js` antes de usarlo.
  - Revisar en una captura de cerca (probe) al menos un árbol, una fachada y el suelo antes de renderizar.
- **Impacto visual y retención**
  - Hook en los primeros 2 s con un plano de impacto (escala, multitud, contrapicado). Después, un momento de sorpresa visual cada pocos segundos: revelaciones de escala, contrapicados, rayos de luz, partículas (polen, polvo, luciérnagas), objetos con vida propia.
  - Cámara con intención: pocos movimientos pero buenos (dolly sutil, paneo lateral lento, contrapicados), transiciones limpias al ritmo de la voz, profundidad con primeros planos desenfocados o elementos en primer plano. La regla anti-zoom del usuario sigue vigente (1 de cada 3 planos se mueve, dolly ≤ 7 %).
  - Iniciativa creativa: proponer y aplicar detalles que enriquezcan cada escena sin que se pidan.

- **Fórmula fija del usuario (aplica a TODOS los guiones nuevos):** el guion empieza siempre por **"In this town, …"** (como "In this town, gravity is totally optional"), narrado en primera persona y con tono de colega ("Bro…"). El narrador va **rápido** (~200 ppm) y el vídeo es **largo** (110–130 s, ≥380 palabras, ~110 líneas). Se me olvidó en "Sky League" v1 y el usuario me lo corrigió; no volver a olvidarlo. Está también en el paso 2 de la skill.
- "Sky League" (idea del usuario, sustituye mi regla inicial): *"In this town se juega una liga entre nubes y no se puede echar el balón afuera"*. Premisa fija: liga de 32 campos flotantes (cada campo un país) sin muros, y la regla es **nunca echar el balón fuera**, porque cae para siempre. Cada país tiene su truco para recuperarlo (capoeira, balón robot que vuelve, hinchas con paraguas, abuelo con pinzas, molinos que soplan, vendas de la momia). Final Brasil–Japón: alguien lo echa fuera y algo lo devuelve. Guion en `episodes/sky-league/script.md`.

## Sky League (episodio 3, `episodes/sky-league/`) · lo que se añadió a la biblioteca
Petición: *"que el video tenga los colores y equipaciones de cada equipo y si puede ser los nombres de alguno… mucha calidad y que sea impactante… todos los pasos de la biblioteca, cerebro y biblioteca visual"*.
- **Equipaciones reales** (`src/library/kits.js`, `TEAMS`): Brasil (amarillo, ribete verde, short azul), Japón (azul), Italia (azzurro, short blanco), Inglaterra (blanco, short azul marino, ribete rojo), Argentina (rayas celestes y blancas, short negro), Países Bajos (naranja, jugadores altos), Egipto (rojo, short blanco, medias negras). `playerSpec(team, n)` pone el **dorsal** en la espalda y en el pecho (`spec.kit` en `Character.js`: rayas, cuello, número); `keeperSpec(team)` el portero (guantes, color distinto); `REFEREE` el árbitro narrador; `fanSpec`.
- **Nombres**: equipos por su país y mote público (Seleção, Blue Samurai, Azzurri, Three Lions, La Albiceleste, Oranje, The Pharaohs), jugadores solo con dorsal. Los nombres de jugadores reales no se usan (son personas reales); si el usuario quiere nombres concretos, se añaden como texto y se confirma.
- **Escenarios** (`src/scene/skyleague.js`, registrados en `ENVIRONMENTS`): `skyLeague` (hook: 32 campos en espiral alrededor de una torre con trofeo, nubes por todas partes), `skyBrazil`, `skyJapan`, `skyItaly`, `skyEngland`, `skyArgentina`, `skyNetherlands`, `skyEgypt`, `skyFinal`. Mismo campo y spots que `soccerField` (x ±30, z ±20, grada atrás z −26), losa de roca flotante **sin muros** (`skySlab`), mar de nubes debajo y campos lejanos en la bruma. El borde cercano está a z ≈ 36: **"fuera" = más allá de z 36** (la pelota cae). Banner con el nombre del país (`banner`, texto autoajustado), banderas reales que ondean (`flag`).
- **Props nuevos** (`src/scene/props_league.js`, reexportados por `props.js`): flag, banner, scoreboard, trophy, goldenBall, palm, drum, hammock, sakura, torii, paperLantern, robotBall, colosseum, pasta, umbrella, rainCloud (lluvia animada), teaSet, parrilla (humo), windmill (aspas que giran), tulips, pyramid, skySlab.
- **Efecto nuevo**: `fx 'confetti'` (ráfaga de papelitos, goles y final). **Luz nueva**: `overcast` (Inglaterra: gris plata legible, no lúgubre).
- **Cerebro**: temas `skyLeague` y `sky<País>` (rol striker/teammate/keeper/coach/referee/fan con la equipación del país), `ENV_SPOTS` de los 9 escenarios. **Recetas**: `ballFallsOffEdge`, `ballComesBack`, `keeperSleeps`, `penaltyDuel`, `teamCelebrate`.
- **Audio**: `tools/audio/align.py` alinea cualquier guion numerado con los audios del usuario (pocketsphinx, offline; ensancha el haz si el narrador va rápido, reparte las últimas palabras por los silencios cuando el alineador las pierde). Palabras raras se añaden a `EXTRA`.
- **Aprendido**: el narrador rápido (≈200 ppm) deja líneas de 0,2–0,4 s: las < 0,6 s comparten plano con la siguiente. El hook usa `ease: 'weightShift'` y `trim: [0, 0]` (salida lenta, llegada decidida) y se salta la regla anti-zoom: es el único gran movimiento del vídeo. No poner nubes en las estaciones de cámara del hook (`HOOK_CLEAR`). Decorado solo dentro de la losa (z < 36).

### Sky League v2 · feedback del usuario y respuesta
Feedback: *"quiero una ciudad muy grande que dentro de la ciudad hay todos los campos, que se vea en el hook la ciudad y los campos con distinto estilo por país. No me gusta que los balones estén quietos, deberían flotar. Está poco cuidado el render (los personajes muy bien, lo otro no). Impactante, bonito y con relación entre todo: de la ciudad a un campo, después a otro."*
- **Regla nueva (vale para cualquier "liga/ciudad de campos")**: el hook muestra UNA ciudad (isla flotante con rascacielos, avenidas, puentes con cápsulas, parques, cascadas) y los 32 campos están DENTRO de ella, cada uno con la decoración de su país (`src/scene/skycity.js`: `cityIsland`, `cityPitch`, `scatterTowers`, `tower`, `deck`, `parks`). Anillo interior = los 7 países protagonistas (Brasil mirando a cámara); los otros dos anillos repiten los 7 estilos.
- **Coherencia ciudad → campo → campo**: cada escenario de país es el mismo distrito en el borde de esa ciudad: `cityBackdrop` pone detrás de la grada una placa con skyline que sube con la distancia (paleta de torres del país), avenidas elevadas y trozos de ciudad flotando alrededor; el borde cercano (z 36) sigue abierto (el balón cae). Tema y decoración de cada país viven en `skyleague_countries.js` y se reutilizan en el hook y en el campo (un país se ve igual de lejos y de cerca).
- **Balones**: ningún balón queda quieto en el cielo: `floatBall` (bob + deriva + giro lento) para los balones del hook y los perdidos de cada escenario.
- **Luz**: preset `cityDay` (niebla 0.0007) para que una ciudad de 500 studs se lea desde lejos; con niebla 0.004 desaparecía.
- Hook: swoop desde dist 470 sobre la ciudad entera → plano alto con los campos dentro (az −0.5, el 0.42) → distrito de Brasil entre torres.

### Sky League v3 · "megaciudad de campos" (feedback del usuario)
Petición: ciudad monumental hecha **solo de campos de fútbol** (terrazas, azoteas-estadio, megaestadio central), camisetas con **nombres y dorsales reales**, hora dorada (sol #ffe4b5 2.6, hemi #6ec6ff/#2d5a27 0.9, niebla #bfe3ff 0.0035), mundo con vida, cámaras épicas.
- `src/scene/fieldcity.js`: `fieldBlock` (podio con fachada + túnel, techo = `fieldTop`: césped #2e8b57/#3cb371, líneas en la textura, porterías con red que se mueve al gol, banderines, banquillo, gradas con público que salta), `walkway` (pasarelas de césped con corredores), `megaStadium`, `mast` (focos con haz volumétrico), `blimp` (pantallas gigantes), `mountains`, `Life` (jugadores instanciados que corren y se pasan el balón + balones grandes en parábola entre campos), `fieldCity` (hook) y `fieldBackdrop` (el mismo skyline detrás de cada campo). Layout puro en `skyleague_layout.js` (`fieldCityLayout`, `FIELD`): rejilla orgánica de ~50 podios, alturas relajadas (vecinos ≤ 16 studs de diferencia) y nada dentro del megaestadio.
- **Dorsales** (`Character.js`/`kits.js`): textura de camiseta 256 px con nombre arriba y número grande, contorno oscuro, texto ajustado al ancho (nunca espejado). `PLAYERS` = MESSI 10, LAMINE 19, PEDRI 8, RONALDO 7, MBAPPÉ 9, BELLINGHAM 5, KANE 9, VINICIUS 7, NEYMAR 10, HAALAND 9, SALAH 11; el resto lleva el nombre del país. Equipos nuevos: Spain, France, Portugal, Norway. Planos por detrás en el episodio para que el nombre se lea.
- Luz `goldenCity` (Stage.js) para el hook y todos los campos salvo Inglaterra (overcast) y los dos de hora dorada. Con niebla 0.0035 la ciudad solo se lee a < 300 studs de la cámara: planos de hook a dist 270/170/58.

## Sky League · hook v4 (isla flotante)
- El usuario envía el audio del hook aparte (`episodes/sky-hook/`) y se arregla el hook antes que el resto; detallará después cómo quiere el resto.
- Hook: UNA isla flotante entre nubes celestiales, sin rascacielos, 32 parcelas (6×6 sin esquinas), un campo por país con bandera gigante (32 banderas en `props_league.js`), cielo muy azul (`celestial`), aficionados con cara (cabeza con ojos y sonrisa en `fieldcity.js`) y fans `fanSpec` cerca de cámara. Personajes sin cambios (le gustan).
- Entorno `skyIsland` (`skyisland.js`), layout en `islandLayout()`. Ojo: `ground` del entorno debe ser 0 o los personajes flotan bajo la isla; cámara dist se multiplica por 1.25 (lente epic).

## Hook v5 (referencia laberinto)
- Subtítulos estilo referencia: UNA palabra, minúsculas, Baloo 2 ExtraBold embebida (`src/fx/captionFont.js`), relleno #F4EE1C, contorno negro + sombra dura, pop ×0.7→1.1→1 en 0.14 s, y=60 %. Se activa con `captionStyle: 'pop1'` en la escena (`Captions.setStyle`).
- Isla: roca marrón profunda (`skyrock.js`), nubes 3D (`cumulus`), estadio en pista con 32 campos 8×4 y muros de piedra con césped (`skystadium.js`), ciudad con calles/edificios/casas/coches (`skytown.js`), plaza delantera para el árbitro. Layout en `skyleague_layout.js` (ISLAND, STADIUM, racetrack).
- El entorno puede pedir `far` (cámara far/near mayores); sin él, far=800 como siempre. Cámara efectiva = dist × 1.25 (lente epic).

## Hook v7 (comentarios del usuario)
- Árbitro con rayas negras y blancas; balones que caen solo tras el chut de "never kick the ball out"; "outside is just sky" mira hacia abajo desde muy alto con el suelo lejanísimo; aficionados variados; banderas más legibles; todo el recinto con campos de fútbol; roca de más calidad.

## Hook v8 (isla 100 % campos, subtítulos, ciudad abajo)
- Toda la isla fuera del estadio son campos de fútbol grandes (124×78) pegados, sin calles, edificios ni coches; campo gigante delante (círculo central en el árbitro, z=238); jugadores diminutos corriendo (`skytown.js`).
- Subtítulos: cada palabra termina en su `end` alineado (+0.12 s), no se estira hasta la siguiente; aparición con rebote suave amortiguado (`Captions.drawWord`).
- Plano mirando abajo ("outside is just sky"): el suelo lejano es una CIUDAD vista desde muy alto (manzanas, calles, parques, río) en vez de campos de cultivo.

## Hook v9 (la isla ES el estadio)
- La isla es redonda (radio 412) y toda ella es un estadio circular: fachada con arcos en el borde, gradas con fans, 32 banderitas en el techo, vallas publicitarias, y dentro los 32 campos (x2.2, celdas de 100, muros de piedra con césped) con su bandera grande. Sin ciudad, calles ni explanada fuera.
- Layout: rejilla con media celda de desfase, los 32 más cercanos al centro (4/6/6/6/6/4). Árbitro en el campo de España (50,250), fans argentinos en el muro de su campo (z=300), kicker en el césped (50,340) y el balón sale por encima de las gradas.
- Roca: `islandRock({cap:true, calmTop})` = borde circular perfecto y tapa de césped. Nubes: puffs lumpy (icosfera 3 soldada + ruido + mapa algodonoso) con halos suaves. Render con supermuestreo: `SS=2 node tools/episode.mjs … --render` (2x y reducción lanczos).

## Hook v10 (primer frame de impacto, hierba HQ, sobrevuelo)
- Primer frame: plano alto y cercano sobre los campos (hierba, patrones, pintura por país, público, banderas) y pull-back rápido que revela la isla. Luz más cálida/brillante (celestial: sol 3.1, exposición 1.12, bloom 0.42).
- Hierba HQ (`fieldcity.js turfHQ`): textura 1536×1024 con 120k briznas, parches de desgaste, relieve (bump) y 6 patrones de corte (rayas, anchas, damero, diagonal, cruzado, círculos) repartidos por campo; cada campo con zonas de portería pintadas y vallas con los colores del país.
- Sobrevuelo (L2): cámara explícita `from/to:{pos,target}` (ahora soportado por el Director) que desliza por el pasillo de la fila delantera, entre gradas y sobre la hierba.

## Hook v11 (nitidez, menos brillo, ciudad lejana 3D)
- Causa del "desenfoque": el compositor (bloom) renderizaba a 576×1024 aunque SS=2; ahora `Stage` usa `width*pixelRatio`. Render final con `SS=2` → 1080×1920 (lanczos + unsharp suave).
- Luz celestial menos brillante: exposición 0.98, sol 2.8, bloom 0.14 (umbral 2.2), niebla 0.00011; halos de nube más tenues.
- Hierba: añadido detalle fino multiplicado (tile 256 px repetido) para que no se emborrone en primeros planos.
- Ciudad: ya NO hay suelo/pueblo visible en los planos normales. `skyfarcity.js` = metrópolis 3D (calles, parques, río, rascacielos hasta ~560, antenas) a y=-1900, visible solo en el plano de mirar abajo (`envParams.cityFrom/cityTo`). Cámara de ese plano más lejos del borde (subject z 2000).

## Sky League episodio completo (sky-full v1)
- Voz maestra = hook + 9 audios del zip concatenados (`episodes/sky-full/voice.flac`), alineada con `tools/audio/align.py` (pocketsphinx) -> `align.json`.
- Segmento A_hook sobre la isla redonda-estadio (cámara explícita from/to); resto de segmentos en los sets de cada país.
- Todos los campos usan `grassMaterial` (hierba a nivel de brizna + detalle); goldenHour más calmado.
- Render: `SS=2 node tools/episode.mjs episodes/sky-full/episode.mjs --render --jobs 4 --music-db -13` (1080x1920, ~142 s). Entrega recomprimida con crf 22 (~100 MB).
- Pendiente opcional: regenerar atlas con la isla nueva.

## Sky League v2 (episodio sky-full2)
- Usuario: música más alta (ahora -10 dB bajo la voz + `--duck`), narrador inteligible; audio nuevo para todo menos el hook (`episodes/sky-full2/voice.flac` = hook + 0.12 s + audio nuevo; align.json combinado).
- Regla de oro: TODOS los sets de país son una parcela de la isla-estadio (`islandCountry()` en skyleague.js: envs isBrazil…isEgypt, isLeague, isFinal). Misma isla, gradas, banderas, nubes; solo cambian pitch+decor. Muros de la parcela bajos (1.2) y `cameraBounds` dentro de la parcela; las patadas "out" salen por encima de las gradas y caen fuera del borde.
- "Every pitch is a country": plano de banderas gigantes, sin muñecos. Plano de la ciudad lejana: `near: 60` en el shot (CameraRig admite `near`) para evitar parpadeo por z-fighting.
- Render: `SS=2 node tools/episode.mjs episodes/sky-full2/episode.mjs --render --jobs 4 --music-db -10 --duck`.

## Duración (regla del usuario, 2026-12-11)
- Los próximos vídeos duran COMO MUCHO 1 min 30 s en total. El usuario grabará el narrador algo más lento, así que el guion debe ser más corto: ~170-190 palabras como máximo (≈ 2 palabras/s), menos bloques/países y menos líneas por bloque. Planifica el guion con ese tope ANTES de escribirlo.

## Petryk (meme "In this town everyone's name is Petryk except me")
- El héroe se llama **HUS** (no Bruno): camiseta roja con HUS; el resto, camisetas pastel con PETRYK; policía y guardia de azul con POLICE/GUARD. La narración de la IA dice "Bruno" en la línea 7: en pantalla el subtítulo muestra "Hus" (avisar al usuario: regenerar esa palabra si quiere que el audio coincida).
- Cada "Petryk" del narrador se sustituye por el sonido meme del usuario (`episodes/petryk/petryk.wav`, acelerado hasta 1.4× para caber en la palabra) → `voice.flac`.
- Biblioteca nueva: `props_petryk.js` (rabbit, cabbage, cabbageLeaf, cabbageField con vanishAt, testPaper, nameSign, jailBars, jailCell, policeCar, soupBowl, crowd instanciado con giro, classWall), `petryk.js` (entornos petrykTown denso con 2 filas de casas, plaza, comisaría; petrykJail), `library/petryk_cast.js`, `kit.chestText` en Character.js, iluminación `jail`.
- Render final con `SS=2 … --music-db -8 --duck` (música un poco más alta que en Sky League v2, -10).

### Petryk v2 (feedback del usuario)
- Multitudes con personajes 3D reales (mismo formato R6 que el reparto), menos cantidad pero muchos (40–150).
- Hook: 30 personas juntas en la calle; cámara empieza lejos y se acerca; Hus delante. Sin árboles que aparezcan/desaparezcan.
- Colegio: clase normal, cada pupitre con su examen plano (A+ PETRYK; F HUS).
- Conejo: más detallado (pelo, orejas, dientes, cola) y con patas articuladas; en el aire encoge/estira patas.

### Trial (juicio de Petryk, idea del usuario "todo el jurado son Petryk")
- Narración del usuario (76 s, 24 líneas) en `episodes/trial/`; "Huus" en la voz, "Hus" en pantalla. Mismo sonido Petryk sobre cada "Petryk".
- Nueva sala `petrykCourt` (src/scene/court.js): estrado con 6 jueces (togas + pelucas + placa), jurado de 30 en 3 gradas, abogados con traje, público de 55 con camisetas PETRYK, banquillo en el centro para Hus.
- Props: `props_court.js` (judgeBench, dock, witnessStand, lawTable, pew, juryBox, seatedCrowd, soupPot). Cast: `library/court_cast.js`. Accesorios nuevos en Character: robe, wig, tie, nameTag.
- Pueblo = el mismo (plaza + ayuntamiento); cárcel = la misma. Personajes sentados a escala: mesas bajas (≈2.1), asiento ≈0.55.

## Lumengarde (episodio original sin voz, `episodes/lumengarde/`, 89 s) · 2026-12-13
Petición: vídeo 9:16 de ≤ 1:30, solo música, historia 100 % ORIGINAL (nada de sagas existentes) con castillo, estadio con carrera aérea, escaleras que se reordenan con retratos, bosque de niebla, gran salón con cuatro casas, clímax contra una entidad de sombra resuelto con luz.
- **Los módulos "hog*" que mencionaba el encargo NO existían** en el repo (ni `episodes/hogwarts/music.mp3`). Se crearon desde cero con nombres propios y se reutilizó la canción fija del usuario (`episodes/lumengarde/music.mp3`, copia de la de in-this-town).
- **Mundo**: academia Lumengarde de guardianes de faros-estrella. Casas: ALBA (sol, ámbar), MAREA (ola, turquesa), COMETA (cometa, violeta), ABETO (abeto, verde) → `lumen_common.js` (`HOUSES`, `crestTexture`, `banner`, `Builder` = geometría fusionada, `slateMat`).
- **Reparto** (`src/library/lumen_cast.js`): Mira (Alba), Tobi (Marea), Directora Veyra, Umbra (la sombra que apaga las estrellas), rivales Kesh/Bryn/Ola, `studentSpec`. Las "varitas" son varas-farol (`lanternRod`): ojo, se sujetan con `hold` y rotación `[π,0,0]` para que apunten por el antebrazo; el clip `point` dura 1,6 s y baja el brazo → se relanza cada ~1 s durante el duelo.
- **Sets** (`src/scene/lumen*.js`, registrados en `environments.js`): `lumenCastle` (castillo en isla con puente, 2 faros con haces, lago con copia espejada, montañas, auroras, niebla en capas), `lumenStadium` (óvalo con gradas, 4000+ espectadores instanciados por casa, 8 aros dorados, gliders), `lumenStairs` (átrio con escaleras que giran, 26 retratos animados de antiguos guardianes, lámpara-lente), `lumenForest`, `lumenHall` (techo de estrellas que se apaga/enciende, 4 mesas, estudiantes instanciados), `lumenTerrace` (Faro Viejo, runas, braseros). Luces nuevas en `Stage.js`: `auroraNight`, `stadiumDusk`, `candleHall`, `mistForest`, `duelNight`, `relitDawn`.
- **FX** (`props_lumenfx.js`): `starDome` (ola de oscuridad que apaga estrellas y ola de luz que las enciende), `lightBeam`, `sweepBeam`, `shieldDome` (fresnel + hexágonos + ondas, transparente en el centro), `lightSpirit` (ballena de luz, shader FRESNEL + onda viajera), `umbra` (vórtice con tentáculos), `debris`, `fogLayer`, `aurora`, `motes`, `starFragment`, `lanternRod`.
- **Lecciones**: `Infinity - Infinity = NaN` en los tiempos opcionales (`chargeEnd - chargeAt`) deja TODO el fotograma en negro (el bloom propaga el NaN): usar `ramp()` con tiempos finitos. Cámaras de carrera: `linear` + posiciones calculadas con la misma función que los `propPath` de los gliders (persecución, cámara de aro). Cúpula del escudo detrás de los duelistas (nunca entre ellos y la cámara), azimut ≈ ±0,4 para que el fondo sea el faro y no la cúpula. Cámaras de escaleras fuera de las barandillas (en el vacío) o con `el` ≥ 0,36 sobre los rellanos.
- `tools/episode.mjs`: soporta episodios sin voz (`MUSIC_FILE` sin `AUDIO`: música en bucle, −15 LUFS, fundido de 2,5 s) y `--sheet --step 0.8 [--from --to]` (hoja cada N segundos). `tools/lumen_probe.mjs <env> "x,y,z@fov>tx,ty,tz"…` para mirar un set desde cámaras sueltas.
- Render: `SS=2 node tools/episode.mjs episodes/lumengarde/episode.mjs --render --jobs 4` (~2 s/fotograma en la escena más pesada).
### Legends (idea del usuario: "in this town viven las leyendas que no se olvidarán nunca")
- Pueblo celestial sobre las nubes (`legendsHeaven`, src/scene/heaven.js, iluminación `heaven`): avenida de mármol con arco, columnas, casas blancas con tejado dorado, árboles dorados, mar de nubes debajo, portal de estrellas con agujero negro al final (Hawking). Todos con aureola (accesorio `halo`, emisivo con bloom).
- Reparto (src/library/legends_cast.js), cada leyenda con su look reconocible: Kobe (Lakers #24 BRYANT) + Gianna (#2 GIGI), Jota (Liverpool #20), Maradona (Argentina #10, copa y banderas), Avicii (camiseta negra, auriculares, mesa DJ), Michael Jackson (fedora, chaqueta negra, UN guante blanco, calcetines blancos), Hawking (silla de ruedas, gafas). Pueblerinos con túnicas y alitas (`angelSpec`).
- Props nuevos en props_heaven.js: legendStage (placa con nombre y años), godRay, heavenArch, column, cosmosGate, djDeck, wheelchair, basketball, championRings, angelCrowd (personajes reales), cloudSheet. Accesorios Character: halo, fedora, gloveR, headphones, wings.
- Tono: homenaje respetuoso, solo hechos públicos, sin citas inventadas. Warren Buffett NO se incluye (sigue vivo).
- Música: triste, compuesta por mí con numpy (piano + cuerdas, La menor, 72 BPM). Mezcla `--music-db -8 --duck`.
- `keepScenery: true` en el guion para que Stage.clearLineOfSight no oculte columnas/árboles.
- Moonwalk: no hay gait hacia atrás; se hace con moveTo(face: 0) caminando de espaldas.

## Memes (episodio "In this town every house is a meme", `episodes/memes/`)
- Idea del usuario (2026-12-12): *"in this town conviven todos los memes y cada casa tiene uno"*, público británico. Elegidos: **Petryk, six seven, Cole Palmer, Tung Tung Sahur, Ohio, Skibidi Toilet**. Guion de 23 líneas / 177 palabras en `episodes/memes/script.md`; el audio del usuario dura 63 s en un solo archivo (WhatsApp, 24 kHz): `narration.mp3` → `voice_raw.flac` → `voice.flac` (con el sonido meme de Petryk sobre la palabra de la línea 4). Alineado con `align.py` tratando todo el audio como un único bloque (script de una sola sección).
- Música: la canción fija del usuario (`music.mp3`), render con `--music-db -8 --duck`, como Petryk.
- **Set `memeTown`** (`src/scene/memes.js`): seis casas en anillo alrededor de una plaza redonda con fuente; `plot(k)`/`PLOTS[k].at(lx, lz)` da coordenadas locales (+z = hacia la plaza). Puerta MEME STREET en la entrada a 30° (entre Petryk y el 67). Sin árboles en la plaza ni en el anillo (tapaban todas las cámaras); `keepScenery` apagado en este episodio.
- **Props nuevos** (`src/scene/props_memes.js`): `house67` (casa con forma de los números 6 ladrillo rojo y 7 estuco azul, atrio de cristal), `skibidiToilet` (váter gigante con puerta, ventana y agua), `tungBat` (tronco de madera con cara enorme y bate; `knocks` = tiempos locales de cada golpe), `clockSign` ("3:00 AM"), `iceStadium` + `smallPitch` (Cold Palmer: ladrillo azul, carámbanos, focos, letrero), `landShark` (tiburón con zapatillas), `bankDuck` + `duckBank` (pato con traje en un banco con columnas), `cornField`, `roadSign` ("WELCOME TO OHIO"), `welcomeGate`.
- **Biblioteca**: clips `sixSeven` (manos alternas arriba/abajo), `coldHug` (brazos cruzados + temblor, bucle de 0,32 s) y `skibidiBop` (cabeza que se balancea); efecto `snow` en `Particles.js`; el reparto admite `scale` (cabeza gigante) y las especificaciones `headOnly` (solo cabeza y cuello). Reparto en `src/library/meme_cast.js` (`kid67`, `PALMER` con dorsal 20 y PALMER en la espalda, `ohioGuy`, `skibidiHead`).
- **Palmer**: nombre en pantalla solo como texto de la camiseta ("PALMER 20") y el letrero "COLD PALMER"; es una persona real y no se usa su cara (personaje de bloques). Gag: marca el gol y se abraza tiritando.
- Lecciones: (1) las cámaras explícitas dentro del anillo se las comían árboles y farolas: nada de árboles entre la plaza y las casas; (2) el váter necesita la cabeza a escala ≥ 5 y con cuello (si no, queda tapada por el borde); (3) el vidrio con `metalness` alto revienta el bloom con el sol: usar rugosidad ≥ 0,5; (4) el tiburón y el dueño caminan a 4,8 studs/s: la `propPath` del tiburón usa la misma velocidad para que la correa no se estire.

## Colmena (hive) — réplica de la referencia v2 (@zaylento.yt), primeros 10 s
- Entorno `hiveTree` (src/scene/hive.js): tronco R=62, 10 terrazas onduladas concéntricas (más anchas arriba), pasarela de tablas, barandilla de cuerda, flequillo de musgo, helechos/enredaderas en 8 verdes, ~1000 casas instanciadas en 14 esquemas de color (rayas/lunares), linterna de vidrio emplomado con collar turquesa festoneado, tragaluz con borde de hojas y puentes, bambú, cintas cian, bichos (libélula, mariquitas), luciérnagas, pétalos.
- Plan por segmentos: A_day (balcón), A2_up (contrapicado, sin balcón), B_night, C_street. Cámaras = pos from/to, target from/to.
- **v19: la réplica pasa a Blender/Cycles (`blender/hive/`, ver su README).** Three.js (`hive.js`) queda solo como versión ligera: retocarlo de la v7 a la v18 no bastó porque la geometría era de otro tipo.
- Lo que era en realidad la referencia: terrazas en arcos sueltos y ondulados sobre corteza (no anillos completos), casas grandes y saturadas, las "cintas cian" son cascadas, la cámara de la toma 1 es un travelling hacia atrás que cierra el zoom (la linterna no cambia de tamaño), la toma 3 orbita unos 40° y termina en fundido, la 4 es casi cenital.
- Cortes medidos: 2,60 / 4,467 / 6,317 / 8,367 / 10,267 s. Subtítulos medidos a 60 fps en `blender/hive/words.json` (Outfit ExtraBold, rebote de 0,2 s con pico de 1,5×).
- Método que funciona para copiar una referencia: medir posiciones en el fotograma, colocar la cámara con `aim()`/`unproject()`, comparar siempre lado a lado y ajustar el color por toma con `post.py fit`.
- El usuario pide fidelidad máxima: no entregar sin comparar fotograma a fotograma y decir las diferencias que queden.
- Todos los cortes son secos (el fundido S3→S4 era un error y se quitó). Para sacar fotogramas de la referencia usar ffmpeg `-ss`: `CAP_PROP_POS_MSEC` de OpenCV se equivoca (vídeo de fps variable).
- v20: las tomas de noche llevan un nivel intermedio de pasarelas (`build_low`, solo S3/S4, se construye al final para no mover el azar del resto) y las casas bajas se ven al 72 %. Un objeto con trayectoria medida solo debe verse en su intervalo (la mariquita extrapolada tapaba la linterna): revisar una tira de fotogramas de cada toma antes de entregar.
- Pendiente: toma 1 (puente izquierdo menos empinado, ramas más oscuras, flores, libélula, pelo en picos); en la linterna las filas de abajo se ven demasiado regulares, falta brillo azulado y la punta inferior es algo larga; tejado turquesa de la calle.

## Meme Street v2 (episodio `episodes/memestreet/`, idea del usuario 2026-12-20)
- Misma idea que Memes ("In this town, every house is a meme") pero en **una calle larga** (env `memeStreet`, `src/scene/memestreet.js`, iluminación `memeDusk`) con 8 casas en 4 pares: Petryk, six seven, **HUS**, Tung Tung Sahur, Cole Palmer, mewing, NPC, Press F. Sin Ohio. Sin Skibidi (no se dibuja; el usuario eligió NPC en su lugar).
- **HUS** = el meme "who's" del usuario: casa (`husHouse`, props_memestreet.js) que da un bote por cada "HUS" del narrador (4 seguidos rápidos + 1 en "jumps"), con polvo y confeti. Los botes se sincronizan con `TW(11,k)` del alineado.
- Props nuevos: `husHouse`, `mewingShop`, `npcHouse`, `funeralHome`, `streetLamp`, `stringLights`. Reparto: `src/library/memestreet_cast.js` (mewer, npc, mourner).
- Audio del usuario (85 s, un solo bloque): `narration.mp3` → `voice.flac`; `align.py` con un solo bloque (`### 01_ALL`, copia del guion en el scratchpad); EXTRA añadidas: hus, petryk, sahur, mewing, tung, sigma, npc, jawline, mourners, neighbour.
- Render: `SS=2 node tools/episode.mjs episodes/memestreet/episode.mjs --render --jobs 4 --music-db -8 --duck` → `renders/memestreet.mp4`; recomprimido a `renders/memestreet_final.mp4` (crf 23, -16.1 LUFS).
- Lección: coches aparcados y mourners en fila tapaban cámaras de acera; mantener coches entre pares de casas y colas cortas.
- Límite de contenido: no se dibujan personajes/universos protegidos (p. ej. Harry Potter, Skibidi Toilet) ni versiones "con otro nombre"; usar memes genéricos o personajes originales.
- Meme Street v2.1 (feedback del usuario): Petryk = casa-conejo (`rabbitHouse`, orejas, zanahorias, nombre PETRYK) + un niño 3D con camiseta PETRYK que lo grita (`pk`); F de la funeraria con cartel gigante luminoso en el tejado; hook = montaje rápido (~0,4 s por plano) de HUS saltando, NPC, F, 67, Tung y mewing con todo en acción (`alive()` en el episodio, tiempos locales con `S.local = true`); calle con más vida (peatones `life()`, bicis, perros, hidrantes, buzones, palomas a escala 0,28, skyline al fondo); audio acelerado 1,08× (`voice_orig.flac`/`align_orig.json` guardan el original). Salida: `renders/memestreet_final2.mp4`.

## Sport Street (idea del usuario 2026-12-22: "cada casa es un deporte"; `episodes/sportstreet/`)
- 8 casas en la misma calle larga (env `sportStreet`, memestreet.js, iluminación `champDay`, sin cartel de entrada): fútbol (gol+confeti), baloncesto (mate desde el tejado en casa-aro), boxeo (guantes gigantes + sparring en ring), surf (ola recorre la calle, surfista con `ride`), F1 de lujo (pit stop con mecánicos, ruedas que se cambian, chispas, salida), skate (rampas en el tejado, 360), tenis (pista en el tejado con partido), rugby (pila de placajes).
- Props en `props_sportstreet.js` (footballHouse, hoopHouse, boxingHouse+boxingRing, surfHouse+surfWave+surfboard, f1House+f1Car, skateHouse+skateboard, tennisHouse+racket+tennisBall, rugbyHouse+rugbyBall, hoopBall, sportBanners); reparto genérico en `library/sport_cast.js` (sin clubes, marcas ni personas reales). `basketball` choca con otro export → se llama `hoopBall`.
- Primer render solo con música (60 s): `renders/sportstreet_final.mp4`. Pendiente: guion con voz (~85 s), mejorar plano de la ola (cámara dentro de la espuma en ~25 s), personajes más grandes en skate/tenis.
- Clips 10 s de Meme Street (noche con neón, casas que reaccionan) en `episodes/streetnight` y `episodes/streetreact`; `tools/episode.mjs --sheet` no sirve sin frases de voz (usar un script de fotogramas).

## Colmena v21 y versión de 1:30
- El usuario quiere también el resto de la referencia, condensado a 1:30 aprox. (guion en `episodes/hive-ref/GUION-90s.md`). El color y la luz son lo que más le importa.
- El color se iguala por toma contra la referencia (`blender/hive/post.py fit`, hay que pasar los 16 tiempos a la vez). Más muestras de render apenas se notan; el color sí.
- El render final es 1080×1920 nativo (`ADAPT=.02 DIFF=2`, unas 6 h para 308 fotogramas en 4 núcleos).
- El archivo de referencia no tiene audio: la historia se lee de los subtítulos.
- Niebla y rayos: con moderación (`fx.AIR`). Si se pasan, suben los negros y la imagen queda lavada frente a la referencia; tras cambiar la luz hay que recalcular el color (`post.py fit`).
- Ajuste de color: fuerte en las escenas del árbol y suave en la habitación y la calle nocturna, porque el fuerte apaga los rojos y ensucia el cielo.
- Escalada: manos en las cuerdas por encima de la cabeza, nunca delante de la cara.

## The Ogre's Cold (historia ORIGINAL, 2026-12-23; `episodes/ogre-cold/`)
- El usuario pidió primero reconstruir un vídeo de otro creador con un ogro tipo Shrek; no se hizo. Aceptó una historia propia: "el ogro resfriado".
- Gorm (`src/scene/props_ogre.js`, `gorm`): rig articulado propio, piel verde moteada, nariz redonda que enrojece, orejas redondas pequeñas, brote de dos hojas en la cabeza, túnica y chaleco marrones; se anima con `keys=[[t,{param}]]` (poses y expresiones). Al usuario le interesa que no haya filamentos colgantes.
- Valle: env `ogreValley` / `ogreWinter` (`src/scene/ogrevalley.js`), iluminación `ogreWinter`. Props: ogreMill, bakeryRoof, giantPie, barrels, breadPile, ogreBroth, sneezeGust, flyingScarf (nombres `ogre*` porque `windmill`/`soupPot` ya existían).
- Audio del usuario 76,4 s; subtítulos pop1 palabra a palabra. Render: `SS=2 … --music-db -8 --duck` → `renders/ogre-cold_final.mp4`.

### The Ogre's Cold v2 (feedback del usuario: "ogro durmiendo, estilo Roblox 3D, muchas casas, todo grande, mejor luz")
- Gorm a escala 1,6, dormido de lado (`lie`, `curl`, `snore`) con ronquidos (`sleepZs`); en la ola de frío dormita sentado en el río. El molino va detrás de su cabeza (el dedo levantado toca las aspas).
- `ogrevalley.js`: ~650 casas instanciadas, 4200 árboles, campos, montañas nevadas, mercado, andamio, humo. El env devuelve `shadow {size,map,far,dist}` (nuevo `Stage.setShadow`), iluminación `ogreGold`.
- Cabezas redondeadas (`spec.headRound`, `petrykSpec(..., plain)`). Del vídeo de referencia se tomó solo el formato (gigante dormido, escala, planos aéreos, ritmo), no sus escenas.
- Salida: `renders/ogre-cold_final2.mp4`.

### The Ogre's Cold v3 (feedback: "ogro tumbado boca arriba; el pueblo y la gente viven sobre él y dentro de él y lo cuidan; todo enorme, máxima calidad")
- Gorm esculpido en Blender (`tools/blender/make_gorm.py` → `src/assets/gorm_mesh.js`), ~215 studs, boca arriba; rig y shader en `props_gormgiant.js`. Posturas por `keys`; los on/off (sail, scarf) necesitan una key de retención justo antes, porque cada valor se interpola hasta 1,1 s antes.
- Sets: `gormland.js` (gormLand/Winter/River/Dusk: casas sobre su tripa, ~3400 casas alrededor) y `gorminside.js` (pueblo en la tripa, pulmones-fuelle, corazón, garganta con sopa, sala "NOSE CONTROL"); efectos en `props_gutfx.js`.
- Lo que más transmite tamaño: plano cenital de la cara con casas al fondo, planos a ras de suelo con gente y el dedo/bota en cuadro, y la grúa final alejándose.
- Render con Mesa (el doble de rápido que SwiftShader): `GL=mesa SS=2 xvfb-run -a -s "-screen 0 1920x1080x24" node tools/episode.mjs episodes/ogre-cold/episode.mjs --render --jobs 3 --music-db -8 --duck` → `renders/ogre-cold_final3.mp4`.
- GTAO: sprites y materiales transparentes deben quedar fuera del pase de normales (si no, salen cuadros negros); ya está en `Stage.setPost`.

## Colmena, acto 6 (habitación del gigante)
- Entregado `hive-acto6-v2.mp4` (15 s, 450 fotogramas, Cycles; escena en `blender/hive/room.py`, post con `PART=room`).
- Antes de entregar, comparar cada plano con la referencia: la primera versión tenía las tijeras sin mangos a la vista y la cara del gigante cortada por el borde.
- Diferencias que quedan: pelo del gigante más oscuro, bonsái con menos casas en el tronco y hojas más pequeñas, último plano desde otro ángulo.
- Pendientes: actos 8, 7, 4, 5, 2 y 3 del guion `episodes/hive-ref/GUION-90s.md`.

## Colmena, acto 8 (final) — hecho
- `blender/hive/end.py` (usa room.py): bonsáis con puentes y mariquita, alcalde y su puesto de seta, cola del cartel "$500" y plano del protagonista con el gigante asomando (la referencia termina así; no basta con la cola).
- Comparar siempre los fotogramas de la referencia repartidos por TODO el tramo: un plano condensado se puede perder si solo se miran los primeros.
- Render interrumpido por el límite de 2 h: relanzar `seq`, salta los fotogramas ya hechos.
- Pendientes: actos 7, 4, 5, 2, 3 y montaje final.

## Big Mouth v2 (diciembre 2026)
- Pedido del usuario: personajes estilo Roblox 3D como la referencia, mucha más calidad, casas como las de la referencia, todo a lo grande y movimientos fluidos.
- Hecho en Blender (EEVEE) en `episodes/lantern/v2/`; salida `renders/big_mouth_v2.mp4` (77,5 s, 1080×1920, 30 fps, sin audio). Narración y captions palabra a palabra quedan para después.

### The Ogre's Cold v4 (feedback: "humano pero como PERSONAJE, no 100 % humano; NINGUNA casa encima; viven en su piel; todo lo que dice la narración pasa sobre su piel")
- El gigante es un personaje humano estilo película de animación: corpulento, nariz grande, orejas puntiagudas, piel lisa pintada, pelo/barba/cejas pelirrojos en volúmenes, pantalón remendado. Se genera con `tools/giant/build_giant.py` (base CC0 de MakeHuman desde pip/npm) → `src/assets/giant_data.js`; rig y gestos en `props_giant.js` (`realGiant`), altura de su piel en `giant_shape.js` (`bodyTop`, `headPoint`).
- Primera imagen: visto desde arriba, rodeado de casas y sin nada encima (`gormHook`). Después la gente vive sobre él: saludan en su cara, saltan en la barriga, recortan sus cejas, el molino en su pecho (lo gira con un dedo), el alcalde aterriza en su barba (su "pajar"), mocos sobre la gente, en el río el pueblo sigue en sus muslos, Navidad en su pecho.
- Lo que no le gustó antes: criatura demasiado poco humana (verde) y casas construidas sobre su cuerpo.
- Salida: `renders/ogre-cold_final4.mp4`.

## Aura Battles (2026-12-24; proyecto Remotion aparte en `aura-battles/`)
- Encargo del usuario con Remotion + R3F: 63 s, batallas de baile (culturista/perro, protagonista/paloma, billonario/policía, billonario/abuela). SIN voz: la graba el usuario. Solo música y efectos.
- Personajes, coreografías y música originales; de la referencia solo la técnica (pose en cada golpe, rodillas que rebotan, pie de apoyo quieto, plataforma circular).
- Los tempos caen en fotogramas exactos (13, 14, 12 y 15 por golpe). Piernas y brazos por IK: los pies no se hunden ni patinan (`npm test`).
- Render: usar `chrome-headless-shell`; el Chrome completo captura fotogramas en mosaico con varias pestañas. Pasar siempre `scripts/check.py`.

## Colmena, acto 7 (SOS) — hecho
- `blender/hive/sos.py` → `hive-acto7-v1.mp4` (10 s, 300 fotogramas, 1080p). Cortes en 1.9, 5.0, 6.6 y 7.9 s, como la referencia.
- Diferencias pendientes: calle menos detallada arriba, setas de las letras más pálidas y lisas, gente de la plataforma algo más grande y oscura.
- Aura Battles v2 (comentarios del usuario): el primer personaje hace un "twerk" cómico y pierde aura con cada golpe; el del gimnasio baila en robot. **Música**: la canción fija de "In this town" suena en la historia y se pausa en cada baile, donde entra música propia "guerrera" (tambores, trompas, gritos) clavada a los pasos. La narración está en `aura-battles/narracion.md`; la voz la graba el usuario.


## Colmena, acto 4 (ataque) — hecho
- `blender/hive/canopy.py` + `mayor.py` → `hive-acto4-v1.mp4` (15 s, 450 fotogramas, 1080p). Cortes en 2.2, 5.0, 7.2, 9.6 y 12.0 s.
- Polvo: el grano de ruido en bolas pequeñas parece palomitas; para polvo lejano usar neblina suave (`grain=False`).
- Diferencias pendientes: follaje más plano y uniforme, escamas de la bellota más redondas, hojas de metal sin mangos rojos, casa sin partirse de forma visible.

## Big Mouth v3 (2026-12-24)
- Pedido del usuario: seguir de cerca la referencia en presentación de la criatura, fluidez, pueblo, golden hour y narración; silbidos como amenaza; final con sorpresa y terror.
- Entregado: `renders/big_mouth_v3.mp4` (99,4 s). Fuente en `episodes/lantern/v3/` (`render.sh` → `audio.py` → `assemble.py`).
- Andar con IK de dos huesos y pies clavados (`Monster.walk_from`); no volver a mover la criatura deslizando.
- Ojo: hierba alta junto al objetivo cruza la pantalla; despejar el recorrido de la cámara con `clear`.
- Coste real del render en CPU: ~25 s por fotograma y proceso (~13 h en total). Pendiente la opinión del usuario.
- Sonido (pedido del usuario): efectos y música acordes a la historia, con el narrador siempre por delante. `audio.py` usa `audio/sfx/` (ElevenLabs), agacha la música bajo la voz (voz ~13 dB por encima). Entrega: `renders/big_mouth_v3_sonido.mp4`. Comprobado con Whisper: 243/246 palabras (solo falla el nombre "Lucía").
- v4 (2026-12-25): narrador **masculino** británico (voz "Silas"), relato en tercera persona; música elegida por el usuario (`audio/music.mp3`); cada "bell" de la narración suena. `renders/big_mouth_v4.mp4`. Se remonta sin re-renderizar: `audio.py` coloca cada frase en su plano y `assemble.py` rehace subtítulos.

## Colmena, actos 2, 3 y 5
- `blender/hive/life.py` (acto 2, 14 s), `rule.py` (acto 3, 8 s) y `climb.py` (acto 5, 10 s → `hive-acto5-v1.mp4`). Acabado con `PART=life|rule|climb python3 post.py seq`.
- Antes del render final, prueba de movimiento cada 10–15 fotogramas en baja resolución: así apareció una seta tapando la cámara en la calle de noche (acto 2), que las tomas sueltas no enseñaban.
- Los rayos de luz de la escalera se pintan en `post.py` (`shafts`), sin volver a renderizar.
- Diferencias pendientes del acto 5: en la toma alta los que suben se ven pequeños y claros, la escalera más amarilla y las hojas más planas y verdes que en la referencia.
- Vídeo completo montado: `hive-completo-v1.mp4` (90,0 s, 8 actos). El acto 8 se recorta en 8 fotogramas del plano final quieto para no pasar de 1:30. Actos: `hive-ref-v21`, `acto2-v1`, `acto3-v1`, `acto4-v1`, `acto5-v1`, `acto6-v2`, `acto7-v1`, `acto8-v2` (los mp4 no van en git). Sin voz ni audio.
- Aura Battles v3: voz del usuario (`aura-battles/assets/voice.mp3`, alineada en `align.json`) y su música de historia (`assets/story.mp3`, sustituye a la canción fija en este vídeo). Subtítulos pop1; escenas encajadas a las palabras (64 s); `synth.py` baja música y efectos bajo la voz (`duck.json`), `mix.py` mide la diferencia línea a línea.

- Big Mouth v5 (2026-12-25): el usuario manda **su propia grabación** como narrador (`episodes/lantern/v3/audio/voice_user.mp3`) con la misma música. Entrega `renders/big_mouth_v5.mp4`.
- Aura Battles v4 (comentario del usuario): en los bailes la música va FUERTE y al ritmo (voz solo ~1-3 dB por encima, con hueco de 1-4 kHz en la música); el vídeo EMPIEZA con su música de In This Town (v5, corrige la v4) y la música cambia justo cuando baila el primero; In This Town es la música general y se nota. Máster con ganancia fija (`scripts/master.py`), no loudnorm dinámico. Si solo cambia el sonido, se remonta sobre el vídeo ya renderizado (mix.py + master.py + ffmpeg -c:v copy).


- Big Mouth v6: al usuario le gusta el plano de la silueta ante el sol y lo quiere como gancho; pide **miedo desde el principio**. Apertura `v_hook` (`film.py --render renders/hook hook`), acabado de terror en `assemble.py` (viñeta, sacudidas, destellos de la boca) y sustos en `audio.py`. Entrega `renders/big_mouth_v6.mp4`.

- **Regla del usuario: la criatura nunca puede solaparse con casas, árboles ni personajes.** Antes de cualquier render final: `xvfb-run -a python3 check_clip.py` en `episodes/lantern/v3` (debe dar 0) y, además, mirar que en pantalla no tape la casa. Lo que sujeta en la garra se marca `['held']`.
- v7: la escena de "taller than the church bell" es de noche; música un poco más baja.
- Big Mouth v8: el usuario quiere la música entre la v6 y la v7 (-26 dB; -25 era demasiado, -27.5 poco).

## Colmena v2: repaso de todas las escenas (2026-12-26)
- Comentario del usuario sobre `hive-completo-v1`: caminan raro, la subida de la escalera es "cutre", el chico no coge bien las tijeras; quiere mucho más detalle, movimiento fluido, mejor luz y mariposas pasando. No hace falta volver a renderizar lo que ya está bien.
- **Regla: nadie se desliza ni mueve piezas rígidas.** Todo personaje usa `blender/hive/motion.py` (`rig`, `go`, `stay`, `climb`): codos y rodillas que doblan, pies clavados al suelo, torso y cabeza con vida, parpadeo.
- **Regla: lo que se sujeta se coge de verdad.** `blender/hive/hands.py` da al gigante mangas con codo, cinco dedos y tijeras con los dedos dentro de los anillos (`cut`), puño alrededor de un mango (`grip`) y mano abierta (`holding`).
- `blender/hive/fx.py`: mariposas (`flock`, trayectorias en coordenadas de pantalla, sin pasar por delante de las caras), pétalos y motas (`drift`), aire iluminado (`air`) y contraluz (`sun`). Va en todas las tomas.
- Antes del render final se hace una prueba de movimiento de todo el vídeo en baja (360 px, 15 fps).

### Colmena: balcón y protagonistas (revisión v2)
- En el balcón del acto 5 los dos amigos van **de pie sobre la tarima, delante de la barandilla** (antes flotaban fuera). Antes de un render final hay que mirar un fotograma a tamaño completo de cada plano y comprobar que los pies pisan suelo.
- El narrador y su amigo son **un solo modelo** para todos los actos (`buddy` y `friend` en `blender/hive/climb.py`): botas, bolsas en el cinturón, franjas en las mangas, pañuelo con pico; el amigo tiene ojos blancos y sonrisa abierta, como en la referencia. No crear copias por escena.
- Escalera: la mano libre pasa **por fuera de la cuerda con el codo abierto** (`climb` en `motion.py`, `wrist=.40`); si el objetivo queda cerca del hombro el brazo se arruga como un cubo. En el plano cercano el subtítulo va entre los dos (`CAPY` en `post.py`) para no tapar la cara.
- Colmena: antes de un render final, `blender/hive/clip.py` dice qué personajes se atraviesan (sin renderizar). Dos que andan juntos necesitan unas 5 unidades locales entre centros; el brazo interior no se abre hacia el otro. Corregido en actos 1, 2, 3, 5, 6 y 7.
- Colmena: una toma continua lleva **un solo ajuste de color** en `CUTS` de `post.py`; con dos se ve un salto a mitad del plano (pasaba en el paseo del acto 5 y en la ventana del 6).

- Colmena: quien pisa un suelo curvo (la rama del acto 3) toma la altura con un rayo hacia la malla (`bark` en `rule.py`), suavizada; con un plano plano los pies flotan.
- Colmena: un objeto que se lanza o se sujeta con la palma va **por delante** de ella (la moneda del alcalde), y un objeto largo (lanza, palo) no cruza nunca la cara de quien lo lleva.
- Colmena: la mariquita de los planos cercanos es `cute_lady` en `life.py`: ojos con pupila, sonrisa, mofletes, antenas amarillas y manta azul, como en la referencia. `ladybug` de `assets.py` solo sirve de lejos.
- Colmena: el render final se reparte entre varias sesiones por tramos que acaban en un cambio de plano. Los fotogramas de dos máquinas con la misma escena y los mismos ajustes son idénticos, así que se pueden mezclar.
- Colmena: el ajuste de color puede cambiar un color plano (la mariquita roja salía naranja en el balcón). Comprobar siempre el MP4 acabado, no solo el PNG; los dos planos de la mariquita usan el mismo ajuste.
- Colmena: vídeo completo v2 montado (`hive-completo-v2.mp4`, 2700 fotogramas, 90,0 s, sin audio) con los ocho `hive-actoN-v2.mp4`; al acto 8 se le quitan los 8 últimos fotogramas. Pendiente de la opinión del usuario.
- Colmena v3 con la voz del usuario (2026-12-27): *"la musica un poco alta pero que se escuche el narrador"*. Grabación de 69,8 s y el vídeo duraba 90: los planos se recortan a la voz sin acelerarlos y se alargan un poco algunas pausas (`blender/hive/voice.py`: `plan`, `part`, `mix`) → 77,0 s. Voz nivelada palabra a palabra; música ~8 dB por debajo al hablar y +3,5 dB en las pausas; -14,3 LUFS. Subtítulos con los tiempos de su voz (faster-whisper local). La voz y la música NO se suben al repo. Entrega: `hive-completo-v3-voz.mp4`. **Aprobado por el usuario: «perfecto».**

## Calidad colmena guardada para vídeos nuevos (2026-12-27)
- Encargo del usuario: *"todo lo que has aprendido creando este video podrias guardarlo para siempre aqui para crear futuros. estetica iluminacion calidad de imagen como rederizarlo. Absolutamente todo"*. Está en la skill `video-blender`, la guía `docs/BLENDER-VIDEO.md` y las herramientas de `blender/studio/`.
- **Orden de trabajo para el próximo vídeo**: idea → guion → **el usuario puede mandar la narración antes de renderizar nada** → cortes con sus palabras → escenas → prueba de movimiento → render final (*"tambien usando 3 sesiones si quieres"*) → mezcla y entrega.
- La colmena v3 es el listón de calidad: un vídeo nuevo no se entrega si queda por debajo.
- Guardar siempre la versión acabada **sin subtítulos** (`CLEAN=1` en `finish.py`).
- Los planos acabados de la colmena, sin subtítulos ni sonido, están en dos páginas privadas de artefactos del usuario: «Colmena: planos limpios, actos 1 a 4» y «… actos 5 a 8» (con `sha256.txt`). Se encuentran con `list_artifacts`; con ellas se vuelve a montar el vídeo sin renderizar.

## Ideas y giros de historia (2026-12-27)
- El usuario rechazó las diez primeras ideas: *"no me convenze porque creo que no terminas de pillar estos giros de historia"*. El fallo: los giros solo revelaban el lugar (nevera, reloj, cama). Pasó un análisis del creador de referencia; el método está en `docs/GIROS.md` y se usa **siempre** antes de proponer ideas.
- Mejor pocas ideas con giro, pista y final cerrados que muchas premisas sueltas.
- Las ideas aún no publicadas no se escriben en el repositorio, porque es público.
- El usuario quiere además ideas con *"la primera escena atractiva visualmente"*: pueblo sobre una criatura gigante en marcha, rutina absurda con minutos contados, presentación del narrador, amenaza anual y causa escondida en el propio pueblo que se arregla con un gesto. Fórmula en `docs/GIROS.md`.

## Pueblos sobre criaturas (comentario del usuario)
- «No se integran muy bien, es como artificial»: el pueblo no puede ir puesto encima como un sombrero. **El propio cuerpo tiene que ser el pueblo** (como las placas del caparazón de la tortuga de referencia).
- Colores de animal real. El lila en un animal natural no le convence.
- Transición sin corte: piel, musgo o arena, hierba y casa en una misma superficie. Las casas se excavan, brotan o usan una parte del animal como tejado, rama o bosque.
- El pueblo ocupa **todo** el lomo y repite la silueta del animal; nunca una mancha redonda con piel vacía alrededor.
- La ciudad se ve **ordenada desde arriba**, como el Eixample de Barcelona: manzanas iguales con esquinas cortadas y jardín interior, tejado continuo del mismo color, avenidas rectas, simetría y una plaza central.

## Encargos con voz propia y sonido (2026-12-27)
- El usuario graba primero la voz y después se renderiza. No hay duración máxima; mínimo 70 segundos.
- Prioridades que dio: calidad y detalle como la colmena, gancho impactante y muy visual, primera escena lo más atractiva posible. La primera imagen ya enseña lo mejor (criatura, pueblo y movimiento a la vez), no lo guarda.
- Pide efectos de sonido, por ejemplo cuando la gente se va a dormir. Se fabrican en local (campana, interruptores, ronquidos, pasos, agua) y quedan unos 14 dB por debajo de la voz en las pausas y 18 dB mientras habla.
- El render se puede repartir entre sesiones; el código de un vídeo sin publicar viaja por una página privada, no por el repositorio.
- Repasar siempre fotogramas a 1080 antes de repartir: en pequeño no se ven un mechón sobre un ojo, un pez delante de la cara, la luz que se cuela entre piedras o un gesto cortado por el borde.

## Cámara, continuidad y nitidez: reglas fijas (2026-12-27)
- El usuario pidió la cámara equilibrada: un movimiento físico, lineal y continuo por plano de 1,0–1,5 s, con un cambio del 5–12 %; cinco movimientos que se alternan. Nada de zoom digital, zoom agresivo ni cámara quieta.
- Continuidad: roturas con dos mitades reales y escombros, ningún cartel sin apoyo, textos del suelo legibles, decorados cerrados arriba y abajo, misma escala de cerca y de lejos.
- Nitidez para móvil: doble resolución, anisotropía 16, texturas de 1024 px o más, sombras de 4096, niebla 180–450, exposición 1,05, sin bloom ni desenfoque, PNG y CRF 14 con techo de 20 Mb/s.
- «In this town» no cambia (perfil `classic`). Límites técnicos: x264 no admite CRF y bitrate fijo a la vez (el bitrate queda como techo) y three r187 ya no tiene `PCFSoftShadowMap` (el suave es `PCFShadowMap`).
- Mirar siempre la hoja de contactos: cumplir los números no basta. En la primera prueba había una nuca, un brazo y una grada delante de la cara; de ahí salió el explorador de cámara.

## Segundo vídeo con voz propia (2026-12-28)
- Terminado con la calidad de la colmena: 128,8 s, 50 planos, repartido entre siete máquinas. Sin música, porque el usuario no la mandó: ofrecerla al entregar. Opinión del usuario: *"solo le cambiaria el hook (...) el resto bien"*.
- **La primera toma va de lejos**: *"que sea una toma como la de la tortuga (...) mas de lejos y que se vea todo"*. Desde el primer fotograma se ve la criatura **entera**, casi de frente y desde arriba, centrada y ocupando dos tercios del ancho, con mucho mar alrededor, horizonte arriba y estela blanca curva detrás. Nunca empezar con un primer plano del ojo o del costado cortado; el acercamiento viene después.
- **La apertura es un acercamiento hasta la cara, y el corte llega con la frase** (corregido con su vídeo de referencia; la versión a ritmo constante cortada en el segundo 2 no le gustó: *"hace un corte un poco brusco (...) que se acerque más"*). La criatura empieza pequeña (la mitad del ancho) con mucho mar; la cámara arranca suave, vuela hacia la cara y **frena antes del corte**, con la cabeza a más de la mitad del ancho. Se corta cuando acaba la frase del gancho (unos 3 s), **nunca a mitad de frase ni con la cámara en marcha**. La segunda toma es muy distinta (desde detrás y arriba, criatura entera) y casi quieta.
- **Música de siempre**: la canción de fondo que el usuario adjunta en cada vídeo (la misma de «In this town»). Va en todos los vídeos aunque no lo repita: unos 10 dB por debajo de la voz mientras habla, 3,5 dB más en las pausas y fundido final de 1,6 s.
- Los fallos encontrados al revisar están en la tabla de errores de `docs/BLENDER-VIDEO.md`, y el montaje por trozos en su sección 14.

## Salto a nivel cine (2026-12-29)
- El segundo vídeo con voz propia queda **aprobado** en su versión 4 (*"Apruebo el vídeo anterior"*): la apertura que frena en la cara y corta al acabar la frase es la buena.
- Encargo permanente: aprendizaje **acumulativo y automático**, sin que tenga que repetir instrucciones y sin borrar lo anterior. El protocolo está en la skill `video-blender`.
- Quiere piezas *"verdaderamente asombrosas"* para su inmobiliaria: ideas de director creativo, ambiciosas, *"no te limites a los típicos vídeos inmobiliarios"*. Cada propuesta lleva concepto, desarrollo visual, cámara y efectos, sorpresa, ejecución técnica y por qué impacta.
- Orden que pidió: analizar la referencia, guardar lo aprendido y presentar propuestas. **No generar vídeo hasta que elija.**
- Lo aprendido de la referencia está en `docs/CINE.md`: calma casi siempre, pocos vuelos enormes, cortes en las palabras y silencio antes del golpe.
- De las seis propuestas eligió la segunda (*"la 2 me gusta"*). Primera imagen clave fotorrealista hecha; código en `renders/` porque la idea no está publicada. Técnica en `docs/CINE.md`, sección 9.
- **Corrección (2026-12-29)** al ver la imagen fotorrealista: *"cual seria la historia porque esto no se parece al video de referencia"*. Causa: se probó el acabado de foto antes de tener historia, y se perdió lo que hace fuerte a la referencia. Reglas: **primero la historia completa con giro, después las imágenes**; las piezas inmobiliarias también llevan personajes, emoción y narración; el estilo es el de la referencia (personajes de bloques, color intenso, mundo imposible), no el fotorrealismo, salvo que él lo pida.
- **Lo que más le impresiona de la referencia son los mundos** (2026-12-29): *"quiero que te fijes en el video, lo impresionante que es cómo están hechos los mundos"*. Cada propuesta nueva empieza por un mundo imposible, denso y con color propio, y se enseña **en imagen**, no solo contada. Reglas en `docs/CINE.md`, sección 10.
- **Mundo elegido** (2026-12-29): *"seguimos con este mundo"*. Orden pedido por él: guion y narración antes de más imágenes. El texto vive en `renders/` porque la historia no está publicada.
- **Voz de la narración** (2026-12-29): *"que la voz sea dinámica y no muy calmada porque si no aburre"*. Con energía, ritmo rápido, contraste entre frases y pausas cortas; nada de tono plano o susurrado largo. El prompt de voz se entrega **todo junto en un solo bloque** para copiar.
- (2026-12-29) El usuario: *"con la skill nueva quiero hacer este tipo de videos"*; eligió una **idea nueva de In This Town** con `video-blender`. Las ideas sin publicar no se apuntan aquí.
- (2026-12-29) El usuario mandó de nuevo la referencia: *"que la mires fotograma por fotograma (...) que integres todo (...) sobre todo la calidad de la imagen, iluminación"*; lo impresionante para él: la trama planteada en el segundo 5, los dos mundos chocando y la cámara del primer segundo. Quiere ideas propias, no una réplica. Notas en `docs/CINE.md`, sección 11.
- (2026-12-29) Elegida historia para el siguiente vídeo con `video-blender`; narración escrita, en `renders/` (sin publicar). Falta la voz del usuario.
- (2026-12-29) Imagen de mundo rechazada: *"yo me imagino una ciudad muy grande y detallada con decoración de navidad y que cae la casa del cielo muy bruscamente, el chico ya dentro de las calles, no fuera"*. Causa: vista desde un tejado, lejana y quieta. Regla: el protagonista está a pie de calle, la acción viene hacia él, la ciudad le rodea; lo que cae, cae con violencia (desenfoque de movimiento, escombros, temblor de cámara).
- (2026-12-29) Segunda imagen rechazada: *"me imaginaba que caen muchas casas, un plano general donde se vea la parte de arriba de las casas que van a caer, como dos mundos; y cuando dice que ha caído una chica, un enfoque de muy lejos hacia allí, mucho más detallado; los personajes no me gustan nada, parecen sin renderizar"*. Causa: un solo plano cercano, una sola casa y muñecos de cajas sin pulir. Reglas: gancho = plano enorme de dos mundos con muchas cosas cayendo + zambullida hasta la cara; personajes con bordes redondeados suaves, ojos con brillo, pelo de mechones, ropa con dibujo y manos con dedos; nunca cajas planas.


## Tercera historia con voz propia (2026-12-29)
- Encargo con la voz grabada: *"renderízalo al máximo detalle posible, no te dejes nada. Revisa todo lo aprendido y haz lo que ya sabes. Utiliza tus sesiones si quieres"*. Con la voz en la mano se produce entero, sin más preguntas, y se puede repartir entre sesiones.
- El código y la historia viven en `renders/` y en una página privada hasta que el vídeo salga. Lo aprendido está en `docs/CINE.md`, sección 11.
- Regla de trabajo: el final no se lanza sin mirar antes un fotograma a tamaño real de cada decorado.
- (2026-12-30) Visto el vídeo entero: *"me gusta bastante, solo retocaría el hook"*. **Hook que quiere**: *"un poco más impactante, como que la cámara esté dentro de la calle, como si fuera una persona"*, y que la acción pase muy rápido, en unos 3 segundos. Regla: el gancho se vive **desde dentro, a la altura de los ojos**, con la acción ya empezada en el primer fotograma y repetida cada vez más cerca; la vista general bonita desde fuera le sabe a poco.
- (2026-12-30) *"hay como pequeños silencios que se pueden recortar un poco mejor"*. Regla: las pausas entre frases se dejan en unos 0,32 s (0,5 s antes de un golpe) **antes de entregar**. Herramienta: `blender/studio/tighten.py`.
- (2026-12-30) Visto el hook en primera persona: *"un poco mejor, pero repetitivo los primeros 3-4 segundos (...) muy plano, porque las primeras escenas son bastante iguales (...) no retiene"*. Propone cambiar de perspectiva, una desde lo más alto, una mano larguísima. Causa: la misma acción tres veces desde el mismo sitio. **Regla: en los primeros 5 segundos, cada trozo de frase enseña un punto de vista distinto** (dentro, desde lo más alto, contra la cámara, interior con personajes) y cada uno añade información; repetir la acción más cerca no cuenta como cambio.
- (2026-12-30) Hook de cuatro perspectivas: aprobado. Pide quitar dos frases del arranque: *"así es más dinámico, sobra. El resto me parece perfecto"*. **Regla: en el hook, solo las palabras que cuentan el hecho imposible.** Fuera cuándo ocurre, cada cuánto y las coletillas de remate; esos datos se dan después. Al escribir una narración, leer la primera frase sin cada inciso: si se entiende igual, el inciso se quita antes de grabar.
- (2026-12-29) *"ahora sí es más o menos lo que me imaginaba"*. Pide: pueblos más impresionantes (sobre todo el de abajo: plaza, árbol gigante, noria, catedral, río con puentes, montañas) y **abrir desde fuera del mundo**: dos mundos o uno partido en dos, chocando, como la primera imagen de la referencia. Hecho como un mundo partido atado por cuerdas doradas.
- (2026-12-30) Render final repartido: lo aprendido está en `docs/CINE.md`, «Lo que salió al renderizar el final». Lo principal: los gestos se prueban en sus extremos y los fallos pequeños se arreglan por recuadro.
- (2026-12-29) Rechazado el gancho con planetas inventados y cuerdas: quiere **dos planetas Tierra de verdad** (el segundo puede variar), casi rozándose y con una unión clara (como la referencia); al entrar, **muchísimas casas cayendo** y la cámara **sigue la casa de la chica hasta el suelo** con una buena animación de golpe; luego, según la narración. Solo el hook por ahora. Permite abrir más sesiones de render si hacen falta. Texturas: Natural Earth (paquete `basemap_data` de PyPI, dominio público).

## 2026-12-29 · Gancho con planetas
- «vale me gusta pero que la tierra humana se le vean mas continentes sabes mas detalles»: un planeta «Tierra» tiene que reconocerse al instante. Causa: las nubes tapaban la tierra y se veía poco continente. Regla: nubes finas sobre tierra, continentes grandes de cara a la cámara y costas marcadas.
- «cuando hayas acabado de enviarme el hook puedes renderizar el resto sin que te lo pida»: tras entregar el gancho, seguir con el resto del vídeo sin esperar permiso.

### 2026-12-30 · Retoques tras ver el gancho y parte del render
- Comentario: *"los pueblos de las casas no están muy bien renderizados por el estilo (...) que sea como casas más ordenadas y más bonitas, y las de arriba también"*. Causa: ciudad densa con casas giradas al azar y luz de atardecer con niebla; se lee como ruido. Regla: pueblo en manzanas y filas rectas, fachadas bonitas y repetidas con variación, calles limpias, plaza central (mirar la referencia del usuario antes de construir).
- *"los dos mundos ya estén como chocando (...) en el segundo 0,2 o 0,5 se vea la fricción, como chocan, y unas chispas"*. Regla: el choque y las chispas van en el primer medio segundo, no después.
- *"las casas que ahora caen muy desproporcionadas y mal renderizadas, pues que caigan rectas, así, pum (...) como si ya tuvieran un lugar asignado"*. Regla: caen verticales, sin girar, a escala del pueblo, cada una a su solar.
- *"el zoom como siguiendo la caída de arriba abajo"*, no como si la casa estuviera quieta: la cámara cae con la casa y el fondo corre hacia arriba.
- *"como un poco oscuro y no muy nítido (...) hay detalle pero no se distingue"*. Regla: luz de día clara, contraste, poca niebla y poco brillo, resolución suficiente para que se distinga el detalle.
- Ante un cambio de estilo, enseñar fotogramas fijos y esperar el visto bueno antes de renderizar el vídeo.

### 2026-12-30 · Pueblo nuevo rechazado
- *"no me convence demasiado (...) el pueblo quiero que sea estilo el vídeo que te he enviado (La mano) (...) también tienes que ponerlo de arriba (...) muy bien renderizado (...) el máximo de detalle (...) que las casas caigan de mejor manera y más bien renderizadas"*. Causa: rehice la ciudad con casas pequeñas y simples en vez de partir de la ciudad ya aprobada. Regla: cuando haya una ciudad o pieza aprobada en otro vídeo, se reutiliza su código (no se imita de memoria): edificios altos con mansardas, cúpulas, balcones, jardineras, torres, calles con coches y nubes; dos ciudades iguales en calidad, arriba y abajo; lo que cae usa los mismos edificios, con todo su detalle.

### 2026-12-30 · Dos ciudades con el código de la ciudad ya aprobada
- *"perfecto, y también cambia el hook de los mundos (...) mándame la imagen o el hook completo"*. Montaje que funcionó para las imágenes: reutilizar la ciudad aprobada, copiarla girada arriba (sin proyectar sombra), sol desde abajo para la de arriba, jardines en los patios, y que caigan los mismos edificios enteros, de pie, dejando su solar marcado. El código de la ciudad no se sube al repositorio.

### 2026-12-30 · El gancho sigue el movimiento de la referencia
- Las imágenes de las dos ciudades: *"mucho mejor"*. Pide, mirando una referencia nueva: cámara con finta (izquierda, diagonal a la derecha y dentro del mundo), a los 2 s la casa de la chica cayendo, hacia el segundo 3 volver al espacio y ver los mundos acercarse poco a poco hasta chocar (ahí irá la narración que explica por qué), y hacia el 7 alguien que mira arriba y ve el otro mundo. *"olvida la narración porque a lo mejor haremos otra"*, *"lo máximo detallado posible"*. Regla: copiar el ritmo y el lenguaje de cámara, con historia y personajes propios; el mundo de arriba con color propio (rosas y lilas) para que se distinga.

## 2026-12-30 · Arranque entregado (cámara de la referencia)
- Pedido: «fíjate mucho en el vídeo de referencia… hazlo lo máximo detallado posible»; la narración se deja para después.
- Fallo visto al revisar (antes de entregar): una cámara que cae pegada a la casa la hace parecer quieta. Causa: cámara y casa bajaban a la vez y la casa nunca tocaba suelo. Arreglo: la cámara sigue la caída solo en parte, la casa aterriza en su parcela marcada (polvo y rebote) y después se entra en la ventana.
- Otro fallo: al subir la mirada, geometría pegada al objetivo tapaba el encuadre. Revisar siempre los fotogramas de los giros de cámara, no solo una muestra suelta.

## 2026-12-30 · Retoques al arranque (fluidez y calidad)
- «el movimiento del principio es bastante brusco y un poco rápido… más suave, más fluido»; «estos giros muy fluidos, con delicadeza»: curvas continuas, giros amplios y lentos, y entre planos fundidos suaves a través de nube; nada de destellos blancos ni barridos de zoom fuertes.
- «el zoom… se ve muy poco a la persona… que vaya directamente a la chica y que siga cómo cae la casa de arriba al suelo… que impacte»: primer plano del personaje durante la caída, abrir para ver el impacto y volver a él; nubes quietas en el aire para que se note la velocidad.
- «cuando miras arriba… un poco más cerca el mundo del revés»: distancia entre suelos 270 → 200 m.
- «mucho mejor renderizado… no se ven tan bien como el vídeo de antes»: causa doble, render a media resolución ampliado y un color propio que lavaba el cielo y aplanaba fachadas. Partir siempre de la luz del vídeo aprobado, comparar lado a lado y entregar el final a 1080 nativo.

## 2026-12-30 · Historia: gancho y giro
- «dilo en el hook… puede durar más la historia. Dale un giro más inesperado y que sea impactante en el amor»: en historias de amor, la primera frase dice ya el enamoramiento y la pérdida con fecha; el giro tiene que cambiar el sentido de lo visto y golpear en la relación, no en el mecanismo. La duración puede crecer si el giro lo pide.
- Antes de renderizar una historia nueva, pasarle el guion con su traducción y esperar el sí.
- (mismo día) «no quiero datos innecesarios que no aportan mucho, sobre todo en el hook… que la historia se entienda fácil porque no la termino de entender»: cada frase tiene que hacer avanzar la historia; nada de chistes ni detalles de adorno al principio; el giro se cuenta con palabras llanas, sin contar pistas ni números que haya que descifrar.
- (mismo día) «quiero que se viva más estos días que quedan… al final el padre retrocede el tiempo una vez y ya no la conoce más… al final como que se despiden entre lágrimas»: sin bucles ni trucos; el peso está en los días compartidos (escenas concretas de los dos), los dos ayudan a construir la solución junto a alguien del otro mundo, despedida con lágrimas y un final sencillo en el que él ya no la recuerda.
- (mismo día) «me gusta mucho hasta que comiences a decir día 1, día 2… que vaya pasando como si fuera todo en un día… después del hook, lo del padre ya directamente… sobre todo muy emotivo, la despedida… lo de los 2 platos me parece muy bien»: no marcar el paso del tiempo con rótulos; del gancho al problema y al plan sin rodeos; la despedida con espacio propio; rematar con un gesto cotidiano (los dos platos).

## 2026-12-30 · Hook: fusión en el espacio
- «cuando dices merging, haz otra animación, no la de que chocan y salen chispas, sino como la referencia… grietas… se vea como se va fusionando… y solo uno sobrevivirá… en el espacio haz alguna referencia»: cada frase del gancho tiene su imagen literal. Fusión = los mundos se meten uno en otro con grietas encendidas que salen del punto de contacto y rocas; «solo uno sobrevive» = el otro se rompe y lo absorbe. «La primera animación me parece mucho más buena, más fluida»: conservarla.
- «cuando dices fell from her world… animación de mirar hacia arriba y que caiga alguna casa»: el personaje mira arriba y se ve la casa soltarse del otro mundo.

## 2026-12-30 · Tercer vídeo con voz propia, aprobado en su versión 5
- *"Vale, muchas gracias. Todo lo que has aprendido, guárdalo en la skill, en el cerebro, la biblioteca de movimientos, en todo"*. Guardado en: `blender/studio/moves.py`, `rephrase.py` y `sounds.py`; receta `hookFourViews`; `STYLE.md`, `CINE.md`, `MOTION.md`, `BLENDER-VIDEO.md` §15 y las dos skills.
- Camino del gancho, para no repetirlo: vista general bonita (floja) → primera persona con la misma acción tres veces (repetitivo) → **cuatro puntos de vista** (bien) → **la misma idea sin incisos en la frase** (aprobado). La próxima vez se empieza por el último paso.
- Cuando pide cambiar solo una parte, el resto tiene que quedar **idéntico**, y se le dice.
- Mientras se renderiza algo largo, enviarle una imagen con los planos nuevos para que pueda corregir pronto.

## 2026-12-30 · Formato que quiere ahora: animal gigante y humanos diminutos
- *"ahora se llevan mucho… hay un animal y estos mini humanos… ayudan a este animal"*, *"va explicando cualquier tontería, pero sobre todo es esto que atrapa a la gente… que es esto más simple"*. Quiere que integre las historias y el estilo de las dos referencias, con otro animal «guapo», de tierra o de mar, elegido por mí.
- Fórmula medida en `docs/GIROS.md` («El animal gigante y su pueblo diminuto»). Una idea simple de una frase vale más que una trama complicada.
- (mismo día) El camaleón lo descartó: *"esta del camaleón ya la han hecho"*. Antes de proponer, evitar animales y mecánicas ya vistos (lobo, pez linterna, camaleón) y avisar de que no se puede garantizar que una idea no exista.

## 2026-12-30 · Hook: copiar la referencia plano a plano
- «el primer zoom lo haces enfocando como a la tierra… hazlo como en la referencia»: el primer zoom va recto al PUNTO DE CHOQUE (los dos mundos crecen igual arriba y abajo), acelera sin parar, destello, y sigue con desenfoque radial hasta la chica. No girar hacia un planeta.
- «sigues a la casa que cae y después paseando y mirando hacia arriba, y que la ciudad va acercándose»: la ciudad de arriba baja de verdad durante el paseo.
- «que se vean las grietas muy bien calibradas… como que se deshace el mundo hacia adentro… este efecto no, porque es que no hace nada»: choque de noche y de cerca, grietas ramificadas como ríos que crecen desde el contacto (no celdas), luces de ciudad; después el otro mundo se deforma y se vierte dentro del nuestro. Encoger una esfera y soltar rocas no cuenta como efecto.
- Fallo de proceso: se miró la referencia a 2 imágenes por segundo; para copiar un movimiento de cámara hay que mirarlo a 15.
- Al derretir o fundir un mundo: con emisión y resplandor altos sale una mancha blanca sin detalle. Emisión solo en las vetas, nubes que se desvanecen y cámara algo alta para ver por dónde entra. Revisar los fotogramas del medio antes de montar.
- (mismo día) *"haría como estilo que las personas forman el animal… la del canguro está bien pero dime otras"*: el animal gigante tiene que estar **hecho de personas** (como el lobo), no ser un animal que ellas cuidan.
- (mismo día) Dragón: *"sí que me gusta, pero se tendría que renderizar mucho más… desde fuera no parece que haya personas, pero al que se acerca sí… todo lo de alrededor mucho mejor… máxima calidad"*. Ver `docs/GIROS.md`.

## 2026-12-31 · Hook: desplazamiento, choque que se vea y máxima calidad
- *"el zoom lo haces muy bien en el medio de los dos planetas. Esto lo quiero igual"* y *"antes me hacías como un desplazamiento a la izquierda y adentro… que los dos mundos se estén como chocando también un poco"*: antes del zoom, desplazamiento lateral, el choque (chispas moderadas, los dos se funden un poco) y foco en él; movimientos muy fluidos. Quitar el choque al hacer el zoom recto fue un error: al corregir una cosa no se pierde lo que ya gustaba.
- *"que las casas están como acercándose, que sea como un poco más bonito todo… ahora no se ve muy bien"*: dos mundos con colores distintos (abajo cálido, arriba lila), cielo entre ambos al empezar que se va cerrando, y el personaje entero en cuadro.
- Grietas y derretido: aprobados (*"esto ya lo has hecho bien… ya me gusta"*).
- *"que lo renderices a la máxima calidad, solo este hook, y utiliza las sesiones que quieras… así ya te voy diciendo lo que falla"*. Voz provisional de momento.
- Fallo técnico: en una secuencia, escalar partículas multiplicando su escala anterior las hace crecer sin control (los fotogramas sueltos no lo enseñan). Probar siempre la secuencia entera en pequeño antes del render grande.
- (mismo día) Aprobó el aspecto del dragón *"porque es una imagen"*: en el vídeo espera mucho más render y **sobre todo cada persona** con más detalle.
- (mismo día, voz del dragón) *"renderízalo al detalle máximo… como enseña a los personajes y después a los personajes de dentro… cambios de escena cada 0,7-1,5 segundos. Un hook impactante y dinámico"*. Para este formato esta regla de cortes sustituye a la de cortar solo al acabar la frase.
- (dragón, gancho de prueba) Técnica que funcionó: plano lejano con escamas, plano cercano con personas, personajes de `assets.person` + `motion.py` para los de dentro, rig de cabeza/mandíbula/alas por pivotes. Ojo: con el terreno ondulado hay que poner la cámara sobre la altura del suelo (si no, sale negro) y quitar la hierba pegada al objetivo.
- (2026-12-31) Gancho de prueba del dragón rechazado: *"no me gusta nada la calidad"*, sobre todo el dragón. Quiere: dragón **volando** con animación de vuelo → cámara directa a la piel con personajes **mucho más animados** → en «burn villages» un **pueblo bonito** y atractivo (vale la biblioteca) → todo muy bien renderizado y más creativo. Causa del fallo: dragón hecho de bolas, sentado, luz plana de mediodía y prueba a baja resolución.
- (2026-12-31) Segunda versión del gancho (dragón volando al atardecer, piel con personajes animados, pueblo nuevo) entregada en imágenes 1080 para aprobar **antes** de animar. Receta en `docs/CINE.md`. Regla: enseñar primero imágenes a calidad final; nunca una prueba a baja resolución como muestra de calidad.
- (2026-12-31) Animal de personas: *todos iguales, mismo tamaño, bien colocados y en orden*; de lejos piel fina y limpia. Pueblo con puente aprobado ("sí me parece mejor"), con más casas y detalle. Sobre la V3 dijo: *"aún no renderices nada, pero las imágenes en alta calidad las quiero"* → no animar hasta que apruebe las imágenes.

- 2026-12-31 · Hook en máxima calidad: en los planos donde el personaje camina abajo del encuadre, el subtítulo a y=0.72 le tapaba la cabeza; en esos planos va a y=0.42. Comprobar la posición del subtítulo plano a plano antes de entregar. Render repartido en 6 (394 fotogramas 1080×1920, 24 spp): unas 4 h y media.

## 2027-01-01 · Vídeo completo con su voz
- *"el hook hace un pequeño desplazamiento a la izquierda y se queda un poco parado y después el zoom hacia dentro… que no se quede parado. Izquierda y adelante ya"*: la cámara nunca se para entre dos movimientos. Causa: las claves de cámara dejaban casi un segundo casi quieto antes del empujón.
- *"que no haya vacíos de la voz, que sea todo dinámico"*.
- *"Las grietas cuando chocan los mundos haz como temblor o algo (como la referencia, tiene que ser súper profesional e impactante)"*: el choque se siente: sacudida de cámara, golpes de luz y sonido.
- Manda la narración con la música ya mezclada: no se le añade otra música. El vídeo completo dura como mínimo 1 minuto.
- (2026-12-31) Pidió: dragón en un **valle** más impactante, gancho y todo **más impactante**, mejor calidad de render y personajes **3D Roblox** como los de las referencias, todos iguales. Aplica a cualquier vídeo de este formato.
- (2026-12-31) Nueva línea, antes de retomar la de los animales: vídeos «Toda mi ciudad…» (la ciudad entera sujeta por personajes que duermen, comen y sobreviven así, con órdenes a gritos). Fórmula en `docs/GIROS.md`. Quiere que sea muy creativo y elegir entre opciones.

- 2027-01-02 · Historia completa (1.531 fotogramas 1080×1920, 16 spp, interiores y azotea): unas 7 h repartida en 6 (unos 90 s por fotograma). Devolver cada parte como mp4 CRF 15 descarga cinco veces menos que fotogramas sueltos; pasar también la parte local por la misma codificación para que no parpadee.
- (2027-01-01) «Toda mi ciudad aguanta el cielo»: fotos del gancho aprobadas, voz entregada (86 s). Pide renderizar todo «super bien», sobre todo el gancho, máxima calidad, personas y movimiento muy bien hechos, revisando lo aprendido y las referencias de movimiento.

- 2027-01-01 (vídeo del cielo): aprobado repartir el render en 10 sesiones. Pide: el pueblo de arriba bien renderizado y bonito (reutilizar el constructor de pueblo detallado: tejas, ventanas con luz, flores, árboles, torre); cuidar sobre todo el gancho y las grietas. Lección: una grieta de cielo no se ve con cintas planas; necesita borde quebrado a varias escalas, paredes con grosor, filo de luz y luz interior a trozos, y de cerca sin láminas grandes.

- 2027-01-01: al repartir un render solo arrancaron 3 sesiones a la vez (de la 4.ª en adelante, «refused for a limit»). Repartir en 3 y encadenar varios tramos por sesión.

## 2027-01-02 · Render repartido en 10 tramos (2610 fotogramas, Cycles CPU)
- Funciona: un tramo de 261 fotogramas por sesión (2 procesos, paso 2), MP4 crf 13 por tramo, partes de 3,9 MB en un artefacto privado con su sha256 (si el servidor rechaza el MP4 crudo, ir en gzip). Un tramo tarda unas 7 h; solo algunas sesiones arrancan a la vez, así que se encadenan. Los comandos de fondo mueren a las 2 h: hacerlo por bloques que se puedan reanudar.
- Antes de entregar, escanear todos los tramos buscando fotogramas lisos (desviación < 8): si la cámara atraviesa una malla de nube salen 4 fotogramas de un color plano. Se arregla en el montaje con un velo blanco cruzado, sin volver a renderizar; mejor aún, que la cámara no entre en la malla.
- 2027-01-02, el usuario: «hay un momento del vídeo que no hay narración, ¿no?». La voz estaba entera, pero el alineado había dejado una palabra con duración 0 y 0,7 s tarde (quedaba un hueco sin subtítulo mientras hablaba). Antes de entregar, comprobar: ninguna palabra con duración 0, ningún subtítulo sobre silencio y ningún tramo de voz de más de 0,3 s sin subtítulo.
