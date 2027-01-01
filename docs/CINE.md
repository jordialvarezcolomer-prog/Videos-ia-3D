# Nivel cine: qué hace que un vídeo asombre

Sale de medir los 3848 fotogramas de una referencia que mandó el usuario el 2026-12-29 (128 s, 77 planos) y de los vídeos ya aprobados. Se copia la **técnica**, nunca su historia, personajes ni mundos. Complementa a `BLENDER-VIDEO.md` (cómo se hace) y a `GIROS.md` (cómo se escribe).

Para analizar otra referencia igual de a fondo:
```bash
python3 blender/studio/refscan.py video.mp4 /ruta/salida
```
Da cortes, cámara, energía, luz y palabras, y hojas con el principio, el medio y el final de cada plano. **Hay que mirar las hojas**: los números no dicen por qué funciona un plano.

## 1. La idea en una línea
Calma casi siempre, y pocos golpes enormes. De 77 planos, 57 cambian el encuadre un 12 % o menos y solo 9 son vuelos. Los vuelos asombran porque lo demás está quieto.

## 2. Lo medido
| Qué | Valor |
|---|---|
| Duración de plano | mediana 1,5 s; el 25 % dura menos de 1 s; el más corto, 0,4 s |
| Voz | 3,6 palabras por segundo, casi sin huecos |
| Cortes | el **79 % cae a menos de 0,1 s del inicio de una palabra**; con los golpes de la música no coinciden más que por azar |
| Silencios | los más largos (0,5–0,8 s) están justo antes y después del golpe: la cuenta atrás y las frases que duelen |
| Final | la última palabra es en el 109,8; quedan **18 s sin voz**: explosión, una cara y una imagen que se aleja hasta casi negro |
| Desenfoque de lente | casi ninguno: todo nítido. La profundidad la dan las capas y la niebla de color |
| Desenfoque de movimiento | muy fuerte, solo en los vuelos |

## 3. Los movimientos que asombran
1. **Vuelo de escalas** (gancho, 0–1,5 s). Del plano más grande posible a una cara en una sola toma. Empieza casi quieto 0,2 s, acelera de forma exponencial y **frena en seco sobre una composición perfecta** que se queda 0,8 s. El cambio de decorado se esconde en un destello blanco de 2–3 fotogramas, con desenfoque radial antes y después.
2. **Salida en barrido**: el plano se va con un latigazo de 6–8 fotogramas y el corte cae dentro del borrón.
3. **Giro del mundo**: la cámara rota 180° en 0,6 s (mirar algo desde el otro lado cambia su significado). Cuenta historia, no es adorno: gira en la palabra que lo explica.
4. **Bajada al sujeto**: de la ciudad a una ventana en 1,3 s; velocidad alta sostenida y frenada larga en el último tercio.
5. **Empuje lento**: 1–4 % por segundo. Es el movimiento por defecto. Nunca cámara muerta.
6. **Retirada final**: el sujeto se hace pequeño en la oscuridad durante 8 s o más.

Fórmula del vuelo: la **distancia al objetivo se multiplica**, no se resta: `dist = D0 * (D1 / D0) ** e(u)`, con `e` de arranque y frenada suaves. Desenfoque de obturador de 180° o más (`render.use_motion_blur`, `motion_blur_shutter`), y en los fotogramas del destello un desenfoque radial en el acabado.

**Compatible con la regla de cámara tranquila**: el usuario rechaza el zoom digital y los cortes con la cámara en marcha. Un vuelo solo se permite si es la cámara la que viaja por el espacio, sale de una composición quieta, llega a otra quieta y va con una palabra clave. Como mucho uno de cada ocho planos.

