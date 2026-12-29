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
