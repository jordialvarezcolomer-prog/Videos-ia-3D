# Biblia de estilo: el mismo estilo para cualquier idea

Este documento es la parte del "cerebro" que se puede leer. La versión que ejecuta el código está en `src/brain/style.js`, y ambas deben decir lo mismo. Cada regla viene de una de estas fuentes:

- la **medición fotograma a fotograma** de los 3 vídeos de referencia (`docs/ANALYSIS.md`);
- una **decisión documentada** de la biblioteca de movimiento (`docs/MOTION.md`).

> **Regla 0.** El tema de la idea (fútbol, agricultura, el espacio, lo que sea) **solo cambia el decorado, los roles y los props**. Nunca cambia el estilo: personajes de bloques tipo juguete, paleta saturada, luz PBR suave, gramática de cámara medida y captions palabra a palabra.

## 1. Formato
- Vertical 9:16, **1080×1920**, 30 fps, dibujado al doble (`pixelRatio 2` → 2160×3840) y reducido con Lanczos. PNG sin pérdida, H.264 CRF 14 con techo de 20 Mb/s, `yuv420p`, BT.709.
- «In this town» (`itt_*`) conserva su aspecto: usa el perfil `classic` (`src/core/quality.js`).
- Duración habitual de 8 a 20 s por idea. Las referencias duran unos 45 s con 75 planos.

## 2. Ritmo
| Parámetro | Valor | Origen |
|---|---|---|
| Duración de cada plano | **1,0–1,5 s** (media ≈1,25) | regla del usuario (2026-12-27); las referencias miden 1,8 s de media |
| Arranque | se habla desde 0,25 s (gancho inmediato) | las 3 referencias |
| Captions | 1 palabra cada vez, unas 2,7 palabras/s | cadencia observada |
| Respiro tras una frase | 0,45 s | — |
| Respiro en vídeos con voz grabada | **0,2–0,3 s**; 0,5 s antes de un golpe | regla del usuario (2026-12-30) |
| Gancho (0–5 s) | un punto de vista distinto por trozo de frase, 0,75–1,3 s cada uno; primera frase = lugar + hecho imposible, sin incisos | regla del usuario (2026-12-30), receta `hookFourViews` |

## 3. Cámara equilibrada (`src/camera/moves.js`)
- **Un solo movimiento por plano**, físico (posición y punto de mira; nunca `scale` ni cambio de lente), **lineal y a velocidad constante**. El encuadre cambia entre el **5 % y el 12 %** de principio a fin. Nunca una cámara quieta, nunca un zoom agresivo, sin temblor ni inclinación.
- **Catálogo de cinco**, y nunca el mismo dos veces seguidas:

| id | Movimiento |
|---|---|
| `dollyIn` | avance lento hacia el sujeto |
| `pullOut` | retroceso (+Z) con subida suave (+Y) |
| `truck` | lateral: `camera.x` y `target.x` a la par |
| `pedestal` | subida vertical en contrapicado de 15–20° |
| `follow` | acompaña al personaje a su misma velocidad |

- Los tipos antiguos (`push`, `pull`, `orbit`, `crane`, `crashZoom`, `whip`, `static`…) siguen siendo válidos en un guion escrito a mano: `planMoves()` los convierte en uno de los cinco y parte las tomas largas en planos de 1,0–1,5 s, cada uno con otro ángulo o distancia para que el corte se lea.
- **Explorador de cámara** (`src/camera/scout.js`): antes del primer fotograma recorre la escena y revisa cada plano. Si no se ve la cara, si alguien (o un brazo, o la grada) se pone delante o si la cabeza se sale, hace el cambio de ángulo, altura o distancia más pequeño que lo arregla. `contact-sheet` lista lo que ha corregido. `lock: true` en un plano lo deja intacto.
- **Regla de la cara**: nunca se ve la nuca de quien habla; |az| ≤ 0,55 relativo al personaje, del lado al que mira.
- **Plano/contraplano**: hablante (`medium`) → oyente (`cowboy`) → plano a dos (`full`). El primer plano es `wide`, con el elemento característico del set al fondo.

