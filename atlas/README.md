# Atlas visual de la biblioteca

> Generado por `node tools/atlas.mjs` a partir del código (no editar a mano). Fecha: 2026-12-30.

El atlas existe para que la IA **vea** cada recurso antes de combinarlo. Antes de escribir o corregir un guion de beats:

1. Abre (Read) la hoja de la categoría que vas a usar: es una imagen con fotogramas etiquetados con el **id exacto**.
2. Busca el id en `atlas/catalog.json` → hoja, fila/columna, duración, verbo correcto (`play` / `overlay` / `moveTo`) y descripción.
3. Para combinaciones usa primero una **receta** (`src/library/recipes.js`, hoja `recipes.jpg`): son fragmentos ya verificados.
4. Para colocar personajes mira el **mapa** del escenario (`environments.jpg`, 4.ª columna): los puntos rosas son los `spots`.

## Hojas

- [`motions_idle.jpg`](motions_idle.jpg) — MOVIMIENTOS · idle
- [`motions_locomotion.jpg`](motions_locomotion.jpg) — MOVIMIENTOS · locomotion
- [`motions_gesture.jpg`](motions_gesture.jpg) — MOVIMIENTOS · gesture
- [`motions_reaction.jpg`](motions_reaction.jpg) — MOVIMIENTOS · reaction
- [`motions_action.jpg`](motions_action.jpg) — MOVIMIENTOS · action
- [`expressions.jpg`](expressions.jpg) — EXPRESIONES
- [`micro.jpg`](micro.jpg) — MICROEXPRESIONES · HABLAR · PARPADEO
- [`characters.jpg`](characters.jpg) — PERSONAJES Y ROLES
- [`props.jpg`](props.jpg) — PROPS
- [`environments.jpg`](environments.jpg) — ESCENARIOS
- [`camera.jpg`](camera.jpg) — CÁMARA
- [`textures.jpg`](textures.jpg) — TEXTURAS (PBR procedural)
- [`palette.jpg`](palette.jpg) — PALETA · SUBTÍTULOS · ILUMINACIÓN
- [`recipes.jpg`](recipes.jpg) — RECETAS · combinaciones probadas

## Cómo leer cada hoja

- **motions_*.jpg**: una fila por clip, 6 fotogramas de 0 % a 100 % de su duración. La etiqueta inferior es el tiempo desde el inicio del clip. Los gestos son `overlay` (brazos y cabeza) y se suman a cualquier cuerpo (idle, walk, run). El resto se reproduce con `play`.
- **expressions.jpg / micro.jpg**: la cara asentada; las micro muestran su curva en el tiempo.
- **characters.jpg**: presets y roles de tema; el id es el de `cast.preset` o del rol.
- **props.jpg**: cada prop encuadrado por su caja; el tamaño real (studs) está en el catálogo.
- **environments.jpg**: establecimiento con el `establishAz` del tema, plano de pareja en `stage`, contraplano y mapa cenital con spots (+x a la derecha, +z hacia abajo de la imagen = hacia la cámara de az 0).
- **camera.jpg**: framings, ángulos y cada tipo de plano a 0/25/50/75/100 % de su duración.
- **textures.jpg / palette.jpg**: materiales, colores, subtítulos y presets de luz.
- **recipes.jpg**: combinaciones completas, fotograma a fotograma.

## Reglas de combinación (resumen)

- Un solo `play` a la vez (cuerpo entero); los `overlay` se apilan encima y se cortan con `stopOverlay`.
- `moveTo` cancela el `play` en curso; un `play` no-loop detiene la locomoción (desacelera).
- Las expresiones son independientes del cuerpo: `express` + `talk` + `micro` en cualquier momento.
- `kick` siempre con `propThrow` del balón a +0.30 s (contacto del pie).
- La mirada (`lookAt`) arrastra ojos → cabeza → torso; úsala antes de un `faceTo` para que el giro se lea natural.
- `crashZoom` dura 0.7 s y **siempre** se corta a otro plano (dutchPush en la misma cara): si se deja correr acaba dentro del personaje (ver camera.jpg).
- `whip` y `truck` sacan al sujeto de cuadro al final: córtalos antes del 75 %.
- Con hierba alta (meadow, farm) evita `wormsEye` y `lowHero` en planos abiertos: la hierba tapa la cara. Usa `el` ≥ −0.15.
- Un brazo levantado (wave, cheer, pointUp) sale de un `cowboy`/`medium`: usa `full` o deja que el push empiece en `full`.
- Nunca pongas una cámara `follow` delante de alguien que corre: usa un plano fijo amplio que le deje cruzar el cuadro.

## Recetas

### greetWave

Happy greeting to camera: browFlash → smile → wave overlay while talking. **Cuándo:** hola / hello / presenting oneself; first beat of a video. Duración 2.4 s. _framing full/wide only: the raised hand leaves a cowboy or medium frame. wave is an OVERLAY (arms+head) so the idle body keeps breathing; never play() it._

```json
{"actions":[[0,"a","lookAt","camera"],[0,"a","micro","browFlash"],[0.1,"a","express","happy"],[0.2,"a","overlay","wave"],[0.3,"a","talk",1.8]],"shots":[{"t":0,"type":"push","subject":"a","framing":"full","az":0.3,"el":0.03,"push":0.15}]}
```

### walkAndWave

Walks in and waves without stopping (overlay on top of the procedural gait). **Cuándo:** arriving somewhere, meeting someone on the way. Duración 3.2 s. _moveTo first, overlay after ≥0.5 s so the gait is established._

```json
{"actions":[[0,"a","moveTo",[[0,9]],{"style":"walk"}],[0,"a","express","happy"],[0.8,"a","overlay","wave"],[0.8,"a","lookAt","camera"]],"shots":[{"t":0,"type":"follow","subject":"a","framing":"full","az":0.7,"el":0.06}]}
```

### shockReaction

Something surprising: doubleTake micro → shock face → reactShock body, camera crash-zooms. **Cuándo:** ¡! sentences, discoveries, scares. Duración 1.8 s. _crashZoom lasts 0.7 s then cut to a dutchPush on the same face (reaction grammar)._

```json
{"actions":[[0,"a","micro","doubleTake"],[0.08,"a","express","shock"],[0.1,"a","play","reactShock"],[0.1,"a","lookAt","camera"]],"shots":[{"t":0,"type":"crashZoom","subject":"a","framing":"medium","az":0.25,"el":-0.1,"duration":0.7},{"t":0.7,"type":"dutchPush","subject":"a","framing":"medium","az":0.35,"el":-0.12,"push":0.12}]}
```

### pointAndLook

a points at something off-screen; b turns head first, then body (successive breaking). **Cuándo:** mira / look / allí — directing attention. Duración 2.6 s. _the look target is a world point; keep it in front of the camera half-space so faces stay readable._

```json
{"actions":[[0,"a","lookAt",[6,6,-14]],[0.15,"a","overlay","point"],[0.1,"a","express","surprise"],[0.2,"a","talk",1.2],[0.5,"b","lookAt",[6,6,-14]],[0.9,"b","faceTo",[6,0,-14]],[0.9,"b","express","confused"]],"shots":[{"t":0,"type":"push","between":["a","b"],"framing":"full","az":0.35,"el":0.05,"push":0.12}]}
```

