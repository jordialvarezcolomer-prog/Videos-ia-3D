# Catálogo de la biblioteca

> Generado con `node tools/library-doc.mjs` a partir del código. Cada recurso tiene nombre, categoría, explicación y notas de reutilización.

## A. Personajes (`src/library/characters.js`)

Rig R6+ (`src/rig/Character.js`): root → hips → spine (squash `sy`) → neck → head; hombro → codo; cadera → rodilla, con rotación en 3 ejes (rx/ry/rz). Pelo y accesorios con dinámica secundaria. Cara animable (`src/rig/Face.js`). **Reutilización:** `variant(base, { colors, hair, accessories })` crea un personaje nuevo sin copiar código.

| id | nombre | ref | pelo | accesorios | colores (camisa / pantalón) |
|---|---|---|---|---|---|
| noah | Noah | v1 | messy | backpack | #2d63c8 / #93582c |
| pip | Pip | v1 | spiky | goggles, sash | #e4572e / #3f7a3c |
| leo | Leo | v3 | messy | – | #283a7a / #6d9ad6 |
| milo | Milo | v3 | short | – | #7b4fd6 / #34384a |
| granny | Granny | v3 | bun | glasses | #d457b8 / #8b6bd1 |
| teacher | Mr. Reed | v3 | short | glasses | #34bfae / #d7c39a |
| elder | Elder Oak | v2 | short | scarf | #2fa05a / #2fa05a |
| buzz | Buzz | v2 | cap | – | #f3c623 / #1f1a1c |

**Roles por tema** (creados con `variant()`, en `src/brain/themes.js`):

