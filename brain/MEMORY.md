# Memoria del cerebro: preferencias y decisiones del usuario

Lo que el usuario ha pedido explícitamente. Tiene prioridad sobre cualquier valor por defecto. Añade una línea con fecha cada vez que des o recibas un comentario nuevo.

## Preferencias del usuario
- **2026-12-07.** "No importa si la idea es sobre fútbol o agricultura o lo que sea, debes dejarla en este mismo estilo." Por tanto, el tema solo cambia el set, los roles y los props; nunca cambia el estilo.
- **2026-12-07.** "Refina cada detalle, sigue fielmente la biblioteca, desde los movimientos, expresiones, movimiento de cámara y los colores. Valora también las texturas." Por tanto, `validate()` rechaza los assets ajenos a la biblioteca, los colores salen de la paleta y las texturas PBR son sutiles.
- **Petición original.** Superar la calidad de movimiento de las referencias conservando su lenguaje visual. Comprobar el resultado visualmente, "sobre todo fotograma por fotograma". No inventar detalles de los vídeos.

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
