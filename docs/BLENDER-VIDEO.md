# Vídeo con calidad de colmena: todo lo aprendido

Guía completa del vídeo «In this town, we live inside a tree» (`hive-completo-v3-voz.mp4`, 77 s, aprobado el 2026-12-27). El flujo de trabajo está en `.claude/skills/video-blender/SKILL.md`; aquí está el **por qué** y los **valores exactos**. El código es la fuente de verdad: si algo no coincide, manda el código.

## 1. Qué hace que se vea así
Por orden de importancia, según lo que cambió la opinión del usuario:

1. **Geometría rica y con volumen real.** Tejados con bolas, puertas con tablas y pomo, ventanas con cruceta, setas con lunares, hojas con nervios en relieve. Bordes siempre redondeados (`box(..., b=.03–.1)`). Un cubo liso delata el vídeo barato.
2. **Color.** Saturado y cálido: ámbar y naranja de base, muchos verdes distintos, y acentos pequeños de cian, magenta y violeta. Es lo primero que nota el usuario, más que las muestras de render.
3. **Luz.** Sol cálido con sombra definida + ambiente crema claro + contraluz que dibuja el borde de los personajes. De noche los colores salen de setas y faroles, y las caras siguen iluminadas.
4. **Capas de profundidad.** Algo cerca (seta, barandilla), los personajes en medio, casas detrás y dos capas de follaje: clara delante, oscura y azulada al fondo.
5. **El aire tiene vida.** Mariposas, pétalos, motas y rayos de luz en todas las tomas, con moderación.
6. **Movimiento con peso.** Pies clavados, codos y rodillas que doblan, respiración, parpadeo, rebote al terminar un gesto.

Más muestras de render casi no se notan. Primero se arregla lo anterior.

## 2. Formato
| | Valor |
|---|---|
| Imagen | 1080×1920 nativo, 30 fps, H.264 crf 16, `preset slow`, yuv420p, bt709 |
| Duración | 65–80 s; nunca más de 1:30 |
| Planos | 39 en 77 s; media de 2 s (de 1,1 a 4,8 s) |
| Cortes | secos, sobre la primera palabra del plano (70 ms antes) |
| Subtítulos | una palabra; Outfit ExtraBold (`caption.ttf`, licencia OFL); amarillo-lima RGB `(222, 255, 0)`; contorno negro de 0,95 % del ancho y sombra; tamaño 9,9 % del ancho |
| Posición | centro al 73,35 % de la altura; se cambia por plano con `caption` si tapa una cara |
| Pop | 0,2 s: escala .39 → .78 → 1.16 → 1.4 → **1.5** → 1.24 → 1.02 → 1, medido a 60 fps |

## 3. Colores medidos del vídeo final
Guardados en `blender/studio/looks.json` (33 percentiles de L, a y b por aspecto). Sirven para dar el mismo color a una escena nueva sin vídeo de referencia. Luminosidad L de 0 a 100 en sombras / medio / luces; croma = intensidad media del color.