- **football**: striker (#e94b3c), teammate (#e94b3c), keeper (#3fae5a), coach (#283a7a), referee (#1f1a1c)
- **farm**: farmer (#c8392f), farmKid (#3fae5a), grandpa (#93582c)
- **skyLeague**: striker (#ffd51a), teammate (#ffd51a), keeper (#1f9d4d), coach (#ffd51a), referee (#1f1a1c), fan (#ffd51a)
- **skyBrazil**: striker (#ffd51a), teammate (#ffd51a), keeper (#1f9d4d), coach (#ffd51a), referee (#1f1a1c), fan (#ffd51a)
- **skyJapan**: striker (#1d4fd8), teammate (#1d4fd8), keeper (#f2eee3), coach (#1d4fd8), referee (#1f1a1c), fan (#1d4fd8)
- **skyItaly**: striker (#1a6ae0), teammate (#1a6ae0), keeper (#14181f), coach (#1a6ae0), referee (#1f1a1c), fan (#1a6ae0)
- **skyEngland**: striker (#f6f6f6), teammate (#f6f6f6), keeper (#ffa31a), coach (#f6f6f6), referee (#1f1a1c), fan (#f6f6f6)
- **skyArgentina**: striker (#74c0f0), teammate (#74c0f0), keeper (#e94b9a), coach (#74c0f0), referee (#1f1a1c), fan (#74c0f0)
- **skyNetherlands**: striker (#ff7a14), teammate (#ff7a14), keeper (#14181f), coach (#ff7a14), referee (#1f1a1c), fan (#ff7a14)
- **skyEgypt**: striker (#d8202e), teammate (#d8202e), keeper (#14181f), coach (#d8202e), referee (#1f1a1c), fan (#d8202e)
- **skyFinal**: striker (#ffd51a), teammate (#ffd51a), keeper (#1f9d4d), coach (#ffd51a), referee (#1f1a1c), fan (#ffd51a), jstriker (#1d4fd8), jkeeper (#f2eee3), jteammate (#1d4fd8)

## B. Expresiones (`src/library/expressions.js`)

Cada parámetro facial se mueve con un sistema SecondOrder propio: las cejas se adelantan y la boca va 60 ms detrás. Las expresiones también llevan un acento corporal.

| id | descripción | acento corporal |
|---|---|---|
| neutral | Rest face with a faint smile (the default Roblox-style face). | – |
| happy | Warm smile, cheeks push the lower lid (Duchenne squint). | head.rz, spine.sy |
| joy | Laughing out loud – head tips back (reference: dragonfly rider "bro"). | head.rx, spine.rx, spine.sy |
| sad | Frown, worried brows, gaze and head drop, shoulders sink (reference: "except me"). | head.rx, spine.rx, shoulderL.rz, shoulderR.rz, spine.sy |
| surprise | O-mouth, brows high, eyes wide, pupils contract; body pulls back (reference: running "O" face). | head.rx, spine.rx, spine.sy |
| shock | Extreme surprise with a hint of fear. | head.rx, spine.rx, spine.sy, shoulderL.rz, shoulderR.rz |
| angry | V-brows, gritted teeth, chin down, chest forward. | head.rx, spine.rx, spine.sy |
| fear | Inner brows up, eyes wide, mouth stretched sideways, body contracts. | head.rx, spine.rx, spine.sy, shoulderL.rz, shoulderR.rz, elbowL.rx, elbowR.rx |
| confused | One brow up, lopsided mouth, head tilt, eyes glance up-side. | head.rz, head.ry |
| disgust | Nose-wrinkle squint, asymmetric mouth, head turns away. | head.rx, head.ry, spine.rx |
| smug | Half-lidded eyes, one-sided smile, chin up. | head.rx, head.rz |
| determined | Focused, slight frown of concentration, closed confident mouth. | head.rx, spine.rx |
| sleepy | Heavy lids, everything droops. | head.rx, head.rz, spine.rx |
| love | Closed happy eyes "^^", strong blush (reference: grandma with hearts). | head.rz, spine.sy |

**Micro-expresiones:** browFlash, wince, doubleTake, smirkTwitch, gulp. Los parpadeos y las sacadas son automáticos; `talk()` anima la mandíbula.

## C. Movimientos (`src/library/motions.js`)

Pose a pose con interpolación Hermite monótona C1, easing por segmento, holds en los extremos y overlap por grupo corporal.

| clip | categoría | dur (s) | loop | descripción |
|---|---|---|---|---|
| idle | idle | 4 | sí | Neutral standing loop. Breathing/sway are procedural (Animator), so this only holds a relaxed silhouette: arms slightly away from the body, soft elbows. |
| idleBouncy | idle | 0.9 | sí | Excited idle: rhythmic knee bounce, arms swing slightly. Use for happy/hyped characters. |
| idleNervous | idle | 3.2 | sí | Anxious idle: hunched, hands together, weight shifts side to side. |
| hang | idle | 1.8 | sí | Hanging from a bar (reference v1 "grabbed onto its branch"). Arms overhead, legs swing as a damped pendulum, the lower legs lag (overlap). |
| sit | idle | 4 | sí | Seated on a chair/sofa of seat height ≈ 2 studs (place root at the seat front edge). |
| jump | locomotion | 1.25 |  | Vertical jump. Anticipation crouch 0.2 s (arms swing back) → launch 0.12 s (stretch, arms swing through) → ballistic rise quadOut / fall quadIn (true parabola) → land squash (2 frames) → settle with one soft bounce. |
| jumpForward | locomotion | 1.25 |  | Jump travelling 3.5 studs forward; horizontal travel is linear only while airborne (ballistic), eased on take-off and landing. |
| kick | action | 1.05 |  | Right-foot kick (football). Wind-up 0.18 s: plant left foot, right thigh back, knee folded, torso coils (spine.ry) and opens the left arm for balance → strike in 0.12 s with limbStrike (fast-out, soft-in) → follow-through past the ball, torso uncoils, arms counter-swing → step down and settle. Ball contact at t≈0.30 s: schedule the ball 0.3 s after play(). |
| plant | action | 1.7 |  | Crouch and plant / pat the soil (agriculture). Weight goes down with a weightShift ease (heavy body), right hand reaches the ground, two pats (second one smaller: decay), then the body rises leading with the hips, head last (overlap). |
| dig | action | 1.1 | sí | Digging / hoeing loop (agriculture, construction). Both hands together on an implied handle: lift high (anticipation, slow-in) → strike down fast (limbStrike) with knees giving → pull back. Hands meet in front so a held tool prop can be added later. |
| turnAround | locomotion | 0.62 |  | 180° turn in place. Reference does this in 8 frames as a rigid whip; here: 2-frame counter-turn anticipation, head leads by 60 ms, hips follow, feet step (knee lifts), arms drag behind (overlap). |
| wave | gesture | 1.9 |  | Hello wave, right arm. Raise with overshoot (0.28 s), 3 forearm swings at ≈ 3.2 Hz with decreasing amplitude, lower with drag. |
| point | gesture | 1.6 |  | Point forward-up with the right arm. Small wind-up (arm pulls back 80 ms) → strike in 0.14 s (limbStrike) → overshoot 6° → hold with micro-drift → lower. |
| pointUp | gesture | 1.6 |  | Point at something above (giant, sky). Head tilts up first (looks), then the arm follows. |
| cheer | gesture | 1.4 |  | Both arms up in celebration: down-swing anticipation, explosive raise with overshoot, two pumps, release. |
| shrug | gesture | 1.2 |  | "I don't know": forearms out, palms up, head tilt; holds 0.4 s, releases slower than it started. |
| headScratch | gesture | 1.8 |  | Confused head scratch, right hand, 3 small scratches. |
| facepalm | gesture | 1.7 |  | Hand to face, head drops into the hand (head arrives AFTER the hand – contact), long sigh hold. |
| armsCross | gesture | 0.5 |  | Cross arms (use with hold: seconds). Annoyed / waiting. |
| talkGesture | gesture | 2.4 | sí | Conversational beat gestures: alternating open-hand beats on stressed syllables, never symmetric (avoids twinning). |
| clap | gesture | 0.42 | sí | Clapping loop ≈ 2.4 Hz. Contact (hold) frame then quick release. |
| panicArms | gesture | 0.5 | sí | Flailing arms overhead while running away (reference v1 "we warn everyone"). Asymmetric phase between arms. |
| reactShock | reaction | 1.5 |  | Startle: 1-frame pre-flinch, body jolts back and up (0.12 s), arms fly up defensively, hold rigid, then settle and stay alert. |
| reactLaugh | reaction | 2 |  | Big laugh: lean back, shoulders/torso pump on each "ha" (≈ 4.5 Hz, decaying), then wipe-down. |
| reactSad | reaction | 1.6 |  | Deflate: a short sigh-in (chest rises), then everything sinks – head, shoulders, spine. Chains into idleSad. |
| idleSad | idle | 4 | sí | Slumped idle (pairs with the sad expression). |
| lookAround | reaction | 2.6 |  | Searching: head snaps left (eyes lead via face), hold, then a slower sweep right, back to centre. Spine follows 25 % with lag. |
| nod | gesture | 0.9 |  | Yes nod: 2 dips, the second smaller (decay). |
| headShake | gesture | 1 |  | No shake: 3 swings decaying 100/70/40 %. |
| fallSit | reaction | 1.4 |  | Knocked back onto the bottom: stagger step, hips drop with gravity (quadIn), impact squash + bounce. |
| sitGround | idle | 3 | sí | Sitting on the ground after a fall. |

**Procedurales:**
- **walk**: Procedural gait (anim/Gait.js) – animator.moveTo(points, {style:"walk"}). 4.8 studs/s, cycle 0.92 s.
- **run**: Procedural gait – style "run". 14 studs/s, cycle ≈ 0.64 s (reference measured 0.68 s).
- **sneak**: Procedural gait – style "sneak". Crouched, slow, minimal arm swing.
- **stop**: Automatic: constant-deceleration arrival v=√(2ad) + inertial over-lean that settles (SecondOrder ζ=0.42).
- **turn**: Automatic: heading spring (half-life 0.09–0.13 s) + bank into the curve ∝ yaw-rate × speed; speed drops in sharp turns.
- **turnHead**: animator.lookAt(target): eyes lead instantly, head 0.14 s, spine 0.3 s (successive breaking), auto-blink on fast turns.

## D. Escenarios, props, materiales y luz

**Escenarios** (`src/scene/environments.js`) y sus spots:

- **soccerField**: center, kickoff, left, right, penaltyR, penaltyL, goalR, goalL, keeperR, keeperL, wingL, wingR, bench
- **skyBrazil**: center, kickoff, left, right, penaltyR, penaltyL, goalR, goalL, keeperR, keeperL, wingL, wingR, bench, edge, edgeR, stand
- **skyJapan**: center, kickoff, left, right, penaltyR, penaltyL, goalR, goalL, keeperR, keeperL, wingL, wingR, bench, edge, edgeR, stand
- **skyItaly**: center, kickoff, left, right, penaltyR, penaltyL, goalR, goalL, keeperR, keeperL, wingL, wingR, bench, edge, edgeR, stand
- **skyEngland**: center, kickoff, left, right, penaltyR, penaltyL, goalR, goalL, keeperR, keeperL, wingL, wingR, bench, edge, edgeR, stand
- **skyArgentina**: center, kickoff, left, right, penaltyR, penaltyL, goalR, goalL, keeperR, keeperL, wingL, wingR, bench, edge, edgeR, stand
- **skyNetherlands**: center, kickoff, left, right, penaltyR, penaltyL, goalR, goalL, keeperR, keeperL, wingL, wingR, bench, edge, edgeR, stand
- **skyEgypt**: center, kickoff, left, right, penaltyR, penaltyL, goalR, goalL, keeperR, keeperL, wingL, wingR, bench, edge, edgeR, stand
- **skyFinal**: center, kickoff, left, right, penaltyR, penaltyL, goalR, goalL, keeperR, keeperL, wingL, wingR, bench, edge, edgeR, stand
- **skyLeague**: center, tower
- **farm**: center, left, right, field, path, barnDoor, tractor, hay, fence
- **city**: walkStart, walkEnd, sidewalkR, sidewalkL, roadCenter, plaza
- **classroom**: front, board
- **livingRoom**: sofa, sofaR, rug, door
- **treeVillage**: (centro)
- **skyIslands**: (centro)
- **meadow**: center, left, right, back, treeL, farL, farR
- **studio**: center, left, right, back, front

**Props** (`src/scene/props.js`): GLASS, METAL, anvil, banner, barn, bed, bench, bicycle, billboard, birdFlock, brick, building, bunting, bush, butterflyNet, car, cerealBowl, chair, chalkboard, cloud, colosseum, cow, crate, crops, curb, desk, dog, drum, fence, fireflyJar, flag, flagTexture, floatingIsland, floodlight, flowerBed, fountain, giantShadow, goldenBall, grassField, grassRock, hammer, hammock, hayBale, hedge, hill, house, hydrant, lampPost, lantern, leafBlower, lightBulb, mailbox, mushroom, mushroomHouse, palm, paperLantern, parrilla, pasta, pedestal, pictureFrame, pigeon, pine, pollen, pyramid, rainCloud, road, robotBall, rock, ropeBridge, sakura, scissors, scoreboard, sidewalk, skySlab, skyscraper, soccerBall, soccerGoal, sofa, soupBubble, stairs, stands, stripedRug, swatch, table, teaSet, torii, townsperson, tractor, tree, trophy, tulips, umbrella, wallClock, windmill, woodPlatform.

**Superficies PBR** (`src/scene/textures.js`, `toonMat(color, rough, { surface })`): plastic, fabric, knit, wood, stone, grass, turf, soil, asphalt, bark, metal, brick, stucco, concrete, paint, foliage. Modulan la luz (normal y roughness) y nunca cambian el color.

**Iluminación** (`src/scene/Stage.js`):
- **sunny**: Outdoor midday (v1 meadow, v3 city), cinematic: warm key sun #fff5e4, sky-blue/earth bounce, rim light, sky reflections, exponential sky-blue haze.
- **brightDay**: Cinematic exterior (high-budget Blender look): warm key sun with crisp 4K shadows, blue sky/brown bounce hemisphere, sky reflections (IBL), back rim light, exponential sky-blue haze for colossal depth.
- **overcast**: Grey English afternoon (Sky League · England): soft cool key, silver sky, light haze; still readable and PBR-rich, never gloomy.
- **goldenHour**: Low warm sun, long shadows (v1 ancestors flashback).
- **warmInterior**: Inside the giant tree (v2): warm amber bounce, green canopy light from above.
- **softIndoor**: Classroom / living room (v3), cinematic: warm window key with real soft shadows, gentle sky bounce (no flat wash), back rim, soft reflections on wood and glass.
- **nightGlow**: Glowing-mushroom street (v2 night shots): dark teal ambience, emissive props carry the light.
- **storm**: Ominous night: something blocks the moon. Cold low key, deep blue-violet sky, dense fog; faces still readable through the camera fill.

## E. Recursos técnicos

**Tipos de plano** (`src/camera/CameraRig.js`):
- Movimientos del catálogo: **dollyIn**, **pullOut**, **truck**, **pedestal**, **follow** (`src/camera/moves.js`). Los siguientes son nombres antiguos que se convierten a uno de ellos.
- **push**: Slow dolly-in (dominant reference move).
- **pull**: Dolly-out revealing the set.
- **static**: Locked-off with a breath of handheld.
- **orbit**: Arc around the subject.
- **crane**: Camera rises/tilts down (reveal).
- **truck**: Lateral slide parallel to the subject.
- **crashZoom**: Accelerating zoom into a detail, ends on a cut.
- **whip**: Fast whip-pan between subjects.
- **dutchPush**: Push with a slow dutch roll (tension).
- **follow**: Tracks a moving subject with a critically damped lag.

**Encuadres:**
- **extremeClose**: cubre 1.6 studs; Eyes/face only – reaction beats.
- **close**: cubre 2.6 studs; Head and shoulders – dialogue, expressions.
- **medium**: cubre 4.2 studs; Waist up – gestures (most common in the references).
- **cowboy**: cubre 5.4 studs; Mid-thigh up.
- **full**: cubre 7.5 studs; Whole body with headroom – actions, jumps.
- **wide**: cubre 15 studs; Characters in their environment.
- **extremeWide**: cubre 40 studs; Establishing shot of the set.

**Presets de easing** (`src/core/easing.js`): camera, cameraGentle, cameraCrash, cameraWhip, weightShift, limbStrike, anticipation, overshoot, settle, popUI, gravityRise, gravityFall, hold, linear. Se elige uno por acción: limbStrike para golpes, gravityRise/gravityFall para saltos, weightShift para agacharse, settle para asentarse, popUI para captions y camera (smoothstep, medido) para la cámara.

**Interpolación** (`src/core/curves.js`): modos auto (Hermite monótona, C1, sin overshoot), smooth (Catmull-Rom), ease, linear y step. **Muelles** (`src/core/spring.js`): critically damped exacto, SecondOrder (f, ζ, r) e inercialización.

## F. Recetas y movimientos de gancho
- `hookFourViews` (`src/library/recipes.js`): los primeros 4,4 s en cuatro puntos de vista. Se cambia `threat` por lo que llega en la historia. Fotogramas en `atlas/recipes.jpg`.
- Para Blender, los mismos movimientos con medidas reales: `blender/studio/moves.py` (tabla en `docs/MOTION.md`) y sus sonidos en `blender/studio/sounds.py`.
