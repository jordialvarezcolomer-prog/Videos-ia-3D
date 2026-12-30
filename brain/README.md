# 🧠 El cerebro del proyecto

Un cerebro **local**, sin servicios externos, que convierte **cualquier idea**, sea cual sea su tema, en una escena 3D animada con el estilo exacto de las referencias.

```
idea (texto libre, es/en/ca)
   │  parseIdea()   lexicon.js + themes.js
   ▼
guion de beats (JSON editable)       ← también puedes escribirlo a mano
   │  compile()     style.js (reglas medidas) + biblioteca
   ▼
escena (formato Director)  ──validate()──▶ solo assets de la biblioteca + estilo
   │  tools/render.mjs · tools/contact-sheet.mjs · demo
   ▼
MP4 9:16 / hoja de contactos para revisar fotograma a fotograma
```

## Uso

En la demo (`npm run build`, luego abre `dist/index.html`), escribe la idea en el panel **🧠 Cerebro** y pulsa **Generar escena**. Se reproduce al momento; el guion de beats aparece debajo, puedes editarlo y recompilarlo.

Desde la terminal:

```bash
node tools/idea.mjs "Hoy jugamos la final. Leo corrió hacia la portería y chutó el balón. ¡GOL!" --sheet
```

```bash
node tools/idea.mjs ideas/<slug>.beats.json --render
```

```bash
node tools/idea.mjs "My grandpa's farm has a huge tractor" --theme farm
```

Cada ejecución escribe `ideas/<slug>.beats.json` (para editar), `ideas/<slug>.scene.json` y, con las opciones, `renders/…_sheet.jpg` y `renders/…mp4`.

## Archivos
| Archivo | Qué sabe |
|---|---|
| `STYLE.md`, `src/brain/style.js` | Las reglas medidas del estilo: ritmo, cámara, color, texturas, captions |
| `src/brain/lexicon.js` | Palabras en ES/EN/CA → emociones, acciones y reacciones de la biblioteca |
| `src/brain/themes.js` | Temas → escenario, iluminación, roles (vestuario), props y lugares |
| `src/brain/compiler.js` | parse → compile → validate: la gramática de interpretación y de cámara |
| `MEMORY.md` | Preferencias y decisiones del usuario, que se respetan siempre |
| `examples/*.beats.json` | Guiones de ejemplo: fútbol y granja |

## Formato del guion de beats
```json
{
  "title": "La final",
  "theme": "football",
  "cast": { "a": { "role": "striker", "name": "Leo" }, "b": { "role": "keeper" } },
  "beats": [
    { "who": "a", "say": "Hoy jugamos la final del mundial.", "emotion": "determined", "actions": [] },
    { "who": "b", "say": "El portero estaba muy nervioso.", "emotion": "fear", "actions": [], "talk": false },
    { "who": "a", "say": "Leo corrió y chutó el balón.", "emotion": "neutral", "actions": ["run", "kick"] },
    { "who": "a", "say": "¡GOL! ¡Ganamos!", "emotion": "joy", "actions": ["cheer"], "everyone": true }
  ]
}
```

Los valores válidos de cada campo son estos:

- **`emotion`**: neutral, happy, joy, sad, surprise, shock, angry, fear, confused, disgust, smug, determined, sleepy, love.
- **`actions`**: kick, plant, dig, run, walk, jump, fall, sit, laugh, scream, cry, turn, search, wave, pointUp, point, cheer, clap, shrug, think, facepalm, cross, nod, shake, panic, explain.
- **`theme`**: football, farm, city, school, home, fantasy, sky, meadow.
- **Otros campos**:
  - `place`: lugar del tema (portería, granero, huerto…);
  - `to`: a quién habla (`"camera"` o una clave del reparto);
  - `talk: false`: el narrador describe al personaje y este no mueve la boca;
  - `everyone`: todos hacen la acción.

## Episodios largos con la voz del usuario
Cuando la historia pasa por varios sets, no se compila con el parser: se escribe a mano en `episodes/<nombre>/episode.mjs` (ver `episodes/in-this-town/`) y se renderiza con `tools/episode.mjs`. Cada segmento es una escena normal de la biblioteca, así que `validate()` revisa todos los ids. Verbos y opciones que añadió este episodio:

- **Reparto**: `float(h, halflife)`, `land()`, `lie(on, instant)`, `hold(prop, slot, off, rot)` (slots `handR`, `handL`, `footR`, `footL`, `head`, `back`), `drop(prop)`, `ride(prop, off)`, `unride(h?)`, `show`/`hide`. Opciones: `lift`, `float`, `hidden`.
- **Escena**: `propShow(prop, visible?)`, `lighting(nombre)` (incluye `storm`).
- **Props**: `rx`/`ry`/`rz`, `scale`, `hidden`, `spin`, `bob: [amplitud, Hz, fase]` (relativo, funciona con `propPath`) y `face: 'path'` (el prop mira hacia donde va). Las cuerdas (`ropes`) unen personajes y props.

