# MEMES · "In this town every house is a meme" (guion para el generador de voz, 177 palabras, objetivo 80-90 s)

## Instrucciones para la IA de narración (copiar tal cual)

**Context.** You have no previous context. This is a voiceover for a short vertical animated video. The narrator is a friendly guy in his twenties, speaking in first person, like a mate showing you around his weird street.

**Task.** Read the 23 numbered lines below, in order, as separate audio takes (one file per block: 01_HOOK … 08_OUTRO). Do not read the brackets or the numbers. Brackets are directions for you.

**Voice.** Young male, relaxed British-neutral English accent, warm and a bit cheeky, close-mic studio quality. No reverb, no music, no background noise.

**Pace.** About 150 words per minute, confident but NOT rushed. Short natural breaks between sentences, no long pauses. Each line is meant to be 1.2-4 seconds. Keep the energy up from the first word: the first line must start immediately, no breath or lead-in.

**Colours of voice** (the word before the semicolon in each line): cheerful narrator, crisp announcer, deadpan, confiding, excited commentator, urgent, warm/wry. Deadpan = flat, dry, like he has seen it all. Excited commentator = football-commentator burst, but short. Urgent = quick and tense.

**Pronunciation (important):**
- **Petryk** = "PET-rick" (stress on the first syllable, the y is a short i). Always the same.
- **six seven** = say two separate numbers, "SIX… SEVEN", never "sixty-seven". The meme is shouted with a bounce: "six, SEVEN!".
- **Cole Palmer** = "Cole" like "coal", "PAH-mer" (British: "PAH-muh").
- **Cold Palmer** = "COLD PAH-mer", said with a little shiver in the voice on "cold".
- **Tung, tung, tung, tung, sahur** = "TUNG, TUNG, TUNG, TUNG, sah-HOOR". "Tung" rhymes with "lung". Each "tung" is a knock: short, dry, evenly spaced, getting a bit louder. "Sahur" is stressed on the last syllable.
- **Ohio** = "oh-HIGH-oh".
- **Skibidi dop dop dop, yes yes** = "SKIH-bih-dee dop dop dop, yes yes". It is a goofy sing-song chant, the way the meme sings it. Bouncy, comic, a little off-key on purpose.
- **bro** = "bro", casual.

**The story in 3 lines.** A guy lives on a street where every house is a different internet meme. He walks us past six of them, each weirder than the last. In the end he realises he is the only normal one.

## Líneas

(Formato: `N. [color; dirección] [duración objetivo] texto`)

### 01_HOOK
1. [cheerful narrator; fast hook, grin in the voice] [3.7 s] In this town, every house is a meme.
2. [deadpan; resigned] [5.0 s] And I'm the only guy who lives in all of them.
3. [confiding; friendly] [2.4 s] Bro, welcome to my street.

### 02_PETRYK
4. [warm/wry] [3.3 s] House one. Everyone inside is named Petryk.
5. [deadpan] [1.6 s] Everyone. Except me.

### 03_SIX_SEVEN
6. [excited commentator] [4.2 s] House two is shaped like a giant six seven.
7. [deadpan] [2.4 s] Don't ask what it means.
8. [excited commentator] [3.7 s] Kids shake their hands and scream, six, seven!
9. [deadpan] [2.9 s] Nobody knows why. I stopped asking.

### 04_COLE_PALMER
10. [crisp announcer] [2.0 s] House three. Cole Palmer.
11. [excited commentator] [3.3 s] He scores. Then he hugs himself, shivering.
12. [warm/wry] [2.4 s] Because it's cold. Cold Palmer.

### 05_TUNG_TUNG_SAHUR
13. [confiding] [4.6 s] House four has a giant wooden bat on the roof.
14. [urgent; whispered then loud] [5.9 s] Every night at three a.m., it knocks. Tung, tung, tung, tung, sahur!
15. [deadpan] [3.3 s] That's my neighbor. He wants me awake.

### 06_OHIO
16. [crisp announcer] [2.4 s] House five is in Ohio.
17. [deadpan] [4.6 s] I don't know how. The map says it's next door.
18. [warm/wry] [5.9 s] A guy walks his shark. A duck runs the bank. Only in Ohio.

### 07_SKIBIDI
19. [excited commentator] [2.4 s] House six is a toilet.
20. [urgent] [6.3 s] A head pops out and starts to sing. Skibidi dop dop dop, yes yes!
21. [deadpan; defeated] [3.7 s] That's my bathroom. I just wanted a shower.

### 08_OUTRO
22. [cheerful narrator] [4.2 s] So. Six houses, six memes, and one normal guy.
23. [warm/wry; big smile] [2.4 s] Welcome to my town, bro.

## Notas para el render (para mí, no copiar al generador)
- La línea 4 contiene "Petryk": se sustituye por el sonido meme del usuario (`episodes/petryk/petryk.wav`), como en `petryk` y `trial`. Héroe: HUS (camiseta roja); el resto, camisetas pastel con PETRYK.
- Casas (una por meme, a escala gigante, calle larga con las seis alineadas): Petryk (casa normal y vecinos con PETRYK), "67" (la casa tiene forma del número 67), Cole Palmer (casa-campo con un jugador de azul y un abrazo tiritando; hielo y vaho), Tung Tung Sahur (bate de madera gigante en el tejado, ojos y brazos, golpea la pared), Ohio (casa rara con cartel "Welcome to Ohio", tiburón con correa, pato en el banco), Skibidi (casa-váter con cabeza cantando).
- Cole Palmer: jugador de bloques con equipación azul y dorsal 20, solo texto "PALMER". **Confirmar con el usuario** antes de poner su nombre en pantalla (regla de MEMORY: nombres reales solo si los pide).
- Hay que añadir a la biblioteca antes de renderizar: set `memeTown`, props (house67, skibidiToilet, tungBat, ohioSign, sharkLeash…), roles y clips (shiver, handShake67). Ver `brain/README.md`.
