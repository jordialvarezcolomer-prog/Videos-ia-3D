# Fase 1: análisis de las referencias

## Material analizado y material NO analizado
| Fuente | Estado |
|---|---|
| 3 vídeos adjuntos (v1, v2, v3), 576×1024, 30 fps, unos 45 s cada uno | ✅ **analizados fotograma a fotograma**: 1350 fotogramas por vídeo, medición automática más revisión visual |
| 3 enlaces de TikTok (@zaylento.yt 7706894821323033889, 7715826613207813409, 7715366460805254439) | ❌ **no analizados**: desde este entorno no se pudo descargar el vídeo. Todo lo que sigue se basa solo en los adjuntos (la prioridad que se pidió). |
| Artifact `claude.ai/artifact/H2ECMZMyxy2qruahwcCGYR` | ❌ **no accesible**: solo se obtuvo la página pública vacía ("Claude Artifact"), sin su código. Su diagnóstico (en `docs/MOTION.md`) se basa en los fallos típicos de movimiento, reproducidos en el modo **LEGACY**, y en los fallos medidos en las referencias. |

## Método (reproducible, en `tools/analysis/`)
- `frame_analysis.py`: detecta cortes con histogramas. Estima la cámara por fotograma con flujo óptico LK y `estimateAffinePartial2D` (traslación, escala, rotación) y mide el movimiento local residual, enmascarando captions y logo.
- `shot_report.py`: por plano, mide zoom, paneo, roll, perfil de velocidad (inicio/pico/fin), jerk y movimiento local.
- `easing_fit.py`: ajusta el progreso normalizado de cada plano a funciones de easing.
- `limb_track.py`: sigue manchas de color (HSV) y aplica FFT para hallar el periodo de los ciclos.

## Resultados medidos
| Medida | Valor |
|---|---|
| Planos | **75** (v1 25, v2 23, v3 27) |
| Duración de plano | media **1,8 s**, rango 0,6–2,9 s |
| Movimiento de cámara | **~70 % push-in** (+5…35 % de zoom por plano), ~15 % pull-out, resto estático o paneo |
| Curva de progreso de cámara | **smoothstep** en 60 de 71 planos (RMS 0,022) |
| Velocidad en los cortes | ≈0,3 del pico: **se corta con la cámara en movimiento** |
| Crash zoom | +137 % en 0,7 s (v3, plano del teléfono) |
| Dutch roll | hasta 25° |
| Ciclo de carrera | ≈0,68 s, con mucho rebote vertical |
| Giro corporal de 180° | unos 8 fotogramas, **rígido** (sin anticipación ni overlap) |
| Caras | **decals que cambian en 1 fotograma** (parpadeo, ceño), sin transición |
| Holds | **estáticos**, sin respiración ni idle |
| Captions | pop pequeño → ~120 % → asentado en el fotograma 4–5; amarillo con contorno negro, al ~72 % de la altura |

## Contenido por vídeo (lo que se ve, sin inventar)
- **v1**: islas flotantes en el cielo, un gigante de roca, un prado. Protagonistas: Noah (chaqueta azul, mochila) y un chico con gafas de aviador (chaqueta naranja, bandolera).
- **v2**: una aldea dentro de un árbol gigante, casas-seta, insectos, un anciano (túnica verde) y un niño vestido de abeja.
- **v3**: ciudad, aula con pizarra, lava, una abuela (rebeca rosa, gafas) y un mamut.

## Estilo visual
Personajes de **bloques tipo Roblox R6** (torso, brazos, piernas y cabeza como cajas redondeadas) con **render PBR**: sombras suaves, oclusión, luz de sol cálida y relleno azul del cielo. Colores **saturados de juguete**, cielos degradados, profundidad con niebla. Se ve **3D real**: perspectiva, parallax en los push-in y sombras proyectadas coherentes.

## Problemas observados en las referencias (lo que hemos superado)
1. Giros rígidos de 8 fotogramas sin anticipación, overlap ni settle.
2. Caras que cambian de golpe, sin transición entre expresiones.
3. Holds congelados, sin respiración ni micro-movimiento.
4. Arranques y paradas de locomoción sin inercia.
5. Transiciones entre acciones con saltos de velocidad (pops).

→ Las soluciones, con su matemática y sus métricas, están en `docs/MOTION.md`.