### Escala, detalle y oclusión
- Los sets exteriores son **gigantes** (referencias): casas de 11–16 de alto, una calle de 14, edificios y skyline detrás. Un personaje mide ~5.
- Todo `tree` y `lampPost` lleva `userData.occluder`. El Director llama a `stage.clearLineOfSight(aim)` en cada fotograma y oculta los que tapan al sujeto o llenan el objetivo. Si un prop nuevo es atrezo delgado de primer plano, márcalo igual.
- Música: `MUSIC = { duration, sections: [{ t, mood }] }` en el episodio. `tools/episode.mjs --render` genera `music.wav` con `tools/audio/score.py` y la mezcla a −18 dB respecto a la voz, sin ducking (`--music-db`, `--duck`). Si el episodio exporta `MUSIC_FILE` (la canción fija del usuario), se usa esa pista en bucle y con corte seco en lugar de sintetizar. `--mix-only` rehace solo el audio.

- Lente: `lens: 'epic'` en exteriores (68° fijo, cámara 1,25× más lejos). `cameraBounds` impide que la cámara entre en las casas. La cámara se mueve en 1 plano de cada 3 (`direct()` del episodio). Suelo variable: `heightAt(x,z)` en el entorno (aceras a 0,4).
- Antes de renderizar, `npm run audit`: 0 solapes, 0 cuerdas que atraviesan, 0 muebles flotando y 0 z-fighting. Para colocar props nuevos en floatTown, usa `reserve`/`free`/`stake`. Excepciones explícitas: `userData.groundCover`, `shell`, `hollow`, `terrain`, `attachedTo`.

## Biblioteca visual (atlas) y recetas

- `node tools/atlas.mjs --only recipes` (después de `npm run build`) rehace solo esa hoja y actualiza el catálogo: unos minutos en vez de rehacerlo entero.
- `npm run atlas` genera `atlas/*.jpg` con fotogramas etiquetados de cada clip, expresión, personaje, prop, set (con su mapa de spots), plano de cámara, textura, la paleta y las recetas. También genera `atlas/catalog.json` (id → hoja, fila, verbo y duración) y `atlas/README.md`.
- `src/library/recipes.js` contiene combinaciones ya verificadas (acciones con tiempos relativos y planos). Úsalas como punto de partida de cada beat.
- `tests/atlas.test.js` falla si el atlas o una receta se quedan desfasados respecto a la biblioteca.

## Enseñar al cerebro un tema nuevo
1. Si hace falta, añade el **escenario** en `src/scene/environments.js` y los **props** en `src/scene/props.js`, con los materiales de la biblioteca (`toonMat(..., { surface })`).
2. Añade la entrada en `THEMES` (`src/brain/themes.js`):
   - `keywords`;
   - `environment`;
   - `stage`, en una zona despejada;
   - `establishAz`, con el elemento característico al fondo;
   - `roles`, creados con `variant()` y la paleta;
   - `props`;
   - `places`.
3. Copia las coordenadas de los `spots` en `ENV_SPOTS` (`compiler.js`).
4. Si el tema tiene acciones propias, añade el clip en `motions.js` (pose a pose, con easing por acción) y las palabras en `lexicon.js`.
5. Ejecuta `npm run atlas` y revisa la hoja nueva del atlas. Ejecuta `npm test` y `node tools/idea.mjs "<idea>" --sheet`, y revisa la hoja de contactos.

## Equipaciones y equipos (`src/library/kits.js`)
Para cualquier deporte por países/equipos: `TEAMS[id]` guarda colores reales (camiseta, short, medias, ribete, dorsal) y `playerSpec(team, n)` / `keeperSpec(team)` devuelven un personaje con **dorsal** (`spec.kit = { stripes, trim, number, chest, numColor }`, dibujado por `Character._buildKit`). Un tema `sky<País>` (en `themes.js`) los usa como roles `striker`, `teammate`, `keeper`, `coach`, `referee`, `fan`. Para un equipo nuevo: añade la entrada a `TEAMS` (colores reales, sin jugadores reales), un entorno (`SKY_ENVIRONMENTS`) y un tema, y ejecuta `npm run atlas`.

## Límites honestos
- El análisis de texto es heurístico (palabras clave). Para ideas con matices, la vía buena es el **guion de beats**: escríbelo o corrígelo y recompila.
- Lo que la biblioteca no tiene no aparece: si la idea dice "gallinas" o "astronauta", el narrador lo cuenta en las captions, pero no hay modelo. En ese caso hay que añadir el prop o el rol siguiendo el paso anterior.

## Sky League v5 (isla flotante)
- Entorno `skyIsland` (`skyleague.js`): `islandRock`/`cumulus` (`skyrock.js`), `stadium` (`skystadium.js`), `town` (`skytown.js`), layout en `skyleague_layout.js` (`ISLAND`, `STADIUM`, `islandLayout`, `racetrack`, `inStadium`). 32 banderas en `props_league.js` (`flagTexture`, con caché). Preset de luz `celestial` (Stage.js). El entorno puede pedir `far` (Director amplía la cámara).
- Captions `pop1`: `Captions.setStyle('pop1')` vía `captionStyle` de la escena; fuente en `src/fx/captionFont.js`.
- Episodio de ejemplo: `episodes/sky-hook/episode.mjs` (un plano por frase; el árbitro en la plaza z≈238).