| Aspecto | Planos | L sombras / medio / luces | Croma | Tonos |
|---|---|---|---|---|
| `tree_day` | S1, H1, H2, H6, H7, B1 | 27 / 49 / 83 | 48 | ámbar 61 %, rojo-naranja 14 %, amarillo-verde 13 % |
| `skylight` | S2 | 31 / 54 / 95 | 38 | ámbar 64 %, amarillo-verde 15 % |
| `tree_night` | S3, S4 | 7 / 28 / 75 | 31 | rojo-naranja 34 %, ámbar 18 %, turquesa y cian 16 % |
| `village_street` | S5 | 27 / 57 / 87 | 53 | ámbar 64 %, rojo-naranja 19 % |
| `leaf_farm` | H3, H4, B5 | 42 / 71 / 92 | 66 | amarillo-verde 50 %, ámbar 29 %, verde 14 % |
| `forest_day` | A1, A2, A3, A5, A6, F4 | 40 / 70 / 92 | 52 | ámbar 41 %, amarillo-verde 23 %, verde 17 % |
| `wood_warm` | F1, F2, F3, A4 | 32 / 58 / 85 | 58 | ámbar 45 %, rojo-naranja 39 % |
| `climb_deep` | B2, B3 | 40 / 60 / 85 | 43 | ámbar 68 %, amarillo-verde 13 % |
| `night_glow` | H5, G1 | 20 / 40 / 87 | 36 | rojo-naranja 37 %, cian y turquesa 30 % |
| `night_forest` | G2 | 15 / 35 / 74 | 40 | ámbar 40 %, verdes 33 % |
| `room_window` | R1, E1, G4 | 35 / 66 / 92 | 44 | rojo-naranja 36 %, ámbar 35 %, cian 10 % |
| `room_face` | R3, R4, G3, G5 | 31 / 69 / 91 | 45 | rojo-naranja 45 %, ámbar 37 %, cian 7 % |
| `room_corner` | R5 | 27 / 55 / 85 | 40 | ámbar 49 %, rojo-naranja 34 % |
| `room_booth` | E2, E3, E4 | 37 / 66 / 92 | 50 | rojo-naranja 42 %, ámbar 40 % |

Lectura rápida: de día el tono medio está entre 50 y 70 y las luces llegan a 85–92 sin quemarse; de noche baja a 28–40, pero **siempre hay zonas a 75–87**. El croma no baja de 31.

`strength`: 0,35 por defecto; 0,25 de noche o con muchos acentos saturados; 0,5–0,8 solo si la paleta es casi igual a la del aspecto elegido. Demasiada fuerza apaga los rojos y los turquesas y ensucia el cielo.

### Paleta de materiales
| Qué | Colores |
|---|---|
| Tablones | `#c87a24 #de9434 #b4661c #eca844`, canto `#b85c14`, postes `#e08018`, cuerda `#fff0c4` |
| Corteza | oscuro `#4a2408`, medio `#96561a`, claro `#dc9a48` |
| Hojas cercanas | `#62b81c #86cc2c #3c9418 #a8d840 #247014` |
| Hojas del fondo | `#4a9c3c #6aa878 #3c8458` |
| Casas | `#f5b81c` amarillo, `#b4561c` bellota, `#d8641c` naranja, `#e0389a` rosa, `#d81f2c` rojo, `#2a7ae0` azul, `#7a36d8` violeta |
| Puerta | turquesa `#0e9488` |
| Setas que brillan | `#22d8f4 #4ae4f0` (emisión .55), más rosa, violeta, naranja |
| Piel | `#e8b088`, `#b87448`; gigante `#f8bc84` |
| Ropa | naranja `#e8641c`, violeta `#9a28c8`, azul `#2a60d8`, verde `#3cb41c`, rosa `#e83c8a`, cian `#18b8c8` |
| Pétalos y motas | `#ffd850 #ff9ac8 #a8e040` de día; `#ffe08a #7af0ff` de noche, brillando |

Cada material lleva una variación de ruido del 5–20 % (`var`) y un poco de emisión (.05–.1) para que las sombras no se queden muertas.

## 4. Luz
Transformación de color **Standard**, sin *look* (ni Filmic ni AgX: apagan los colores). Los tres montajes están listos en `RIGS_` de `blender/studio/scene.py`:

| Montaje | Ambiente | Lámparas |
|---|---|---|
| `forest` (exterior de día) | cielo `#e8f4d0`, luz `#dfe8d2` × 0,85 | sol 3,6 `#fff0c4` a un lado; sol trasero 0,9 `#e8ffd0` |
| `room` (interior con ventana) | `#ffe2b4` × 1,35 | sol 4,2 `#ffd890` por la ventana; dos áreas enormes 8600 y 7000 cálidas; área fría 2600 `#d8ecff` detrás |
| `night` (calle de noche) | cielo `#0a1450`, luz `#b0a4c0` × 0,26 | clave cálida 1900 `#ffd4a0`; contra azul 4200 `#60b0ff`; cenital 700 `#ffc070` |
| Interior del árbol | `LOOKS` en `blender/hive/shots.py` (day, up, night, down, street) | sol 3,6; área cenital 90000; farol 6000 `#ff9230` de noche |