## 4. Personajes
- **Proporciones R6** de bloques: torso 2×2×1, extremidades 1×2×1 con codo y rodilla, cabeza ≈1,25. Rig real con articulaciones en 3 ejes.
- **Vestuario**: como máximo 3 colores saturados más la piel. Las mangas o el panel interior contrastan, y los zapatos son más oscuros que el pantalón. Los roles nuevos se crean siempre con `variant()` a partir de un preset.
- **Cara**: ojos ovalados negros con brillo y párpados recortados al ojo (stencil); cejas gruesas del color del pelo; boca granate con dientes; rubor rosa para el cariño y la alegría.
- **Interpretación**: la cara se anticipa 2 fotogramas a la frase; el cuerpo acentúa la primera palabra enfática; el oyente reacciona (micro-expresión → expresión → gesto); quien solo es *descrito* por el narrador no mueve la boca.
- **Escenificación**: los personajes se colocan uno al lado del otro y giran 3/4 hacia la cámara y hacia su compañero ("cheat"). Si el oyente está lejos (más de 7,5 studs), se habla a cámara.

## 5. Movimiento
- **Solo** clips de la biblioteca (`src/library/motions.js`) y gait procedural.
- Cada acción lleva su propia curva: `limbStrike` para golpes y chut, `gravityRise`/`gravityFall` para saltos, `weightShift` para agacharse, `settle` para asentarse.
- Siempre **anticipación → acción → overshoot/settle**, con overlap por grupo corporal.
- Nunca claves lineales. Las transiciones usan inercialización y conservan la velocidad.

## 6. Color y luz
- Primarios del juguete: `#e94b3c #2d63c8 #f3c623 #3fae5a #d457b8 #f27b3d #7b4fd6 #34bfae`.
- Los personajes son siempre **lo más saturado del plano**. El fondo se aclara con niebla y distancia.
- Iluminación por estado de ánimo: `sunny` (alegre / exterior), `goldenHour` (calma, recuerdo), `softIndoor` (interior), `warmInterior` (acogedor o fantástico) y `nightGlow` (noche).

## 6 bis. Nitidez (`src/core/quality.js`)
- Exposición 1,05 con ACES, sin bloom ni desenfoque de profundidad. Sombras de 4096 ajustadas a lo que enseña el plano. Niebla lineal de 180 a 450.
- Texturas de lienzo de 1024 px como mínimo (`hiCanvas`), anisotropía 16 y mipmaps trilineales en todas. Ruido de 0,015 en cielos y haces de luz: sin escalones de color.

## 6 ter. Geometría continua
- **Nada flota sin apoyo**: carteles con poste clavado, cadena, soporte a la pared o mano (`nameSign`, `hangingSign`, `heldSign`). `node tools/audit.mjs` avisa de los que no tocan nada.
- **Las roturas son reales**: `splitProp` corta la malla en dos mitades cerradas, con habitaciones y ladrillo en el corte, apoyadas sobre los escombros.
- **Texto en el suelo** (`groundText`): se orienta a la cámara que abre la escena, nunca del revés.
- **Ningún borde cortado**: arriba copas de árbol (`treeCrown`), abajo raíces (`rootFlare`) o tierra con roca (`worldIsland`).
- **Misma escala de cerca y de lejos**: en un plano general se ve el mismo decorado; ningún objeto aparece o desaparece mientras la cámara se mueve.

## 7. Texturas (`src/scene/textures.js`)
- Mapas PBR sutiles (normal y roughness) que **nunca cambian el color base**.
- Asignación: `plastic` en piel, pelo y props; `fabric`/`knit` en la ropa; material real en los sets (`turf`, `soil`, `wood`, `bark`, `asphalt`, `stone`, `metal`).

## 8. Captions (estilo "pop1", validado con la referencia del laberinto)
- **UNA sola palabra en pantalla**, en minúsculas, sin puntuación. Nunca frases ni subtítulos convencionales.
- Tipografía redondeada y contundente: **Baloo 2 ExtraBold** (embebida en `src/fx/captionFont.js`). Relleno amarillo-lima `#F4EE1C`, contorno negro grueso y sombra dura abajo-derecha.
- Posición: **70 % de la altura** del encuadre (más abajo que antes, para no tapar la acción).
- Animación: pop **suave** (escala 0,86 → ligero rebote → 1 en 0,24 s, fade-in 0,07 s). Nada de rebotes bruscos.
- Se activa con `captionStyle: 'pop1'` en la escena (`Captions.setStyle`); el compilador y los episodios lo ponen por defecto.
- Énfasis (`*palabra`): un poco más grande (×1,12), en como mucho el 40 % de las palabras.