## 4. Imagen
- **Una imagen imposible que se entiende sin sonido**, presente en casi todos los generales. Si no se puede dibujar en una servilleta, no es un gancho.
- **Dos mundos, dos paletas**: cada lugar o bando tiene su color dominante (allí ámbar y turquesa; aquí lila y rosa). Se sabe dónde estás en un fotograma.
- **Marco dentro del marco**: ventana, cornisa, flores y luces delante; personaje en medio; habitación detallada detrás. Tres capas en cada plano, también en el más corto.
- **Encuadre repetido, contenido nuevo**: la misma ventana vuelve muchas veces. El espectador la reconoce al instante y solo lee lo que ha cambiado. Además es lo más barato de renderizar.
- **La luz es la hora de la historia**: tarde dorada, noche azul con ventanas cálidas, amanecer pálido, y naranja quemado en el desastre. Las sombras nunca son negras (percentil 2 entre 25 y 65); el negro de verdad se reserva para el espacio y el final.
- **Materiales con grano**: yeso, punto de lana, ladrillo, madera. Pocos reflejos; el brillo se reserva para lo que importa.
- **Detalles de vida**: vapor de una taza, hojas que caen, bombillas, objetos personales que cuentan quién vive ahí.

## 5. Ritmo y emoción
- Gancho completo en 5,4 s: qué pasa, por qué es imposible y qué se pierde.
- Diálogo en plano y contraplano rápidos (0,6–1,6 s), siempre con la misma escala.
- Antes del golpe todo se frena: cuenta atrás, cara, mano, botón. El golpe parece mayor por el silencio que lo precede: unos segundos antes de la explosión los graves caen unos 14 dB, y con ella entra el grave más fuerte de todo el vídeo.
- El final no se explica. Imagen, música que se apaga y nada de texto.

## 6. Sonido
- Se corta por palabras; los efectos (`blender/studio/sounds.py`) van en la acción exacta: soplido en los vuelos, clic en el botón, papel.
- Contraste antes que volumen: un hueco de medio segundo vale más que otra capa.
- La música de siempre, con los niveles aprobados en `BLENDER-VIDEO.md` sección 11, salvo que el usuario mande otra.

## 7. Piezas inmobiliarias
**Orden obligatorio (corrección del usuario, 2026-12-29)**: historia con giro (`GIROS.md`) → su visto bueno → imágenes. Estilo por defecto, el de la referencia: personajes de bloques, color intenso y narración. Esto sustituye a la idea de buscar el fotorrealismo de entrada; la receta de la sección 9 queda guardada por si lo pide.

El usuario quiere usar este nivel en piezas para su inmobiliaria: cine que sorprenda y emocione, no el vídeo típico de estancias.
- Cada idea necesita: imagen imposible, sorpresa que cambie lo visto y una razón humana. La casa es el **desenlace**, no el catálogo.
- **No engañar al comprador**: lo recreado se rotula como recreación; medidas, vistas, luz y estado de la vivienda real no se retocan. Cifras y clientes, solo verdaderos y con permiso.
- Los datos de una vivienda, una dirección o un propietario **no se escriben en este repositorio** (es público), ni tampoco las ideas sin publicar.
- El acabado fotorrealista tiene una primera imagen fija hecha (2026-12-29, sección 9), pendiente de la opinión del usuario; en movimiento sigue sin probarse. Las personas realistas quedan fuera: manos, sombras, siluetas u objetos.
- Fotorrealismo, qué cambia respecto al estilo juguete: luz de cielo real y una sola fuente principal, transformación AgX en lugar de Standard, materiales con rugosidad variable y huellas, aristas de décimas de milímetro, desenfoque de lente real (f/2–f/4 en macros), más muestras. Medir el tiempo por fotograma antes de dar un plazo.

## 8. Prueba antes de dar por buena una idea
- [ ] ¿La primera imagen para el dedo sin sonido?
- [ ] ¿Se cuenta en una frase?
- [ ] ¿La sorpresa cambia el significado de lo ya visto?
- [ ] ¿Cada vuelo sale y llega a una composición quieta?
- [ ] ¿Los cortes caen en palabras y hay un silencio antes del golpe?
- [ ] ¿Se puede hacer con lo que hay, o se dice claramente qué falta?

