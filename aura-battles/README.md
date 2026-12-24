# AURA BATTLES
Vídeo vertical de 63 s (1080×1920, 30 fps) hecho con Remotion + React Three Fiber. Personajes, pueblo, coreografías, música y efectos son originales; del vídeo de referencia solo se tomó la técnica (esqueleto de bloques rígidos, poses clavadas en cada golpe, rebote de rodillas, encuadre).

```
npm i
npm run audio                  # genera public/audio/*.wav y src/audio/cues.json
npm test                       # pies, manos y saltos de los bailes
npm run still -- 60,360,720    # PNG en out/stills
npm run render                 # out/aura-battles.mp4 (masterizado a -14 LUFS)
python3 scripts/check.py out/aura-battles.mp4   # busca fotogramas corruptos
```
- `src/timeline.json`: todos los cortes y golpes de ritmo. Lo leen la imagen y el audio.
- `src/characters`: esqueleto `BlockCharacter`, caras en canvas, reparto.
- `src/choreography`: motor de poses (`engine.ts`) y bailes (`dances.ts`).
- `src/scenes`: pueblo, público, plataforma, ruleta, efectos, director (planos en `CAMS`).
- `src/ui`: marcadores de Aura y carteles. `src/audio`: pistas colocadas en Remotion.
- `scripts/render.mjs --dpr .3 --scale .3 --muted`: vista previa rápida.