### dialogueBeat

a speaks with talkGesture; b listens, nods and keeps eye contact. **Cuándo:** any spoken sentence between two characters. Duración 3 s. _camera azimuth toward the LISTENER side (azToward) so the speaker is 3/4, never in profile._

```json
{"actions":[[0,"a","lookAt","b"],[0,"b","lookAt","a"],[0,"a","express","happy"],[0.1,"a","overlay","talkGesture"],[0.1,"a","talk",2.4],[1.4,"b","play","nod"],[1.4,"b","express","happy",0.6],[2.6,"a","stopOverlay","talkGesture"]],"shots":[{"t":0,"type":"push","subject":"a","framing":"cowboy","az":0.5,"el":0.03,"push":0.15},{"t":1.4,"type":"push","subject":"b","framing":"cowboy","az":-0.5,"el":0.03,"push":0.12}]}
```

### laughTogether

Shared joke: reactLaugh on a, b joins 0.3 s later (overlap reads as genuine). **Cuándo:** jaja / funny / broma. Duración 2.4 s.

```json
{"actions":[[0,"a","express","joy"],[0,"a","play","reactLaugh"],[0.3,"b","express","joy"],[0.3,"b","play","reactLaugh"]],"shots":[{"t":0,"type":"push","between":["a","b"],"framing":"cowboy","az":0.2,"el":0.02,"push":0.15}]}
```

### celebrate

Victory: jump straight into a cheer overlay with joy face. **Cuándo:** ganar / gol / lo conseguí / yes! Duración 2.4 s. _low hero angle (el < 0) for triumph._

```json
{"actions":[[0,"a","express","joy"],[0,"a","play","jump"],[0.9,"a","overlay","cheer"],[0.9,"a","lookAt","camera"]],"shots":[{"t":0,"type":"push","subject":"a","framing":"full","az":0.3,"el":-0.12,"push":0.08,"offset":[0,1.4,0],"dist":15}]}
```

### sadBeat

Disappointment: reactSad then idleSad loop, gaze down. **Cuándo:** perder / triste / sad / no puede ser. Duración 3 s. _slightly high angle makes the character small; gaze only a little down so the face stays readable._

```json
{"actions":[[0,"a","express","sad"],[0,"a","play","reactSad",{"next":"idleSad"}],[0.2,"a","lookAt",[0,2.6,6]]],"shots":[{"t":0,"type":"push","subject":"a","framing":"cowboy","az":0.25,"el":0.1,"push":0.15}]}
```

### runUpKick

Run-up → kick → ball flies (propThrow 0.3 s after the kick starts = foot contact). **Cuándo:** chutar / kick / tirar a puerta. Duración 3 s. _ball sits 1.35 studs in front of the kicking foot at the end of the run (swing arc). Never play kick without the propThrow at +0.30 s._

```json
{"actions":[[0,"a","setPosition",-6,0,1.5707963267948966],[0,"a","express","determined"],[0,"a","moveTo",[[0,0]],{"style":"run"}],[0.95,"a","play","kick"],[1.25,null,"propThrow","ball",[16,-6],{"duration":0.8,"height":2.2,"bounces":1,"roll":0.6}],[2,"a","express","joy"]],"shots":[{"t":0,"type":"follow","subject":"a","framing":"wide","az":0.9,"el":0.05},{"t":1.6,"type":"push","subject":"a","framing":"full","az":0.6,"el":-0.08,"push":0.15}],"props":{"ball":{"type":"soccerBall","at":[1.35,0]}}}
```

### plantSeed

Walk to a mark, kneel and plant, stand up pleased. **Cuándo:** plantar / sembrar / plant / sow. Duración 3.2 s. _plant reads best in 3/4 profile at eye level (az ≈ 1)._

```json
{"actions":[[0,"a","moveTo",[[0,3]],{"style":"walk"}],[0.9,"a","play","plant"],[0.9,"a","lookAt",[0,0,5]],[2.6,"a","express","happy"],[2.6,"a","lookAt","camera"]],"shots":[{"t":0,"type":"push","subject":[0,0,3],"framing":"full","az":1,"el":0.03,"push":0.1}]}
```

### thinkShrug

Doubt: headScratch with confused face, ends in a shrug. **Cuándo:** no sé / hmm / ¿qué? / I don’t know. Duración 3 s.

```json
{"actions":[[0,"a","express","confused"],[0,"a","overlay","headScratch"],[0.2,"a","lookAt",[2,6,3]],[1.8,"a","overlay","shrug"],[1.8,"a","lookAt","camera"],[1.9,"a","talk",0.8]],"shots":[{"t":0,"type":"push","subject":"a","framing":"cowboy","az":0.3,"el":0.03,"push":0.15}]}
```

### fleePanic

Fear: panicArms overlay while running away from the threat. **Cuándo:** ¡corre! / huir / run away / monster. Duración 2.4 s. _a fixed wide shot that lets the character cross the frame; never put a follow camera in front of a runner._

```json
{"actions":[[0,"a","express","fear"],[0,"a","moveTo",[[-9,2]],{"style":"run"}],[0.1,"a","overlay","panicArms"]],"shots":[{"t":0,"type":"push","subject":[-4.5,0,1],"framing":"wide","az":0.1,"el":0.12,"push":0.1,"dist":30}]}
```

### ballFallsOffEdge

The ball leaves the pitch: kick, the ball sails past the edge and falls into the clouds; the kicker freezes with a gulp. **Cuándo:** ball out / se va fuera / no se puede echar el balón fuera / lost ball. Duración 3.6 s. _kick + propThrow to the last blade of grass, then propPath takes it over the edge (no ground to bounce on). Cut to the edge shot as it leaves: the fall IS the joke._

```json
{"actions":[[0,"a","setPosition",-6,0,1.5707963267948966],[0,"a","express","determined"],[0,"a","moveTo",[[0,0]],{"style":"run"}],[0.95,"a","play","kick"],[1.25,null,"propThrow","ball",[24,0,-2],{"duration":0.75,"height":3.2,"bounces":0}],[2,null,"propPath","ball",[[0,24,0.55,-2],[0.5,27,-2,-2.5],[2,31,-90,-4]]],[1.9,"a","express","fear"],[1.9,"a","lookAt",[30,-10,-3]],[2,"a","micro","gulp"]],"shots":[{"t":0,"type":"static","subject":[4,2,0],"framing":"wide","az":0.55,"el":0.05,"dist":34},{"t":1.7,"type":"static","subject":[26,-4,-3],"framing":"wide","az":0.5,"el":0.1,"dist":30}],"props":{"ball":{"type":"soccerBall","at":[1.35,0]}}}
```

### ballComesBack

A ball rises from below the pitch edge and lands back on the grass (someone caught it / kicked it back). **Cuándo:** devuelve el balón / kicks it back / the ball returns / volvió. Duración 2.6 s. _pairs with ballFallsOffEdge: same x, the ball comes back up the way it fell._