## 9. Lo que NO se hace
- Inventar assets fuera de la biblioteca: `validate()` lo rechaza.
- Fondos más saturados que los personajes, texturas con dibujo en la ropa o colores planos sin luz.
- Un plano de más de 1,5 s, el mismo movimiento dos veces seguidas, zoom digital, cambio de lente o la cámara detrás de quien habla.
- Personajes con movimiento lineal (la cámara sí es lineal), poses congeladas o giros instantáneos (los fallos que se midieron en las referencias).

## 10. Mundos flotantes (Sky League, reglas del hook v5)
- **Isla**: UNA isla elíptica grande; por debajo una roca profunda **marrón oscuro y tierra** (estratos, repisas, estalactitas, raíces, cristales, cascadas): `islandRock`. Nunca una losa plana. Nada de baldosas de color: la roca se lee como roca.
- **Nubes**: siempre **3D con volumen** (`cumulus`: ~40 bultos sombreados, base plana, vientre azulado y corona blanca), un mar denso debajo, bancos alrededor y una capa fina con huecos; muy al fondo se entrevé el suelo. Cielo azul intenso (`celestial`). Nunca nubes planas.
- **Ciudad legible**: calles con marcas, manzanas con ventanas, casas con tejado, parques, coches y peatones (bloques simples) que se mueven; se ven en los planos generales (`town`). Nunca un conjunto de campos sueltos sin estructura.
- **Recinto-estadio**: los campos van dentro de un gran estadio en pista (fachada con arcos, gradas llenas de aficionados **con cara**, cubierta, focos); muros de piedra con césped entre campos (el laberinto); **cada campo = un país con su bandera gigante** (32 banderas en `props_league.js`).
- **Balones**: ninguno se queda quieto. Los balones que "salieron" caen para siempre en bucle por fuera del borde (`fallingBalls` en `skyIsland`).
- **Cámara**: nada de planos estáticos en una imagen vacía: el contrapicado bajo la isla sube entre las nubes orbitando (`crane`); el plano de "fuera es solo cielo" mira hacia abajo desde muy alto (nubes, balones cayendo, suelo lejanísimo). `far` del entorno = 9000 y la distancia efectiva es dist × 1,25 (lente epic).
- Los personajes no se rediseñan (el usuario los aprobó).
- **Árbitro**: camiseta de rayas verticales negras y blancas (`REFEREE` en `kits.js`).
- **Aficionados**: nunca todos iguales: 3 expresiones de cara, peinados (calvo/corto/largo), gorras, 7 tonos de piel, tamaños distintos, brazos que saludan (`crowdMesh`).
- **Banderas**: gigantes (24 × 16 sobre mástil de 34) en cada campo y la cámara cenital va en picado 3/4 para que se lean.
- **Todo el recinto es fútbol**: alrededor del estadio, las manzanas son campos de fútbol (con porterías y grada) salpicados de casas, parques y torres-sede (`town`).
- **Balones fuera**: NO caen siempre. Un jugador chuta el balón fuera de la isla (en "never kick the ball out") y **a partir de ahí** empiezan a caer balones (`envParams.ballsFrom`).
- **"Outside is just sky"**: plano desde el borde, muy alto, mirando hacia abajo y afuera: nubes 3D, balones cayendo y el suelo (campos y ríos) lejanísimo.
- **Roca**: bump + musgo en las repisas + vetas de arcilla y arenisca.
- (v8) Isla: TODO el suelo exterior al estadio son campos de fútbol grandes pegados, sin carreteras ni edificios. Subtítulos pop1: cada palabra se apaga con su voz y entra con un rebote suave. Suelo lejano bajo las nubes: ciudad vista desde arriba.
- (v9) Isla redonda = estadio circular completo (sin exterior). Nubes: puffs con relieve + halo suave; render final con SS=2.
- (v10) Primer frame = plano hero luminoso sobre los campos; un sobrevuelo bajo entre las gradas; hierba con briznas y patrones de corte distintos por país. Cámaras explícitas con `from/to:{pos,target}`.
- (v11) Nitidez: render SS=2 con compositor a resolución supermuestreada; luz sin exceso de bloom. La ciudad lejana (rascacielos) solo aparece al mirar abajo entre las nubes.

- **Duración máxima: 1 min 30 s** (narrador algo más lento ⇒ guion de ~170-190 palabras). Si la idea no cabe, recorta bloques en vez de acelerar la voz.