## 9. Receta fotorrealista (interior con paisaje, probada en imagen fija)
- **Luz**: cielo físico (`ShaderNodeTexSky`, `MULTIPLE_SCATTERING`, sin disco) a 0,09, un sol de 10 con color (1, .74, .46), a 20° de altura y entrando casi de frente por la ventana, y una sola área cálida de relleno detrás de la cámara. AgX «Medium High Contrast», exposición +0,55.
- **Cámara**: 65° en vertical, f/11, enfoque en el objeto principal.
- **Árboles**: nunca bolas deformadas, que delatan el ordenador. Seis prototipos de 4000–5000 hojas sueltas, con un 38 % de luz que las atraviesa, instanciados miles de veces casi sin coste.
- **Paisaje**: malla fina (6 m) cerca, relieve fractal lejos, y árboles de verdad hasta las montañas. Un prado liso parece acolchado: hay que llenarlo de viñas, olivos o surcos. Niebla mínima (0,000028) y azulada; la cálida convierte los montes en desierto.
- **Pueblo**: cientos de casas con altura, giro y color distintos; tejas y piedra dibujadas en metros (UV en metros), para que la misma malla sirva a tamaño real y en miniatura.
- **Objetos con uso**: papel con una esquina levantada, lápiz, llaves, café. Aristas de 4–8 mm y madera con veta, poros y desgaste.
- **Acabado**: destello suave de la ventana, saturación +10 %, enfoque 0,30, viñeta 13 % y grano 0,6 %.
- **Tiempo**: 7 minutos por fotograma a 1080×1920 y 96 muestras en 4 núcleos, unas ocho veces más que el estilo juguete. Antes de animar hay que abaratarlo y volver a medir.
- **Método**: pruebas a 432 px (25 s) de dos en dos; después, un recorte ampliado de la zona dudosa; el tamaño final solo cuando la composición está cerrada.

## 10. Construir mundos que impresionan (pedido por el usuario el 2026-12-29)
Lo que de verdad le asombra de la referencia son **los mundos**. Medido mirando sus planos a tamaño real:
- **Un imposible que ocupa el cielo.** El fondo no es cielo vacío: es la mitad del espectáculo.
- **Tres distancias llenas**: edificios grandes con todo su detalle, ciudad densa a media distancia y algo enorme al fondo. Ningún hueco sin nada.
- **Una familia de color por mundo**: dos o tres tonos que se repiten en fachadas y tejados, y los opuestos en el otro mundo.
- **Hitos que se reconocen** (torres con reloj, cúpulas, agujas) entre edificios más sencillos.
- **Fachadas en relieve**: marcos, contraventanas, balcones con barandilla, cornisas, toldos, flores y azoteas con cosas. Ventanas encendidas de varios colores.
- **Vida pequeña que da la escala**: coches, tranvía, gente, farolas, guirnaldas, globos y nubes por delante de lo gigante.