```json
{"actions":[[0,"a","express","surprise"],[0,"a","lookAt",[8,-4,-2]],[0.1,null,"propPath","ball",[[0,8,-30,-2],[0.9,8,6,-1.5],[1.7,6,0.55,0]]],[1.6,"a","express","joy"],[1.6,"a","lookAt","camera"]],"shots":[{"t":0,"type":"static","subject":[7,1,-1],"framing":"wide","az":0.3,"el":0.04,"dist":28}],"props":{"ball":{"type":"soccerBall","at":[8,-30,-2]}}}
```

### keeperSleeps

Goalkeeper asleep: sits (or hangs in the hammock), sleepy face, slow breathing; wakes with a double take. **Cuándo:** portero duerme / keeper sleeps / hammock / never wakes. Duración 3.2 s. _cast a with idle:"sit" in a hammock/net spot; the awake beat is a recipe of its own for the final._

```json
{"actions":[[0,"a","express","sleepy",1],[0,"a","lookAt",[0,0,20]],[2.3,"a","micro","doubleTake"],[2.4,"a","express","shock"]],"shots":[{"t":0,"type":"static","subject":"a","framing":"full","az":0.45,"el":0}]}
```

### penaltyDuel

Penalty: striker (a) and keeper (b) face each other; striker runs, keeper dives; slow-motion feel through a locked wide. **Cuándo:** penalti / penalty / last second / last-minute shot. Duración 3.8 s. _aim the throw OUTSIDE the goal (z beyond the post, x past the goal line) for the Sky League final: the kick that goes out._

```json
{"actions":[[0,"a","setPosition",14,0,1.5707963267948966],[0,"b","setPosition",28.2,0,-1.5707963267948966],[0,"a","express","determined"],[0,"b","express","fear"],[0,"a","lookAt",[27,1.5,0]],[0,"b","lookAt",[19,1,0]],[0.4,"a","moveTo",[[18,0]],{"style":"run"}],[1.3,"a","play","kick"],[1.6,null,"propThrow","ball",[33,0,-1],{"duration":0.7,"height":3,"bounces":0}],[1.5,"b","play","jump"]],"shots":[{"t":0,"type":"static","subject":[21,2,0],"framing":"wide","az":1.1,"el":0,"dist":30},{"t":1.4,"type":"static","subject":[27,2,0],"framing":"wide","az":0.7,"el":0.05,"dist":26}],"props":{"ball":{"type":"goldenBall","at":[19.2,0]}}}
```

### teamCelebrate

Team goal celebration: cheer + joy, arms up, everybody turns to camera. **Cuándo:** gol / goal / scores / celebrate. Duración 2.6 s. _low angle (el < 0) so the raised arms and the stands behind them fill the frame._

```json
{"actions":[[0,"a","express","joy"],[0,"b","express","joy"],[0,"a","play","cheer"],[0.15,"b","play","cheer"],[0.4,"a","lookAt","camera"],[0.4,"b","lookAt","camera"]],"shots":[{"t":0,"type":"static","between":["a","b"],"framing":"full","az":0.2,"el":-0.18}]}
```

### hookFourViews

Four-view hook: eye level in the place → the big thing fills the lens → straight down from the top → calm faces while it grows behind them, and they notice. **Cuándo:** first 4–5 s of any video: an impossible thing arrives / hook / gancho / giant / falls from the sky. Duración 4.4 s. _swap the threat for the thing of the story. Each cut falls in a pause or between two words; the thing is seen whole and small before it is huge; faces change 0.5 s after the last cut, in the pause before the verb, and the action itself is cut on the verb. Never the same action twice from the same place._

```json
{"actions":[[0,"a","express","happy"],[0,"b","express","happy"],[0,"a","lookAt","b"],[0,"b","lookAt","a"],[0,null,"propPath","threat",[[0,0,26,-40],[1,0,9,-26]]],[1.1,null,"propPath","threat",[[0,2,17,-34],[0.6,1.8,11,-8],[1,1.7,5.6,9]]],[2.2,null,"propPath","threat",[[0,1.7,30,-3],[0.75,1.7,9.5,-3]]],[3,null,"propPath","threat",[[0,1.7,14,-46],[1.3,1.7,5.2,-9]]],[2.6,"a","lookAt","camera"],[2.6,"b","lookAt","camera"],[3.65,"b","express","shock"],[3.75,"a","express","shock"]],"shots":[{"t":0,"type":"static","subject":[1.7,1.2,0],"framing":"wide","az":0,"el":0.05,"dist":15,"fov":68},{"t":1.1,"type":"static","subject":[1.7,2.4,0],"framing":"wide","az":0,"el":-0.12,"dist":13,"fov":74},{"t":2.2,"type":"push","subject":[1.7,0,0],"framing":"wide","az":0.3,"el":1.25,"dist":44,"push":0.35},{"t":3,"type":"static","between":["a","b"],"framing":"medium","az":0,"el":0.02}],"props":{"threat":{"type":"soccerBall","at":[0,26,-40],"scale":5}}}
```

## Índice por id

### motions