Encima, en cada toma:
- `sun(cam, 'rim', 2.6–2.8, '#ffe0a0', .5, .6)`: contraluz pegado a la cámara. Imprescindible.
- `air(cam, …, [('rays', '#ffe6b0', .22–.30, 40), ('rays', '#fff0cc', .08, 9–13)])`: rayos. `fx.AIR` los limita: si te pasas suben los negros y la imagen queda lavada.
- Brillo de las zonas claras al acabar (`bloom`): .02–.12 de día, .2 en follaje, .3–.42 de noche. `halo` solo de noche, para luciérnagas y ventanas.
- Nitidez final: máscara de enfoque de 0,35 con radio 1,4.

## 5. Render
Motor Cycles en CPU, `bpy==5.3.1` instalado con pip (no hace falta Blender).

| Ajuste | Prueba | Final |
|---|---|---|
| Ancho | 360–540 | 1080 |
| Muestras | 2–10 | 10 + eliminación de ruido OpenImageDenoise |
| `ADAPT` (umbral adaptativo) | .03 | **.02** |
| `DIFF` (rebotes de luz) | 1 | **2** |
| Límites | indirecta 3, directa 12; cáusticas fuera; 12–24 rebotes transparentes | igual |
| GI rápida | solo en el interior del árbol | apagada en los demás |

Tiempos reales en 4 núcleos: 540 px ≈ 16 s, 450 px ≈ 9 s; 1080 px entre 77 y 100 s por proceso con dos procesos de 2 hilos (`THR=2`), es decir, 40–50 s por fotograma. El interior del árbol, el decorado más pesado, sale a unos 70 s.

`seq` se salta los fotogramas que existen: se puede cortar y relanzar siempre. Un comando de fondo muere a las 2 h; se relanza. El `.blend` se reconstruye desde el código en uno o dos minutos y da **la misma imagen píxel a píxel** en cualquier máquina, porque todo el azar lleva semilla. No cambies el orden de las llamadas a `random` en un decorado terminado: cambia el decorado entero.

## 6. Cámara
- `aim(cam, posición, punto, u, v, fov, giro)` pone un punto del mundo en un sitio exacto del encuadre (`u`, `v` de 0 a 1 desde arriba a la izquierda). Es la clave para copiar una referencia y para no cortar nada.
- `floor(u, v)` da el punto del suelo que se ve ahí; `tall(p, h)` la altura del mundo que ocupa la fracción `h` del cuadro. Todo se coloca así, no a ojo en coordenadas del mundo.
- Personajes al 15–27 % de la altura en planos generales y hasta el 60 % en primeros planos. Ojos sobre el 45–60 % de la altura, dejando libre la franja del subtítulo.
- Cada plano es su propio decorado pequeño, separado 200 unidades (`OY`): solo se construye lo que se ve.
- Movimiento: de 1,5 a 4 unidades por plano, con entrada y salida suaves. Focal vertical de 40–55°; 62–86° solo para vértigo o cielo.

Tipos de plano que funcionaron:

| Para | Cámara | Dónde verlo |
|---|---|---|
| Gancho: mundo enorme | travelling hacia atrás cerrando la focal (71° → 52°): el fondo no cambia de tamaño y el mundo se abre | `shots.py` S1 |
| Mirar arriba / abajo | 86° desde abajo; cenital de 73° con giro de 5° a −5° | S2, S4 |
| Objeto protagonista | órbita de 40° alrededor | S3 |
| Escena de pueblo | (−36, 8, 19) mirando al suelo, 48° | `canopy.py` A5 |
| Reacción de dos | (−27, −3, 15), 50°, personajes al 25 % | A3 |
| Revelar escala | retroceder y subir mientras aparece lo grande | `room.py` R3 |
| Pánico cenital | subir de 37 a 50 mirando hacia abajo | `sos.py` G2 |
- **Acercamiento de apertura**: la distancia a la cara se multiplica, no se resta: `k = (1 - r**e) / (1 - r)`, con `r = distancia final / inicial` y `e = .10*u + .90*u*u*(3 - 2*u)` para que arranque y frene suave. El plano siguiente empieza casi quieto. Antes de renderizar, comprobar en `plan.json` que el corte cae al final de una frase.
- Las nubes que no se ven en el encuadre pueden dejar una sombra de borde duro en las montañas del fondo: en ese plano, `visible_shadow = False` en las nubes.

