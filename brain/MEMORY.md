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