| id | hoja | posición | nota |
|---|---|---|---|
| `idle` | motions_idle.jpg | fila 1 | Neutral standing loop. Breathing/sway are procedural (Animator), so this only holds a relaxed silhouette: arms |
| `idleBouncy` | motions_idle.jpg | fila 2 | Excited idle: rhythmic knee bounce, arms swing slightly. Use for happy/hyped characters. |
| `idleNervous` | motions_idle.jpg | fila 3 | Anxious idle: hunched, hands together, weight shifts side to side. |
| `hang` | motions_idle.jpg | fila 4 | Hanging from a bar (reference v1 "grabbed onto its branch"). Arms overhead, legs swing as a damped pendulum, t |
| `sit` | motions_idle.jpg | fila 5 | Seated on a chair/sofa of seat height ≈ 2 studs (place root at the seat front edge). |
| `castFwd` | motions_idle.jpg | fila 6 | Duelling stance: wide braced legs, right arm held straight forward at shoulder height (never lowers), left arm |
| `castUp` | motions_idle.jpg | fila 7 | Wand raised to the sky and held there (never lowers), chest open, head tilted back. |
| `broomSit` | motions_idle.jpg | fila 8 | Riding a flying broom: seated astride, legs hanging forward and bent, torso leaning into the wind, both hands  |
| `idleSad` | motions_idle.jpg | fila 9 | Slumped idle (pairs with the sad expression). |
| `sitGround` | motions_idle.jpg | fila 10 | Sitting on the ground after a fall. |
| `jump` | motions_locomotion.jpg | fila 1 | Vertical jump. Anticipation crouch 0.2 s (arms swing back) → launch 0.12 s (stretch, arms swing through) → bal |
| `jumpForward` | motions_locomotion.jpg | fila 2 | Jump travelling 3.5 studs forward; horizontal travel is linear only while airborne (ballistic), eased on take- |
| `turnAround` | motions_locomotion.jpg | fila 3 | 180° turn in place. Reference does this in 8 frames as a rigid whip; here: 2-frame counter-turn anticipation,  |
| `walk` | motions_locomotion.jpg |  | Procedural gait (anim/Gait.js) – animator.moveTo(points, {style:"walk"}). 4.8 studs/s, cycle 0.92 s. |
| `run` | motions_locomotion.jpg |  | Procedural gait – style "run". 14 studs/s, cycle ≈ 0.64 s (reference measured 0.68 s). |
| `sneak` | motions_locomotion.jpg |  | Procedural gait – style "sneak". Crouched, slow, minimal arm swing. |
| `stop` | motions_locomotion.jpg |  | Automatic: constant-deceleration arrival v=√(2ad) + inertial over-lean that settles (SecondOrder ζ=0.42). |
| `turn` | motions_locomotion.jpg |  | Automatic: heading spring (half-life 0.09–0.13 s) + bank into the curve ∝ yaw-rate × speed; speed drops in sha |
| `lookAt` | motions_locomotion.jpg |  | animator.lookAt(target): eyes lead instantly, head 0.14 s, spine 0.3 s (successive breaking), auto-blink on fa |
| `wave` | motions_gesture.jpg | fila 1 | Hello wave, right arm. Raise with overshoot (0.28 s), 3 forearm swings at ≈ 3.2 Hz with decreasing amplitude,  |
| `point` | motions_gesture.jpg | fila 2 | Point forward-up with the right arm. Small wind-up (arm pulls back 80 ms) → strike in 0.14 s (limbStrike) → ov |
| `pointUp` | motions_gesture.jpg | fila 3 | Point at something above (giant, sky). Head tilts up first (looks), then the arm follows. |
| `cheer` | motions_gesture.jpg | fila 4 | Both arms up in celebration: down-swing anticipation, explosive raise with overshoot, two pumps, release. |
| `shrug` | motions_gesture.jpg | fila 5 | "I don't know": forearms out, palms up, head tilt; holds 0.4 s, releases slower than it started. |
| `headScratch` | motions_gesture.jpg | fila 6 | Confused head scratch, right hand, 3 small scratches. |
| `facepalm` | motions_gesture.jpg | fila 7 | Hand to face, head drops into the hand (head arrives AFTER the hand – contact), long sigh hold. |
| `armsCross` | motions_gesture.jpg | fila 8 | Cross arms (use with hold: seconds). Annoyed / waiting. |
| `sixSeven` | motions_gesture.jpg | fila 9 | The 6-7 meme: both forearms out in front, palms up, bouncing alternately up and down like scales (one hand ris |
| `skibidiBop` | motions_gesture.jpg | fila 10 | Skibidi: a singing head swinging side to side and nodding on the beat (the body is hidden in the toilet). |
| `talkGesture` | motions_gesture.jpg | fila 11 | Conversational beat gestures: alternating open-hand beats on stressed syllables, never symmetric (avoids twinn |
| `clap` | motions_gesture.jpg | fila 12 | Clapping loop ≈ 2.4 Hz. Contact (hold) frame then quick release. |
| `panicArms` | motions_gesture.jpg | fila 13 | Flailing arms overhead while running away (reference v1 "we warn everyone"). Asymmetric phase between arms. |
| `nod` | motions_gesture.jpg | fila 14 | Yes nod: 2 dips, the second smaller (decay). |
| `headShake` | motions_gesture.jpg | fila 15 | No shake: 3 swings decaying 100/70/40 %. |
| `coldHug` | motions_reaction.jpg | fila 1 | Cold Palmer: arms crossed tight over the chest, knees bent, shoulders hunched and the whole body shivering fas |
| `reactShock` | motions_reaction.jpg | fila 2 | Startle: 1-frame pre-flinch, body jolts back and up (0.12 s), arms fly up defensively, hold rigid, then settle |
| `reactLaugh` | motions_reaction.jpg | fila 3 | Big laugh: lean back, shoulders/torso pump on each "ha" (≈ 4.5 Hz, decaying), then wipe-down. |
| `reactSad` | motions_reaction.jpg | fila 4 | Deflate: a short sigh-in (chest rises), then everything sinks – head, shoulders, spine. Chains into idleSad. |
| `lookAround` | motions_reaction.jpg | fila 5 | Searching: head snaps left (eyes lead via face), hold, then a slower sweep right, back to centre. Spine follow |
| `fallSit` | motions_reaction.jpg | fila 6 | Knocked back onto the bottom: stagger step, hips drop with gravity (quadIn), impact squash + bounce. |
| `kick` | motions_action.jpg | fila 1 | Right-foot kick (football). Wind-up 0.18 s: plant left foot, right thigh back, knee folded, torso coils (spine |
| `plant` | motions_action.jpg | fila 2 | Crouch and plant / pat the soil (agriculture). Weight goes down with a weightShift ease (heavy body), right ha |
| `dig` | motions_action.jpg | fila 3 | Digging / hoeing loop (agriculture, construction). Both hands together on an implied handle: lift high (antici |
| `broomFly` | motions_action.jpg | fila 4 | Flying a broom: seated astride, leaning into the wind, both hands on the handle, legs hanging, a gentle sway a |
| `castForward` | motions_action.jpg | fila 5 | Wand duel: lunge with the front knee bent, wand arm thrust straight forward at shoulder height, off hand pulle |
| `castStrain` | motions_action.jpg | fila 6 | Holding a spell against a stronger one: the lunge pose with the whole body trembling from the effort, head dow |

### expressions

| id | hoja | posición | nota |
|---|---|---|---|
| `neutral` | expressions.jpg | fila 1, col 1 | Rest face with a faint smile (the default Roblox-style face). |
| `happy` | expressions.jpg | fila 1, col 2 | Warm smile, cheeks push the lower lid (Duchenne squint). |
| `joy` | expressions.jpg | fila 1, col 3 | Laughing out loud – head tips back (reference: dragonfly rider "bro"). |
| `sad` | expressions.jpg | fila 1, col 4 | Frown, worried brows, gaze and head drop, shoulders sink (reference: "except me"). |
| `surprise` | expressions.jpg | fila 1, col 5 | O-mouth, brows high, eyes wide, pupils contract; body pulls back (reference: running "O" face). |
| `shock` | expressions.jpg | fila 1, col 6 | Extreme surprise with a hint of fear. |
| `angry` | expressions.jpg | fila 1, col 7 | V-brows, gritted teeth, chin down, chest forward. |
| `fear` | expressions.jpg | fila 2, col 1 | Inner brows up, eyes wide, mouth stretched sideways, body contracts. |
| `confused` | expressions.jpg | fila 2, col 2 | One brow up, lopsided mouth, head tilt, eyes glance up-side. |
| `disgust` | expressions.jpg | fila 2, col 3 | Nose-wrinkle squint, asymmetric mouth, head turns away. |
| `smug` | expressions.jpg | fila 2, col 4 | Half-lidded eyes, one-sided smile, chin up. |
| `determined` | expressions.jpg | fila 2, col 5 | Focused, slight frown of concentration, closed confident mouth. |
| `sleepy` | expressions.jpg | fila 2, col 6 | Heavy lids, everything droops. |
| `love` | expressions.jpg | fila 2, col 7 | Closed happy eyes "^^", strong blush (reference: grandma with hearts). |

### micro

| id | hoja | posición | nota |
|---|---|---|---|
| `browFlash` | micro.jpg | fila 1 | Recognition / greeting eyebrow flash. |
| `wince` | micro.jpg | fila 2 | Pain / cringe. |
| `doubleTake` | micro.jpg | fila 3 | Eyes pop open for a split second. |
| `smirkTwitch` | micro.jpg | fila 4 | One corner of the mouth twitches. |
| `gulp` | micro.jpg | fila 5 | Nervous swallow. |

### characters

| id | hoja | posición | nota |
|---|---|---|---|
| `noah` | characters.jpg | fila 1, col 1 | noah · Noah |
| `pip` | characters.jpg | fila 1, col 2 | pip · Pip |
| `leo` | characters.jpg | fila 1, col 3 | leo · Leo |
| `milo` | characters.jpg | fila 1, col 4 | milo · Milo |
| `granny` | characters.jpg | fila 1, col 5 | granny · Granny |
| `teacher` | characters.jpg | fila 1, col 6 | teacher · Mr. Reed |
| `elder` | characters.jpg | fila 1, col 7 | elder · Elder Oak |
| `buzz` | characters.jpg | fila 1, col 8 | buzz · Buzz |
| `striker` | characters.jpg | fila 2, col 1 | striker (football) |
| `teammate` | characters.jpg | fila 2, col 2 | teammate (football) |
| `keeper` | characters.jpg | fila 2, col 3 | keeper (football) |
| `coach` | characters.jpg | fila 2, col 4 | coach (football) |
| `referee` | characters.jpg | fila 2, col 5 | referee (football) |
| `farmer` | characters.jpg | fila 2, col 6 | farmer (farm) |
| `farmKid` | characters.jpg | fila 2, col 7 | farmKid (farm) |
| `grandpa` | characters.jpg | fila 2, col 8 | grandpa (farm) |
| `brazil_9` | characters.jpg | fila 3, col 1 | striker (skyLeague) |
| `brazil_10` | characters.jpg | fila 3, col 2 | teammate (skyLeague) |
| `brazil_keeper` | characters.jpg | fila 3, col 3 | keeper (skyLeague) |
| `brazil_coach` | characters.jpg | fila 3, col 4 | coach (skyLeague) |
| `ref` | characters.jpg | fila 3, col 5 | referee (skyLeague) |
| `brazil_fan0` | characters.jpg | fila 3, col 6 | fan (skyLeague) |
| `japan_9` | characters.jpg | fila 3, col 7 | striker (skyJapan) |
| `japan_10` | characters.jpg | fila 3, col 8 | teammate (skyJapan) |
| `japan_keeper` | characters.jpg | fila 4, col 1 | keeper (skyJapan) |
| `japan_coach` | characters.jpg | fila 4, col 2 | coach (skyJapan) |
| `japan_fan0` | characters.jpg | fila 4, col 3 | fan (skyJapan) |
| `italy_9` | characters.jpg | fila 4, col 4 | striker (skyItaly) |
| `italy_10` | characters.jpg | fila 4, col 5 | teammate (skyItaly) |
| `italy_keeper` | characters.jpg | fila 4, col 6 | keeper (skyItaly) |
| `italy_coach` | characters.jpg | fila 4, col 7 | coach (skyItaly) |
| `italy_fan0` | characters.jpg | fila 4, col 8 | fan (skyItaly) |
| `england_9` | characters.jpg | fila 5, col 1 | striker (skyEngland) |
| `england_10` | characters.jpg | fila 5, col 2 | teammate (skyEngland) |
| `england_keeper` | characters.jpg | fila 5, col 3 | keeper (skyEngland) |
| `england_coach` | characters.jpg | fila 5, col 4 | coach (skyEngland) |
| `england_fan0` | characters.jpg | fila 5, col 5 | fan (skyEngland) |
| `argentina_9` | characters.jpg | fila 5, col 6 | striker (skyArgentina) |
| `argentina_10` | characters.jpg | fila 5, col 7 | teammate (skyArgentina) |
| `argentina_keeper` | characters.jpg | fila 5, col 8 | keeper (skyArgentina) |
| `argentina_coach` | characters.jpg | fila 6, col 1 | coach (skyArgentina) |
| `argentina_fan0` | characters.jpg | fila 6, col 2 | fan (skyArgentina) |
| `netherlands_9` | characters.jpg | fila 6, col 3 | striker (skyNetherlands) |
| `netherlands_10` | characters.jpg | fila 6, col 4 | teammate (skyNetherlands) |
| `netherlands_keeper` | characters.jpg | fila 6, col 5 | keeper (skyNetherlands) |
| `netherlands_coach` | characters.jpg | fila 6, col 6 | coach (skyNetherlands) |
| `netherlands_fan0` | characters.jpg | fila 6, col 7 | fan (skyNetherlands) |
| `egypt_9` | characters.jpg | fila 6, col 8 | striker (skyEgypt) |
| `egypt_10` | characters.jpg | fila 7, col 1 | teammate (skyEgypt) |
| `egypt_keeper` | characters.jpg | fila 7, col 2 | keeper (skyEgypt) |
| `egypt_coach` | characters.jpg | fila 7, col 3 | coach (skyEgypt) |
| `egypt_fan0` | characters.jpg | fila 7, col 4 | fan (skyEgypt) |
| `japan_11` | characters.jpg | fila 7, col 5 | jstriker (skyFinal) |
| `japan_7` | characters.jpg | fila 7, col 6 | jteammate (skyFinal) |
| `mom` | characters.jpg | fila 7, col 7 | mom (común) |
| `dad` | characters.jpg | fila 7, col 8 | dad (común) |

### camera

| id | hoja | posición | nota |
|---|---|---|---|
| `framing:extremeClose` | camera.jpg | fila 1, col 1 | Eyes/face only – reaction beats. |
| `framing:close` | camera.jpg | fila 1, col 2 | Head and shoulders – dialogue, expressions. |
| `framing:medium` | camera.jpg | fila 1, col 3 | Waist up – gestures (most common in the references). |
| `framing:cowboy` | camera.jpg | fila 1, col 4 | Mid-thigh up. |
| `framing:full` | camera.jpg | fila 1, col 5 | Whole body with headroom – actions, jumps. |
| `framing:wide` | camera.jpg | fila 1, col 6 | Characters in their environment. |
| `framing:extremeWide` | camera.jpg | fila 1, col 7 | Establishing shot of the set. |
| `angle:eye` | camera.jpg | fila 2, col 1 |  |
| `angle:lowHero` | camera.jpg | fila 2, col 2 |  |
| `angle:low` | camera.jpg | fila 2, col 3 |  |
| `angle:high` | camera.jpg | fila 2, col 4 |  |
| `angle:birdsEye` | camera.jpg | fila 2, col 5 |  |
| `angle:wormsEye` | camera.jpg | fila 2, col 6 |  |
| `shot:dollyIn` | camera.jpg | fila 3 | Slow dolly-in: travels along the lens axis, subject centred and whole. |
| `shot:pullOut` | camera.jpg | fila 4 | Slow pull-out: back and slightly up, uncovers the surroundings. |
| `shot:pedestal` | camera.jpg | fila 5 | Rises or sinks looking 15–20° up: monumental height. |
| `shot:push` | camera.jpg | fila 6 | Slow dolly-in (dominant reference move). |
| `shot:pull` | camera.jpg | fila 7 | Dolly-out revealing the set. |
| `shot:static` | camera.jpg | fila 8 | Locked-off with a breath of handheld. |
| `shot:orbit` | camera.jpg | fila 9 | Arc around the subject. |
| `shot:crane` | camera.jpg | fila 10 | Camera rises/tilts down (reveal). |
| `shot:truck` | camera.jpg | fila 11 | Lateral travelling: camera and target slide together (profile / 3/4 action). |
| `shot:crashZoom` | camera.jpg | fila 12 | Accelerating zoom into a detail, ends on a cut. |
| `shot:whip` | camera.jpg | fila 13 | Fast whip-pan between subjects. |
| `shot:dutchPush` | camera.jpg | fila 14 | Push with a slow dutch roll (tension). |
| `shot:follow` | camera.jpg | fila 15 | Travels at the speed of the subject. |

### textures

| id | hoja | posición | nota |
|---|---|---|---|
| `plastic` | textures.jpg | fila 1, col 1 |  |
| `fabric` | textures.jpg | fila 1, col 2 |  |
| `knit` | textures.jpg | fila 1, col 3 |  |
| `wood` | textures.jpg | fila 1, col 4 |  |
| `stone` | textures.jpg | fila 1, col 5 |  |
| `grass` | textures.jpg | fila 1, col 6 |  |
| `turf` | textures.jpg | fila 2, col 1 |  |
| `soil` | textures.jpg | fila 2, col 2 |  |
| `asphalt` | textures.jpg | fila 2, col 3 |  |
| `bark` | textures.jpg | fila 2, col 4 |  |
| `metal` | textures.jpg | fila 2, col 5 |  |
| `brick` | textures.jpg | fila 2, col 6 |  |
| `stucco` | textures.jpg | fila 3, col 1 |  |
| `concrete` | textures.jpg | fila 3, col 2 |  |
| `paint` | textures.jpg | fila 3, col 3 |  |
| `foliage` | textures.jpg | fila 3, col 4 |  |
| `ashlar` | textures.jpg | fila 3, col 5 |  |
| `cliff` | textures.jpg | fila 3, col 6 |  |

### lighting

| id | hoja | posición | nota |
|---|---|---|---|
| `sunny` | palette.jpg | fila 4 | Outdoor midday (v1 meadow, v3 city), cinematic: warm key sun #fff5e4, sky-blue/earth bounce, rim light, sky re |
| `brightDay` | palette.jpg | fila 4 | Cinematic exterior (high-budget Blender look): warm key sun with crisp 4K shadows, blue sky/brown bounce hemis |
| `memeNight` | palette.jpg | fila 4 | Meme Street at night: deep indigo sky with a pale moon, warm lamps, coloured neon, wet-looking asphalt glow, s |
| `giantGold` | palette.jpg | fila 4 | The land of the sleeping giant: warm raking morning sun, very saturated blue sky fading to cream, aerial haze  |
| `giantWinter` | palette.jpg | fila 4 | The same land under snow: low pale-gold sun, deep blue shadows, crisp cold sky. |
| `giantDusk` | palette.jpg | fila 4 | Snowy evening: violet-blue sky, orange horizon, warm windows and lanterns glowing. |
| `gutWarm` | palette.jpg | fila 4 | Inside the giant: warm coral half-light, lantern pools, soft red haze. |
| `ogreGold` | palette.jpg | fila 4 | Giant valley at golden morning: warm low sun with long crisp shadows, deep blue sky, warm bounce, light aerial |
| `ogreWinter` | palette.jpg | fila 4 | Cold bright winter morning: pale blue sky, low soft sun, blue snow shadows. |
| `champDay` | palette.jpg | fila 4 | Championship day: high bright sun, crisp blue sky, long clean shadows, light haze, strong colour; stadium-post |
| `memeDusk` | palette.jpg | fila 4 | Meme Street: late-afternoon gold, warm low sun with long soft shadows, saturated blue sky fading to peach, lig |
| `goldenCity` | palette.jpg | fila 4 | Golden hour over the field city: warm low sun #ffe4b5 (2.6) from a diagonal for long shadows, vivid sky/turf-g |
| `cityDay` | palette.jpg | fila 4 | Sky City hook: brightDay with a thinner haze (density 0.0009) so a city 500 studs wide is still readable from  |
| `celestial` | palette.jpg | fila 4 | Heavenly hook (Sky League v4): crisp noon sun, deep saturated blue sky fading to white at the horizon, a whisp |
| `overcast` | palette.jpg | fila 4 | Grey English afternoon (Sky League · England): soft cool key, silver sky, light haze; still readable and PBR-r |
| `hogDusk` | palette.jpg | fila 4 | Hogwarts at sunset: low orange sun behind the towers, violet-blue sky bounce, long cool shadows, warm haze ove |
| `hogNight` | palette.jpg | fila 4 | Dark Mark night: storm-blue moonlight from behind, deep indigo sky with a sickly green glow on the horizon, co |
| `hogDawn` | palette.jpg | fila 4 | Hogwarts at dawn after the battle: pink-gold sun rising over the lake, soft mist, clean cool shadows. |
| `hogHall` | palette.jpg | fila 4 | Great Hall: floating candles and torches (warm point lights in the set), cool moonlight from the tall windows, |
| `hogForest` | palette.jpg | fila 4 | Forbidden Forest: cold blue moon from behind the trees, deep teal haze, a bright enough ambient so every layer |
| `hogDungeon` | palette.jpg | fila 4 | Snape's dungeon: cold stone, green cauldron glow and a few torches, almost no daylight. |
| `hogStation` | palette.jpg | fila 4 | Platform Nine and Three-Quarters: bright steamy morning through the glass roof, warm steam haze, red train. |
| `goldenHour` | palette.jpg | fila 4 | Low warm sun, long shadows (v1 ancestors flashback). |
| `warmInterior` | palette.jpg | fila 4 | Inside the giant tree (v2): warm amber bounce, green canopy light from above. |
| `softIndoor` | palette.jpg | fila 4 | Classroom / living room (v3), cinematic: warm window key with real soft shadows, gentle sky bounce (no flat wa |
| `jail` | palette.jpg | fila 4 | Petryk jail: cool dim concrete, one warm bulb and a window of daylight (the cell bulb is a PointLight in the p |
| `court` | palette.jpg | fila 4 | Petryk courtroom: warm window light from the sides, polished wood, chandeliers (PointLights in the prop). |
| `cragDay` | palette.jpg | fila 4 | Dramatic afternoon over the crag: warm low gold sun breaking through towering clouds, blue-grey sky, haze in t |
| `auroraNight` | palette.jpg | fila 4 | Lumengarde at night: green-teal auroras, a cold green moon key from the front, deep blue sky with a green glow |
| `stadiumDusk` | palette.jpg | fila 4 | Race at sunset: low orange sun from the left, violet-blue sky fading to peach, warm haze, long shadows over th |
| `candleHall` | palette.jpg | fila 4 | Great hall by candle- and star-light: warm amber key, soft violet-blue fill from the starry ceiling, light haz |
| `mistForest` | palette.jpg | fila 4 | Fog forest at night: cold cyan moon through thick layered mist, deep green shadows, dense exponential haze. |
| `duelNight` | palette.jpg | fila 4 | The night the stars go out: blue-violet moon key, cold sky with bright stars, a hint of rim light for the duel |
| `relitDawn` | palette.jpg | fila 4 | The stars are back and a new dawn glows: warm gold key, rose-teal sky, soft haze. |
| `heaven` | palette.jpg | fila 4 | Heavenly town above the clouds: low golden-pink sun, peach/blue sky, warm haze, strong bloom (halos, gold rims |
| `hiveDay` | palette.jpg | fila 4 | Inside the giant tree by day (hive reference): amber-gold haze, sun shafts from the skylight, saturated greens |
| `hiveNight` | palette.jpg | fila 4 | Inside the giant tree at night: deep blue-violet air, glowing mushrooms and lantern, fireflies, stars through  |
| `nightGlow` | palette.jpg | fila 4 | Glowing-mushroom street (v2 night shots): dark teal ambience, emissive props carry the light. |
| `storm` | palette.jpg | fila 4 | Ominous night: something blocks the moon. Cold low key, deep blue-violet sky, dense fog; faces still readable  |

### recipes

| id | hoja | posición | nota |
|---|---|---|---|
| `greetWave` | recipes.jpg | fila 1 | Happy greeting to camera: browFlash → smile → wave overlay while talking. |
| `walkAndWave` | recipes.jpg | fila 2 | Walks in and waves without stopping (overlay on top of the procedural gait). |
| `shockReaction` | recipes.jpg | fila 3 | Something surprising: doubleTake micro → shock face → reactShock body, camera crash-zooms. |
| `pointAndLook` | recipes.jpg | fila 4 | a points at something off-screen; b turns head first, then body (successive breaking). |
| `dialogueBeat` | recipes.jpg | fila 5 | a speaks with talkGesture; b listens, nods and keeps eye contact. |
| `laughTogether` | recipes.jpg | fila 6 | Shared joke: reactLaugh on a, b joins 0.3 s later (overlap reads as genuine). |
| `celebrate` | recipes.jpg | fila 7 | Victory: jump straight into a cheer overlay with joy face. |
| `sadBeat` | recipes.jpg | fila 8 | Disappointment: reactSad then idleSad loop, gaze down. |
| `runUpKick` | recipes.jpg | fila 9 | Run-up → kick → ball flies (propThrow 0.3 s after the kick starts = foot contact). |
| `plantSeed` | recipes.jpg | fila 10 | Walk to a mark, kneel and plant, stand up pleased. |
| `thinkShrug` | recipes.jpg | fila 11 | Doubt: headScratch with confused face, ends in a shrug. |
| `fleePanic` | recipes.jpg | fila 12 | Fear: panicArms overlay while running away from the threat. |
| `ballFallsOffEdge` | recipes.jpg | fila 13 | The ball leaves the pitch: kick, the ball sails past the edge and falls into the clouds; the kicker freezes wi |
| `ballComesBack` | recipes.jpg | fila 14 | A ball rises from below the pitch edge and lands back on the grass (someone caught it / kicked it back). |
| `keeperSleeps` | recipes.jpg | fila 15 | Goalkeeper asleep: sits (or hangs in the hammock), sleepy face, slow breathing; wakes with a double take. |
| `penaltyDuel` | recipes.jpg | fila 16 | Penalty: striker (a) and keeper (b) face each other; striker runs, keeper dives; slow-motion feel through a lo |
| `teamCelebrate` | recipes.jpg | fila 17 | Team goal celebration: cheer + joy, arms up, everybody turns to camera. |
| `hookFourViews` | recipes.jpg | fila 18 | Four-view hook: eye level in the place → the big thing fills the lens → straight down from the top → calm face |

### props

| id | hoja | posición | nota |
|---|---|---|---|
| `tree` | props.jpg | fila 1, col 1 |  |
| `pine` | props.jpg | fila 1, col 2 |  |
| `bush` | props.jpg | fila 1, col 3 |  |
| `grassField` | props.jpg | fila 1, col 4 | Instanced grass field with vertex-shader wind. |
| `cloud` | props.jpg | fila 1, col 5 | Volumetric-looking cloud: a dense cluster of puffs with a FLAT, shaded base (vertex colours: bright crowns, bl |
| `birdFlock` | props.jpg | fila 1, col 6 | Distant flock: little V-shaped birds that flap and glide on a slow circle (deterministic tick). |
| `pollen` | props.jpg | fila 2, col 1 | Floating dust / pollen motes in the sunlight: soft round points drifting on a slow C∞ path. |
| `hill` | props.jpg | fila 2, col 2 | Soft rolling hill / mountain for the horizon (aerial haze does the rest). |
| `skyscraper` | props.jpg | fila 2, col 3 | Glass skyscraper for the far horizon: mirror curtain wall (sky reflections) + crown. |
| `bench` | props.jpg | fila 2, col 4 | Park bench: wooden slats on cast-iron legs (rests on y = 0). |
| `curb` | props.jpg | fila 2, col 5 | Raised granite kerb along a sidewalk edge (the step between road and pavement). |
| `rock` | props.jpg | fila 2, col 6 |  |
| `bicycle` | props.jpg | fila 3, col 1 | Little bicycle (faces +Z, 3.4 long, 2.3 tall). |
| `crate` | props.jpg | fila 3, col 2 | Wooden crate with steel corners (1.8 cube). |
| `grassRock` | props.jpg | fila 3, col 3 | A boulder with a grass cap, a few tufts and dangling roots: a piece of the ground that left. |
| `floatingIsland` | props.jpg | fila 3, col 4 | Floating island: grassy top, layered rock underside (v1 sky world). |
| `mushroom` | props.jpg | fila 3, col 5 |  |
| `mushroomHouse` | props.jpg | fila 3, col 6 | Mushroom house (v2 village). |
| `building` | props.jpg | fila 4, col 1 |  |
| `road` | props.jpg | fila 4, col 2 |  |
| `sidewalk` | props.jpg | fila 4, col 3 |  |
| `lampPost` | props.jpg | fila 4, col 4 |  |
| `fountain` | props.jpg | fila 4, col 5 |  |
| `hydrant` | props.jpg | fila 4, col 6 |  |
| `car` | props.jpg | fila 5, col 1 |  |
| `billboard` | props.jpg | fila 5, col 2 |  |
| `desk` | props.jpg | fila 5, col 3 |  |
| `chair` | props.jpg | fila 5, col 4 |  |
| `chalkboard` | props.jpg | fila 5, col 5 |  |
| `wallClock` | props.jpg | fila 5, col 6 |  |
| `sofa` | props.jpg | fila 6, col 1 |  |
| `stripedRug` | props.jpg | fila 6, col 2 |  |
| `pictureFrame` | props.jpg | fila 6, col 3 |  |
| `table` | props.jpg | fila 6, col 4 |  |
| `lantern` | props.jpg | fila 6, col 5 |  |
| `woodPlatform` | props.jpg | fila 6, col 6 |  |
| `ropeBridge` | props.jpg | fila 7, col 1 |  |
| `soccerBall` | props.jpg | fila 7, col 2 | Classic ball: icosphere whose faces nearest the 12 icosahedron vertices are black → pentagons. radius ≈ 0.55 s |
| `soccerGoal` | props.jpg | fila 7, col 3 | Goal with posts, crossbar and a see-through net (alpha-tested grid texture). Opening faces +X; place with rota |
| `stands` | props.jpg | fila 7, col 4 | Stadium stand: stepped tiers + an instanced crowd of saturated block-people (toy palette). |
| `floodlight` | props.jpg | fila 7, col 5 |  |
| `barn` | props.jpg | fila 7, col 6 | Red barn: walls, white X-braced doors and trim, gabled roof (extruded triangle). Front faces +Z. |
| `fence` | props.jpg | fila 8, col 1 |  |
| `hayBale` | props.jpg | fila 8, col 2 |  |
| `crops` | props.jpg | fila 8, col 3 | Crop field: soil ridges with instanced plants. kind: 'corn' / 'cabbage' / 'sprout'. |
| `tractor` | props.jpg | fila 8, col 4 |  |
| `swatch` | props.jpg | fila 8, col 5 | Material sample (visual atlas / look-dev): a rounded slab + sphere carrying one surface kind. |
| `house` | props.jpg | fila 8, col 6 | House. float > 0 lifts it (bobbing) above its lot; foundation ('earth' / 'slab' / null) is what hangs under a  |
| `townsperson` | props.jpg | fila 9, col 1 | Cheap background townsperson (block R6 silhouette, ~6 studs, faces +Z): crowds in wide shots, not for acting. |
| `bunting` | props.jpg | fila 9, col 2 | String of triangular party flags between two points (v2 bunting). |
| `flowerBed` | props.jpg | fila 9, col 3 | Flower bed / planter strip. |
| `hedge` | props.jpg | fila 9, col 4 | Trimmed hedge. |
| `mailbox` | props.jpg | fila 9, col 5 | Mailbox on a post. |
| `cow` | props.jpg | fila 9, col 6 | Black-and-white blocky cow (faces +Z). |
| `dog` | props.jpg | fila 10, col 1 | Small blocky dog (faces +Z). |
| `pigeon` | props.jpg | fila 10, col 2 | Giant grey pigeon (faces +Z), wings flap; opts.saddle adds a leather seat, tiny blanket and juice box. |
| `anvil` | props.jpg | fila 10, col 3 | Cartoon anvil (dark iron). Horn points +Z. |
| `brick` | props.jpg | fila 10, col 4 | A brick used as a shoe. color 0xffffff + 'stone' = marble shoe for fancy people. |
| `leafBlower` | props.jpg | fila 10, col 5 | Backpack leaf blower: engine pack + long tube pointing -Y/back (thrust). |
| `soupBubble` | props.jpg | fila 10, col 6 | Floating ball of soup with noodles + a carrot cube inside. |
| `butterflyNet` | props.jpg | fila 11, col 1 | Butterfly net: pole along +Y, hoop + translucent net at the top. |
| `fireflyJar` | props.jpg | fila 11, col 2 | Glass jar full of fireflies (emissive, they swirl) – the town's light bulbs. |
| `lightBulb` | props.jpg | fila 11, col 3 | Floating light bulb (escaped from its socket). |
| `bed` | props.jpg | fila 11, col 4 | Bed with pillow, blanket and a seatbelt strap across the mattress (faces +Z: foot of the bed). |
| `stairs` | props.jpg | fila 11, col 5 | Simple staircase (rises towards -Z). |
| `pedestal` | props.jpg | fila 11, col 6 | Display pedestal that slowly turns (showroom), with a glossy top. |
| `cerealBowl` | props.jpg | fila 12, col 1 | Bowl with cereal rings escaping upwards. |
| `hammer` | props.jpg | fila 12, col 2 | Hammer (handle along +Y, head on top). |
| `giantShadow` | props.jpg | fila 12, col 3 | Something gigantic hidden above the clouds: a dark, slowly moving mass whose shadow covers the town. Never ful |
| `scissors` | props.jpg | fila 12, col 4 | Big cartoon scissors (blades along +Y, open). |
| `flag` | props.jpg | fila 12, col 5 | Flag on a pole; the cloth ripples (tick). `size` = cloth width. |
| `banner` | props.jpg | fila 12, col 6 | Wide banner with a country name over its flag colours (replaces the old text-on-pink billboard for names). |
| `scoreboard` | props.jpg | fila 13, col 1 | LED scoreboard on two legs: `home 1 - 0 away`. |
| `trophy` | props.jpg | fila 13, col 2 | Golden trophy (cup) on a base; spins slowly. |
| `goldenBall` | props.jpg | fila 13, col 3 | Golden match ball with an emissive glint. |
| `palm` | props.jpg | fila 13, col 4 |  |
| `drum` | props.jpg | fila 13, col 5 |  |
| `hammock` | props.jpg | fila 13, col 6 |  |
| `sakura` | props.jpg | fila 14, col 1 |  |
| `torii` | props.jpg | fila 14, col 2 |  |
| `paperLantern` | props.jpg | fila 14, col 3 |  |
| `robotBall` | props.jpg | fila 14, col 4 | The robot ball: round body, glowing eyes, little propellers; apologises (tick spins the propellers). |
| `colosseum` | props.jpg | fila 14, col 5 | Colosseum-style stands: two rings of arches, a curved wall that wraps a quarter circle behind the pitch. |
| `pasta` | props.jpg | fila 14, col 6 |  |
| `umbrella` | props.jpg | fila 15, col 1 |  |
| `rainCloud` | props.jpg | fila 15, col 2 | Private rain cloud: dark cumulus + animated rain streaks falling `fall` studs. Follows its owner (the scene mo |
| `teaSet` | props.jpg | fila 15, col 3 |  |
| `parrilla` | props.jpg | fila 15, col 4 | Parrilla (asado grill): brick base, grate with sausages and steaks, glowing coals and rising smoke. |
| `windmill` | props.jpg | fila 15, col 5 | Dutch windmill: tapered brick tower, cap, four sails that turn (`spin` rad/s). |
| `tulips` | props.jpg | fila 15, col 6 |  |
| `pyramid` | props.jpg | fila 16, col 1 | Stepped-smooth pyramid with sandstone texture and a darker entrance; `count` makes a family. |
| `skySlab` | props.jpg | fila 16, col 2 | The rock slab a pitch floats on: grass-edged top plate + a rocky inverted cone with hanging stalactites, vines |

### environments

| id | hoja | posición | nota |
|---|---|---|---|
| `studio` | environments.jpg | fila 1 |  |
| `meadow` | environments.jpg | fila 2 |  |
| `skyIslands` | environments.jpg | fila 3 |  |
| `city` | environments.jpg | fila 4 |  |
| `classroom` | environments.jpg | fila 5 |  |
| `livingRoom` | environments.jpg | fila 6 |  |
| `treeVillage` | environments.jpg | fila 7 |  |
| `soccerField` | environments.jpg | fila 8 |  |
| `farm` | environments.jpg | fila 9 |  |
| `floatTown` | environments.jpg | fila 10 |  |
| `skyLeague` | environments.jpg | fila 11 |  |
| `skyBrazil` | environments.jpg | fila 12 |  |
| `skyJapan` | environments.jpg | fila 13 |  |
| `skyItaly` | environments.jpg | fila 14 |  |
| `skyEngland` | environments.jpg | fila 15 |  |
| `skyArgentina` | environments.jpg | fila 16 |  |
| `skyNetherlands` | environments.jpg | fila 17 |  |
| `skyEgypt` | environments.jpg | fila 18 |  |
| `skyFinal` | environments.jpg | fila 19 |  |