## 7. Movimiento (`motion.py`)
```python
R = rig(objeto)                                   # crea la actuación del personaje
go(R, lambda x: posición_en(x), t, t0, z=suelo)   # anda por un camino con los pies clavados
stay(R, t, base, look=(cabeceo, giro, ladeo))     # quieto pero vivo
climb(R, altura, separación_de_peldaños, t)       # escalera
R.bend('armR', (abrir, adelante, 0), codo, muñeca)  # gesto directo; llamar DESPUÉS de go/stay
R.ik('armL', punto_local, pole=(…), wrist=…)      # la mano va a un punto
w = spring((t - t0) / .6, 1.4, 5.5)               # gesto con rebote; sm(u) para lo suave; cruise(u) para recorridos
```
En `scene.py`: `walk_in(R, base, salida, t, t0, duración, orientación)` entra andando, se gira y se queda de cara.

- Tras abrir otro `.blend`, `forget()`.
- Velocidad cómoda de paseo: unas 3 unidades locales por segundo; por encima de 4,6 corre.
- Dos personajes juntos necesitan unas 5 unidades locales entre centros. El brazo interior no se abre hacia el otro.
- En suelo curvo la altura sale de un rayo hacia la malla (`bark` en `rule.py`), suavizada.
- Escalera: la mano libre pasa por **fuera** de la cuerda con el codo abierto; las manos van por encima de la cabeza, nunca ante la cara.
- Entradas ya en marcha en el corte (0,3–0,4 s antes): si arrancan de parado, el plano parece muerto.

Manos del gigante (`hands.py`): `cut` (tijeras con los dedos en los anillos), `grip` (puño alrededor de un mango), `holding` (mano abierta), `rest`.
- Un objeto en la palma va **por delante** de ella. Uno largo no cruza la cara de quien lo lleva.
- Objeto lanzado: `4 * fl * (1 - fl)` de altura, giro completo en el aire y un pequeño hundimiento de la mano al recogerlo.

## 8. Efectos (`fx.py`)
- `flock(cam, etiqueta, t, [(color, tamaño, [(t, u, v, distancia), …])])`: mariposas `blue`, `orange`, `pink`, `yellow`, `violet`. El camino está en coordenadas de **pantalla**: se decide que no pasen ante las caras. Dos o tres por plano, tamaño .03–.06.
- `drift(cam, etiqueta, t, n, colores, tamaño, (cerca, lejos), caída, semilla, glow=…)`: pétalos (.0075) o luciérnagas (.0036, `glow=6`). De 20 a 44.
- Polvo: `dust` con grano solo cerca; de lejos, neblina suave (`grain=False`), porque el grano parece palomitas.
- Los rayos de luz también se pueden pintar en el acabado (`shafts`), sin renderizar otra vez.

## 9. Piezas que ya existen
| Archivo | Qué trae |
|---|---|
| `kit.py` | constructor de mallas `M` (`box`, `ball`, `tube`, `lathe`, `grid`), materiales `simple`, `bark`, `moss`, `grass`, `planks`, `glass`, `water`, `leafmat`, `glowball`, niebla |
| `assets.py` | casas `h_mush h_double h_beehive h_cottage h_star h_petal h_acorn h_berry h_pear`, seta-árbol, linterna, libélula, mariquita, `person()` |
| `climb.py` | **protagonistas** `buddy` (narrador) y `friend`, escalera, balcón, rama |
| `canopy.py` | tarimas, follaje, setas, cuchillas, escudos, polvo, gente asustada (`scared`) |
| `end.py` | alcalde (`mayor`), puente, puesto, cola con cartel |
| `room.py` | habitación: ventana, mesa, estantería, papelera, **gigante**, tijeras, bonsái, pradera |
| `sos.py` | calle de setas, letras hechas de setas, plataforma, lupa, multitud |
| `life.py` | huerto en una hoja, calle de noche, mariquita con cara (`cute_lady`) con jinetes |
| `rule.py` | mural tallado, puerta con guardias y lanzas |
| `hive.py`, `street.py` | interior del árbol gigante y plaza |

