# Fases 2–5: diagnóstico matemático del movimiento y soluciones

## Por qué un movimiento "no es fluido"
| Síntoma | Causa matemática | Dónde se ve |
|---|---|---|
| Golpes de velocidad en cada clave | interpolación **lineal**: la posición es C0 y la velocidad salta en cada clave | modo LEGACY, test `linear tracks DO have velocity jumps` |
| Rebotes falsos entre claves | spline cúbica sin monotonía (Catmull-Rom/Bézier) que **sobrepasa** los valores clave | — |
| Pop al cambiar de acción | cross-fade lineal desde una **pose congelada**: la velocidad cae a 0 y la aceleración tiene un impulso | LEGACY |
| Todo "flota igual" | **un solo preset** de easing para todo | — |
| Tirones en la conexión ease ↔ auto | la pendiente del easing en el borde no coincide con la tangente de la clave siguiente | corregido en `curves.js` |
| Paradas en seco o resbalones | velocidad instantánea, sin perfil de frenada | LEGACY |
| Vibración en preview frente al vídeo | paso de simulación variable (dt del navegador) | resuelto con 120 Hz fijos |

## Soluciones implementadas
- **Hermite cúbica monótona (Fritsch–Butland)** (`src/core/curves.js`): es C1 y no sobrepasa. Las claves `hold` fijan velocidad 0 en los extremos. Los segmentos `ease` heredan las **pendientes del propio easing** en sus bordes (`slope(ef, 0)`, `slope(ef, 1)`), así que el empalme es C1.
- **Easing por acción** (`src/core/easing.js`):
  - `limbStrike` (0.25, 0.7, 0.3, 1) para golpes y chuts;
  - `gravityRise` y `gravityFall`: parábola real en los saltos;
  - `weightShift` para agacharse;
  - `settle(ζ, ω)` para asentarse;
  - `backOut` para captions;
  - `camera` = smoothstep, medido.
- **Inercialización** (Animator): al cambiar de clip, el offset `x0 = last + v·dt − raw` y su velocidad `v0` decaen con un muelle crítico, con una **semivida por grupo corporal**: raíz 0,09 s, núcleo 0,085 s, cabeza 0,065 s, brazos 0,115 s, piernas 0,075 s. Así se conservan posición **y velocidad**.
- **Overlap**: retraso por grupo dentro de los clips (cabeza, brazos) y dinámica secundaria (pelo, mochila, bufanda) con SecondOrder (f, ζ, r). Con r < 0 hay anticipación.
- **Locomoción**:
  - gait procedural con la fase bloqueada (cadencia = velocidad / zancada);
  - frenada con deceleración constante: `v = min(vmax, √(2·a·d), k·d)`;
  - inclinación por aceleración y en las curvas;
  - llegada sin overshoot ni giro en U.
- **Mirada**: ojos → cabeza (0,14 s) → columna (0,3 s). La inclinación total se limita suavemente con `excess = e − 0.3·tanh(e/0.3)`, para no sobre-rotar cuando el clip ya inclina la cabeza.
- **Cara**: cada rasgo tiene su SecondOrder (las cejas se adelantan y la boca va 60 ms detrás). Parpadeo asimétrico de 55/30/110 ms, sacadas, mandíbula al hablar y micro-expresiones. Los párpados se recortan al ojo con stencil.
- **Simulación fija a 120 Hz** y `seek()` determinista: el preview y el MP4 son idénticos.

## Métricas (jerk = d³x/dt³, todos los canales, mismo guion)
| Métrica | PRO | LEGACY |
|---|---|---|
| Jerk máximo | 96 851 | 367 200 |
| Jerk p99,9 | 47 573 | 122 400 |
| Jerk medio | 425 | 878 |
| Fotogramas con jerk > 1e5 | **0** | 29 |
| Δv máximo por paso | 8,4 | 25,2 |

Lo comprueban `tests/motion.test.js` (14 tests) y la demo: la casilla **LEGACY** y el inspector de curvas (valor, velocidad y aceleración de cualquier canal).