Receta probada en imagen fija:
- 14 edificios muy detallados, repetidos unas 2400 veces con alturas distintas. Caben 11 000 objetos con solo 400 000 caras.
- Los edificios bajos junto a la avenida abren la vista; los altos van detrás.
- Color con la vista `Khronos PBR Neutral`: mantiene los tonos vivos. AgX los lavaba y las fachadas acababan beige.
- Sol cálido casi blanco (#ffd9a6) y ambiente azul: con un sol naranja todo se vuelve del mismo color.
- La niebla se mezcla en el material según la distancia, sin volumen: no cuesta ni mete ruido. A lo gigante se le pone mucha menos (0,22), o se apaga.
- Nada delante de la cara. Soldar los vértices antes de suavizar, o las curvas salen facetadas.
- Tiempo: 34 s a 540 px y 7 min 20 s a 1080×1920 con 88 muestras (4 núcleos). Hay que abaratarlo antes de animar.

## 11. Segunda lectura de la referencia (2026-12-29, pedida por el usuario: «intégralo muy bien»)
Se revisó entera (cada 0,5 s; los primeros 8 s cada 0,1 s; fotogramas a tamaño real y las hojas plano a plano). Se copia el método, nunca la historia ni los diseños.

### La trama completa en 5,8 s
Tres piezas, cada una con su imagen: **vínculo imposible** (zambullida desde el espacio hasta la cara de la otra persona), **cuenta atrás con número** (vuelta al espacio, dos cuerpos que se acercan) y **lo que se pierde** (el choque). Una sola frase de narración. Antes de dar un guion por bueno: ¿en el segundo 6 se sabe quién, qué es imposible, cuánto tiempo queda y qué se pierde?

### El primer segundo, paso a paso
| Tiempo | Cámara |
|---|---|
| 0–0,2 s | Quieta, los dos mundos enteros y simétricos |
| 0,2–0,7 s | Avanza acelerando hacia el punto de contacto; desenfoque radial creciente |
| 0,8–0,9 s | Destello casi blanco: ahí se cambia de decorado |
| 1,0–1,3 s | Vuela sobre la ciudad, con la otra colgando del cielo |
| 1,4–1,5 s | Frena en seco en la ventana |
| 1,5–2,2 s | Quieta: se ve la cara y la habitación |
| 2,3–2,4 s | Sale en latigazo vertical; vuelve al espacio |

### Cómo chocan los mundos
- El otro mundo es el **techo**: ocupa entre un tercio y la mitad de casi todos los generales, al revés, con plazas redondas, calles con coches y árboles. Bajo su borde cuelgan rocas como estalactitas, y entre los dos queda una franja de cielo del atardecer. Sin esos tres detalles parece un fondo pintado.
- Cada mundo tiene su familia de color **también en los interiores**: ladrillo, ámbar y pared turquesa contra piedra lila, rosa y pared lavanda. Flores, cortinas y luz siguen la misma regla.
- **El plano del espacio es un marcador**: vuelve cuando cambia lo que está en juego y enseña cuánto falta sin decirlo. Toda historia con plazo necesita su marcador visual.

### Luz y materiales
- El día avanza con la historia: tarde dorada → noche azul con ventanas cálidas → amanecer pálido → naranja quemado → negro del espacio.
- Sombras suaves de contacto, nunca negras; bombillas que emiten y florecen; yeso, ladrillo y punto con grano; aire teñido a lo lejos; sin desenfoque de lente.
- Las caras se leen en todos los planos, también de noche.

### La ventana (el decorado que sostiene media película)
De arriba abajo: cornisa dentada, guirnalda de bombillas, cortinas, habitación (pared de color con molduras, lámpara, guirnalda, estantes y 2 o 3 objetos que dicen quién vive ahí), alféizar con taza humeante y maceta, jardinera desbordada con hojas colgando, muro. Siempre el mismo encuadre frontal.

### Diálogo sin voces
Carteles escritos a mano, de 2 a 6 palabras, con un color de tinta por personaje. Se entienden sin sonido, no piden animar bocas y dan los golpes emocionales. El papel entra por abajo, se sostiene quieto y sale.

### Lo que falta construir para llegar ahí
Planeta con atmósfera y espacio, ciudad invertida como cielo, vuelo de escalas con destello y desenfoque radial, y carteles de mano. Probar cada pieza en imagen fija antes de prometer plazo.

## 11. De la imagen fija a dos minutos animados (probado el 2026-12-29)
Cómo se llevó un mundo de 981 edificios a una película de 124 s (60 planos) sin bajar el detalle:
- **Abaratar sin que se note**: quitar el árbol de luces (`use_light_tree=False`) ahorró un tercio del tiempo con la imagen idéntica; sin luz dentro de la piel, 8 muestras más el quitarruido OIDN, 4 rebotes (2 difusos) y datos persistentes. De 7 min a 50–57 s por fotograma a 1080×1920. Comprobarlo siempre recortando al 100 % un interior oscuro. La iluminación rápida por oclusión se descartó: cambia los colores.
- **Todo depende solo del tiempo**: cada plano es una función de `t`. Cualquier máquina puede hacer cualquier fotograma y sale igual.
- **22 edificios prototipo** repetidos, con ventanas habitadas (cuarto pintado en el cristal) y tres casas protagonistas con interior de verdad.
- **Un mismo personaje en dos escalas**: mismo modelo, dos tamaños. Una marca pequeña y visible (una tirita, un remiendo) hace que el público lo reconozca antes que el protagonista.
- **Las luces de un objeto repetido o encogido no se encogen**: una lámpara de casa dentro de una maqueta la quema entera. Bajarlas o apagarlas en la versión pequeña.
- **Personas dentro de una casa que se inclina**: colocarlas en las coordenadas de la casa, no en las del mundo, o desaparecen de la ventana.
- **Los gestos que nombra la voz se ven**: si dice «saludó», la mano está dentro del cuadro y separada de la cara. Es el fallo que más se repitió con personajes gigantes, porque el brazo sale por el lado.
- **Ropa y pared de colores distintos**: un personaje naranja en un cuarto naranja no se lee. Pared en el color opuesto.
- **Revisión en tres pasos**: un fotograma por plano; principio, medio y final de cada plano; toda la película pequeña a 15 fps. Cada paso encuentra fallos que el anterior no enseña.
- **Cuarto paso obligatorio: tamaño real.** Antes de lanzar el final, un fotograma de 1080×1920 por decorado, mirado al 100 %. Los cuadrados negros (caras superpuestas en el mismo plano, en esquinas de azoteas y cruces de ventanas) no se veían a 360 px y salieron con el final ya empezado. Remedio en el constructor de cajas: cada pieza con un grosor 2,5–3 mm distinto de la vecina, también entre fachadas. Dos caras nunca comparten plano. La pieza puede encoger, pero **no crecer más de 1,5 cm**: si crece, tapa el cristal que lleva a 2 cm por delante. Tras un arreglo así se vuelven a mirar a tamaño real tejados, calle e interiores antes de relanzar.
- **Un revisor independiente por tramo**: cada sesión mira su tramo entero antes de renderizarlo y escribe qué está mal con número de fotograma. Encontraron unos cuarenta fallos que el autor no vio. El arreglo se prueba en grande, se manda con huella y se repite solo lo que cambia.
- **Las manos se apoyan en algo**: agarran el borde de la cortina, el cartel o el cajón, y lo siguen cuando se mueve. Bolsillos: pieza de bolsillo de verdad, en la cadera, con el pulgar fuera.
- **Un saludo se ve de frente**, con los cuatro dedos separados. De canto, con un solo dedo hacia arriba, parece un insulto.
- **Nada caliente ni afilado delante de una mano o una cara**: una vela alineada con la mano parece que la quema.

### Lo que salió al renderizar el final (2026-12-30)
- **Un gesto se prueba en sus extremos**: un saludo se mira en el punto más abierto y en el más cerrado, no solo en el fotograma de en medio. Dos planos con la mano dentro a mitad de gesto se cortaban por el borde al abrirse. Remedio: recoger el vaivén y apuntar la cámara un poco hacia la mano.
- **Brazos abiertos: mirar el hombro.** Al separarlos puede quedar una rendija entre manga y cuerpo. Se cierra acercando el brazo al tronco 0,1–0,3 unidades.
- **Pelo y sombrero**: con la cabeza inclinada el pelo atraviesa el ala. Recortar el pelo por debajo del ala y mirarlo ampliado.
- **Estrellas de día**: si el cielo empieza a oscurecer poco a poco, las estrellas asoman demasiado pronto y parecen suciedad. No encenderlas hasta que el cielo sea claramente de noche.
- **Arreglos pequeños sin repetir el plano**: como todo depende del tiempo, se renderiza solo el recuadro del fallo con los mismos ajustes y se pega con borde suave (7–15 s por fotograma en vez de 1–2 min). Guardar siempre los originales.
- **Reparto entre sesiones**: cada plano se entrega en trozos mp4 casi sin pérdida de menos de 3,9 MB, con una lista de primer fotograma, cantidad y sha256. Quien monta comprueba huella y número, mira una hoja del plano, lo cierra y borra los PNG para no llenar el disco. Preguntar a todas qué les falta antes de repartir de nuevo.
- **Las tareas largas se cortan a las 2 h**: el render debe saltarse lo ya hecho y poder relanzarse sin perder nada.
- **Cambio de cara a mitad de plano**: cada expresión es una figura distinta con su propia fase de respiración, así que al cambiarla la cabeza pega un tirón de un fotograma. Mezclar la postura de la vieja a la nueva durante 8 fotogramas (la boca y los ojos sí cambian de golpe). `finish.py check` lo delata como «salto lejos de un corte».
- **Mirar siempre los saltos del check**: no son solo ruido. De seis avisos, cinco eran normales (parpadeo, cortina que se abre) y uno era un tirón de verdad.
- **Subtítulo y boca**: en un primer plano la palabra cae justo en la boca. Mirar una hoja de la película con subtítulos y bajar la palabra a la ropa en esos planos con `"caption": 0.87` (o `.89`) en `episode.json`.
- **No borrar motas del cielo con filtros si hay bombillas, banderines o nubes cerca**: se come sus bordes. Mejor volver a renderizar solo la franja de cielo sin estrellas y pegarla.

### Gancho en primera persona y pausas recortadas (2026-12-30, pedido por el usuario)
- **Altura de los ojos y paso de persona**: cámara a 1,85 m, avanza 1,5 m/s, sube y baja 4 cm por paso, gran angular (78° en vertical). La mirada sigue la acción de un lado a otro con giros suaves; sin zoom y sin inclinar el horizonte.
- **Tres golpes, cada uno más cerca** (75, 45 y 25 m) en 3 segundos, y el cuarto viene hacia la cámara y corta en el máximo. El plano siguiente empieza con el mismo gesto ya hecho: el corte no se nota.
- **Primer fotograma con la acción empezada**: nada de calle vacía al arrancar.
- **Quien corre hacia la cámara tiene que esquivarla por un lado fijo.** Si no, la cara se corta contra el objetivo; si el lado se decide en cada fotograma, salta de un lado al otro.
- **Temblor solo en el golpe**, corto y que se apague en medio segundo; crece con la cercanía.
- **Mirar el suelo**: en primera persona la calzada ocupa un tercio del cuadro y se ven los cruces de marcas viales que desde arriba no molestaban.
- **Pausas**: `tighten.py` quita los últimos fotogramas del plano saliente donde la voz calla, sin volver a comprimir. En dos minutos salieron 13 segundos.
- **A pie de calle, los figurantes de relleno se notan.** Las figuras sencillas sin cara (pensadas para verse desde lejos) hay que quitarlas a menos de unos 40 m de la cámara y dejar solo las que tienen cara. Para saber qué objeto es: rayo desde la cámara por ese píxel, **después** de fijar la resolución vertical; si no, la proporción cambia y se apunta a otro.
- **Subtítulos en primera persona**: la gente que se acerca ocupa el centro bajo del cuadro, así que la palabra baja al asfalto (`caption: .88` en ese plano y en el siguiente si una palabra cruza el corte).
- Una pausa larga puede ser una respiración de asombro del narrador: antes de recortarla, escuchar qué hay dentro.

### Gancho de cuatro puntos de vista (2026-12-30, tras decir el usuario que tres golpes iguales «no retienen»)
- **Una perspectiva por trozo de frase**, de 1,1 a 1,3 s cada una, con el corte en la pausa o entre dos palabras. Alternar escala y temperatura: calle → vista cenital → objeto contra el objetivo → interior cálido con caras.
- **Desde lo más alto**: cámara pegada al brazo o al objeto que cae, con nubes entre medias que se apartan al bajar. Los huecos de las manzanas se llenan de jardín; desde arriba, el pavimento vacío canta.
- **Contra la cámara**: el objeto sale de una nube lejana (así no se ve dónde termina) y crece hasta tapar el cuadro. Ese tapado hace de corte.
- **Interior con amenaza detrás**: caras tranquilas delante, y por la ventana algo que solo ve el espectador. Ellos reaccionan a mitad del plano. La pared del fondo se atraviesa con `clip_start`; las casas de enfrente se ocultan para tener cielo y contraste azul-naranja.
- Lo que se acerca a una ventana debe verse **entero y pequeño primero**: si entra ya enorme, son bultos que nadie reconoce.

### El mismo gancho, ya aprobado, sobre una frase más corta (2026-12-30)
- Orden final: **calle → contra la cámara → desde lo más alto → cena con ventana → la acción**. Duraciones 1,1 · 1,1 · 0,8 · 1,2 s. A 0,8 s la vista cenital se sigue leyendo; menos no.
- **El susto va en la pausa y el corte en el verbo.** Las caras cambian mientras el narrador calla y el plano siguiente empieza ya con el tirón en el verbo. Adelanta el golpe medio segundo sin acelerar nada.
- El plano de la acción puede empezar 20 fotogramas más tarde que en su versión larga: se entra con el gesto en marcha.
- Si sobra una frase, las escenas buenas no se tiran: se mueven a la palabra que mejor las explica (la caída desde el cielo).
- Una mano con los dedos hacia abajo se lee como mano; de canto o con el pulgar hacia abajo, no. Se prueba primero a 400 px con cuatro o cinco instantes por plano.
- El sonido también cambia de sitio en cada plano: tirón y grietas, viento que crece hasta tapar el objetivo, viento de caída, cubiertos y cristales que tiemblan. Funciones en `blender/studio/sounds.py`.

## Criatura gigante hecha de personas (receta probada, 2026-12-30)
- **Una piel continua**: unir esferas a lo largo de curvas, remallar por vóxeles y suavizar. Sin eso se ven bolas y huecos.
- **Dos niveles sobre los mismos puntos y colores**: de lejos, escamas brillantes; de cerca, personas. Puntos repartidos por área con separación mínima y más densos en la cabeza.
- **Color por zonas continuo** (ruido suave, lomo oscuro, barriga con franjas), dado por `object color` a una sola malla instanciada.
- **Ojos**: de lejos, esfera brillante con iris pintado por coordenadas; de cerca, anillos de personas. Siempre con párpados y ceja.
- **Fuego**: de lejos, volumen con emisión y ruido; de cerca, velas y gente.
- **Entorno completo**: terreno con río, montañas con nieve según la altura, miles de árboles, casas, hierba y flores, nubes remalladas, bruma por distancia, y al final bloom y viñeta suaves.
- Coste medido: unos 7-8 min por imagen de 1080×1920 con 64 muestras en 4 núcleos; una prueba a 540 px, 1-2 min.

### Qué subió la calidad de verdad (2026-12-31, tras un rechazo)
- **Atardecer en vez de mediodía**: contraluz naranja fuerte, luz de relleno cálida y azul por el lado contrario; cielo saturado con sol pequeño. Con vista `Standard` (AgX lo dejaba lavado).
- **La criatura en movimiento**: volando, con una deformación única y suave del espacio (aleteo, cola, cuello) aplicada a piel, escamas, dientes y alas; cámara desde abajo e inclinada para que las alas crucen el vertical.
- **De cerca**: personajes completos de `assets.person` + `motion.rig` (saludan, trepan, se agarran, gritan), **erguidos y mirando a cámara**, con luz de área en la cara; figuras pequeñas detrás.
- **Pueblo bonito**: casas de entramado con tejas una a una, ventanas encendidas, jardineras, adoquines, puente, río, torre, árboles de colores, faroles y vecinos.

### Cómo se colocan las personas (corregido por el usuario con las referencias, 2026-12-31)
- **Un solo personaje**: mismo tamaño y mismo traje para todos (el color del traje es el de la zona). Nada de mezclar figuras grandes y pequeñas.
- **En filas ordenadas** sobre una rejilla que sigue el cuerpo (anillos a lo largo de una línea cola→hocico, alternando media posición), erguidos y mirando hacia fuera; en el primer plano la cámara se inclina para que las filas queden horizontales.
- **Ojos = anillos concéntricos de personas** con colores de iris y pupila.
- Algunos sostienen **pancartas verdes** con su oficio.
- **De lejos, piel limpia y fina**: escamas lisas iguales, en las mismas filas, sin ruido de color; vientre en bandas anchas; alas lisas; cuernos y garras sin escamas.

### Gancho que impacta y muñeco Roblox (2026-12-31)
- **La criatura sobre un valle**: terreno de paredes altas con río, cascadas, miles de árboles y un pueblo abajo; un risco con personajes en primer plano que dan la escala; contraluz con **rayos de sol** en postproceso; criatura agrandada (~1,3) con las alas arriba y el fuego saliendo **de lado**, sin tapar la cara.
- **Muñeco Roblox** (no otro estilo): cabeza cilíndrica redondeada con cara clásica (ojos ovalados con brillo y sonrisa), torso 2×2, brazos y piernas 1×2, manos a la vista, biseles de 3 segmentos. El mismo para todos, también para los vecinos.
- **Incendio**: llamas grandes en varios tejados, columnas de humo oscuro y cielo rojo; bajar la exposición.