`person(nombre, camisa, manga, pantalón, skin=…, hair=…, hat=…)` da vecinos nuevos. El protagonista es **un solo modelo** para todo el vídeo: no hagas copias por escena.

## 10. Copiar un vídeo de referencia
1. Consigue el archivo en la mejor calidad (TikTok está bloqueado desde aquí: lo sube el usuario).
2. Saca los fotogramas con `ffmpeg -ss`. `CAP_PROP_POS_MSEC` de OpenCV falla con fps variable.
3. Mide cortes, posiciones y tamaños en el fotograma; identifica qué hace la cámara en la **toma entera**, no en un fotograma suelto.
4. Coloca la cámara con `aim()` y los objetos con `floor()`/`unproject()`.
5. Compara lado a lado cada plano, con fotogramas repartidos por toda la toma. Iguala el color por toma: `post.py fit <ref> <pruebas> t…`, con los tiempos de un acto **todos a la vez**. Fuerte (0,8) si el encuadre es el mismo; suave (0,42) si no.
6. Corrige primero geometría y encuadre, después color. Repite hasta que coincida; di lo que no.

Si Three.js no llega tras dos o tres intentos, el problema es la geometría: pasa a Blender. Entre la v7 y la v18 de la colmena se perdió tiempo retocando lo que no era.

## 11. Voz, música y subtítulos
- Transcripción **local** con faster-whisper (`small.en`), alineada con el guion. El reconocedor adelanta palabras dentro de las pausas: `narration.py` las mueve al sonido real.
- Voz: paso alto a 75 Hz, −1,5 dB en 250 Hz, +2 dB en 3,5 kHz, y volumen nivelado palabra a palabra (entre −7 y +9 dB). `dynaudnorm` no vale: hunde palabras sueltas.
- Música: 8–9 dB por debajo de la voz mientras habla y +3,5 dB en las pausas (`UNDER`, `PAUSE`); −2,5 dB en 2,5 kHz para dejar sitio a la voz; fundido final de 1,6 s.
- Total −14 LUFS y pico de −1,7 dB. «Un poco alta pero que se escuche el narrador» es exactamente esto.
- Comprobación: transcribir el MP4 final. En la colmena se reconocieron las 201 palabras.
- Guarda **siempre** los planos acabados sin subtítulos: con el subtítulo quemado, cualquier cambio de voz obliga a recuperar los fotogramas.

## 12. Lista de comprobación antes de entregar
- [ ] Un fotograma **a tamaño completo** por plano: pies en el suelo, manos que agarran, nada cortado.
- [ ] Ningún subtítulo, objeto o mariposa sobre una cara.
- [ ] `clip.py` sin personajes que se atraviesen.
- [ ] Prueba de movimiento de todo el vídeo cada 2 fotogramas: nada pasa por delante de la cámara.
- [ ] Una toma continua, un solo ajuste de color.
- [ ] Colores importantes correctos en el **MP4** (la mariquita roja salía naranja solo al acabar).
- [ ] Sin fotogramas congelados ni saltos fuera de los cortes (`finish.py check`).
- [ ] Todas las palabras se entienden (`narration.py heard`).
- [ ] Comparación con la referencia, si la hay, y diferencias dichas.

