# Videos IA 3D: biblioteca de animación 3D y cerebro de estilo

Personajes 3D reales: rig R6 con codos y rodillas, rotación en 3 ejes, caras animables y sombras, dentro de sets 3D. El movimiento es fluido y medible (C1, inercialización, easing por acción) y la cámara sigue la gramática medida en las referencias. Además incluye un **cerebro local** que convierte **cualquier idea** (fútbol, agricultura, lo que sea) en una escena con el mismo estilo.

```bash
npm install
```

```bash
npm run build
```

Abre `dist/index.html`: la demo tiene el panel 🧠, escenas de prueba, la casilla LEGACY y el inspector de curvas.

```bash
npm test
```

## El cerebro
```bash
node tools/idea.mjs "Hoy jugamos la final. Leo corrió hacia la portería y chutó el balón. ¡GOL!" --sheet
```

```bash
node tools/idea.mjs ideas/<slug>.beats.json --render
```

La guía completa está en `brain/README.md`; las reglas, en `brain/STYLE.md`.

## Documentación
- `docs/ANALYSIS.md`: análisis fotograma a fotograma de las referencias, incluido lo que **no** se pudo analizar.
- `docs/MOTION.md`: diagnóstico matemático de la falta de fluidez, las soluciones y las métricas PRO frente a LEGACY.
- `docs/LIBRARY.md`: catálogo completo (personajes, expresiones, movimientos, escenarios, props, texturas, luz, cámara y presets), generado desde el código.
- `CLAUDE.md`: el flujo de trabajo para convertir ideas en vídeos.

## Render
```bash
node tools/render.mjs meadowAlarm
```

```bash
node tools/render.mjs ideas/<slug>.scene.json
```

```bash
node tools/contact-sheet.mjs <escena>
```

`render.mjs` genera el MP4 de forma determinista a 30 fps y 1080×1920 (dibujado al doble; `--draft` hace una prueba rápida) (con `--legacy` usa el modelo antiguo). `contact-sheet.mjs` crea una hoja de contactos con un fotograma por plano, para la revisión visual.

## Añadir recursos
- **Personaje**: `variant('noah', { colors: {...}, hair, accessories })` en `src/library/characters.js` o como rol en `src/brain/themes.js`.
- **Movimiento**: `posed(name, { duration, keys: [{ t, pose, i, e, hold }] })` en `src/library/motions.js`, con un easing por segmento, `hold` en los extremos y `overlap` por grupo.
- **Expresión**: parámetros de `FACE_PARAMS` más un acento corporal, en `src/library/expressions.js`.
- **Set o prop**: en `src/scene/environments.js` y `props.js`, con `toonMat(color, rough, { surface })`.
- Después ejecuta `node tools/library-doc.mjs` para regenerar el catálogo.