## 13. Errores que ya se cometieron
| Qué pasó | Solución |
|---|---|
| Personajes que «caminan raro», deslizándose | todo con `motion.py` |
| Tijeras flotando junto a la mano | dedos dentro de los anillos (`hands.cut`) |
| Moneda que atraviesa la palma | objeto por delante de la palma |
| Seta gigante tapando la cámara a mitad de plano | prueba de movimiento de toda la toma, no fotos sueltas |
| Cuerpos sin cabeza en el borde del cuadro | un vecino entero o ninguno |
| Salto de color a mitad de plano | un ajuste por toma |
| Imagen lavada | menos rayos y niebla; volver a ajustar el color |
| Mariquita naranja y de aspecto viejo | modelo con cara para primeros planos y el mismo ajuste en sus dos planos |
| Vista cenital pobre | nivel intermedio de pasarelas, puentes cruzados, más casas pequeñas |
| Interpretar la referencia con libertad | copiar plano a plano y comparar |
| Dar por bueno lo que no lo estaba | no entregar sin comprobar; decir las diferencias |
| La cámara atravesaba el brazo de un vecino a mitad de plano | mirar todos los fotogramas en miniatura; lo que quede delante del objetivo, invisible para la cámara (`visible_camera = False`) para que conserve su sombra |
| Cejas de un animal asomando por detrás de la cabeza | si un personaje se ve de espaldas, comprobar que las piezas de la cara no sobresalen |
| Anillos de luz en el agua en forma de ojo y quemados | que sean redondos desde el principio y con brillo limitado; revisar varios momentos de la expansión |
| Cartel ya partido antes de la palabra «broke» | el objeto se ve entero primero y la rotura cae en la palabra exacta |
| Personajes que se pisan en un grupo | medir la separación entre cuerpos en todos los fotogramas, no solo en el primero |

## 14. Repartir y volver a montar por trozos
- Un plano largo se parte en dos mitades entre dos máquinas; al juntarlas, comparar la diferencia media entre fotogramas en la unión con la de sus vecinos: tiene que ser parecida.
- Si se corrige un plano después de acabar el color, `finish.py seq` vuelve a hacer solo su tramo; los tramos se unen con `ffmpeg -f concat -c copy` y los subtítulos se ponen al final con `finish.py captions`.
- Montar un borrador completo en cuanto haya una versión de cada plano, y revisarlo mientras llegan las correcciones.

## 15. Retocar un vídeo entregado sin repetirlo (2026-12-30)
- **Archivos que hay que conservar**: `plan.json`, voz original, PNG de los planos, un MP4 limpio por plano (`seg/`, llamado como su primer fotograma) y el código. Con eso se cambia el gancho, se quitan frases o se recortan pausas en minutos.
- **Cadena**: `tighten.py` (pausas) → `rephrase.py` (frases) → `finish.py seq` solo de los planos tocados → mezcla nueva con el plan y la voz nuevos → unir con `-c copy` → `finish.py captions`. El vídeo que no cambia no se vuelve a comprimir.
- **Comprobar**: planos no tocados idénticos con `cmp`, número de fotogramas igual al del plan, `finish.py check`, `narration.py heard` y volumen (−14 LUFS).
- **Los silencios se buscan en el audio, no en la transcripción**: los tiempos de las palabras se equivocan hasta 0,3 s cuando el narrador alarga una pausa.
- **Velocidad**: pruebas pequeñas en cuatro procesos a la vez; el final, en dos. Cada proceso se salta los fotogramas hechos.

| Fallo | Arreglo |
|---|---|
| El brazo tapaba su propia mano vista desde arriba | cámara fuera del eje, a unos 70 m |
| El final del brazo se veía como una punta en el cielo | alargarlo y esconderlo en un grupo de nubes |
| Dedos enormes en la ventana que parecían bultos | que entren enteros y pequeños, bajando, con cielo detrás |
| Los personajes se asustaban antes de verse nada | la mano ya reconocible 0,3 s antes del cambio de cara |
| Suelo gris y vacío en las manzanas vistas desde arriba | jardín, camino, árboles y alguna fuente dentro |
| Un subtítulo caía sobre una cara al cambiar de plano | `caption` más bajo en ese plano y en el siguiente |
