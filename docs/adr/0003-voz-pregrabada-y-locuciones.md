# Voz pregrabada: números enteros de 0 a 99 y Locuciones por Grimorio

El Eco del Mago habla con audio pregrabado con edge-tts al construir el juego, no en vivo. Los números de 0 a 9999 se dicen encadenando clips: cada número de 0 a 99 es un único clip (entonación natural y final), y las centenas y los millares son piezas grabadas con dos entonaciones, final (`n-300`, "trescientos") y de continuación (`n-300-sigue`, "trescientos…" cuando algo viene detrás), más los multiplicadores 2–9 delante de "mil" (128 clips, ~0,6 MB). La entonación de continuación se obtiene sintetizando una frase portadora ("trescientos cuarenta", "dos mil") y cortando la primera palabra en el límite de palabra que da edge-tts, ajustado al valle de energía de la consonante siguiente: medido con ffmpeg, el tono del último tercio de las centenas de continuación sube a 165–200 Hz y el de los multiplicadores de "mil" se mantiene en 125–185 Hz, mientras las centenas finales caen a 82–97 Hz (los monosílabos "cien" y "mil" finales apenas caen). Al reproducir, los clips se programan en el reloj de Web Audio solapándose 15 ms, sin huecos.

Las palabras y frases (en español o inglés) son **Locuciones** que cada Grimorio declara en su lista opcional `audio`. Un script lee todos los Grimorios, calcula para cada Locución un id estable (idioma + texto normalizado + hash FNV-1a, idéntico en TypeScript y Python) y genera `public/audio/locuciones/<id>.mp3` con `es-ES-AlvaroNeural` o `en-US-GuyNeural`, más un `manifest.json`. El juego carga bajo demanda solo los clips de la escena que los necesita; si una Locución no tiene clip (p. ej. un Grimorio importado después de construir el juego) usa la voz del navegador del idioma correcto, y si no hay ninguna lo indica para que se muestre el texto.

## Considered Options

- **Solo suavizar con fundidos los 49 fragmentos anteriores**: el corte entre "noventa", "y" y "nueve" seguía sonando a piezas sueltas, con la entonación de final en cada una.
- **Un clip por cada número de 0 a 9999**: sonido perfecto, pero 25–80 MB que la PWA tendría que precachear.
- **Audio embebido en el Grimorio (base64)**: los Grimorios dejarían de ser JSON legible y pegable desde el Modo Familia.
- **Síntesis en vivo con un servicio en la nube**: necesita internet, rompe el juego offline y envía datos fuera del dispositivo.

## Consequences

- Añadir una Locución a un Grimorio del juego exige volver a ejecutar `scripts/audio/generar_locuciones.py` antes de construir; los tests comprueban que el manifiesto coincide con los Grimorios.
- Desde el ADR 0005 cada texto de un Reto declara su idioma y puede ir por Trozos.
- Si una Mecánica futura obtiene Locuciones de otra parte del Grimorio, debe añadirse tanto en `locucionesDe` (TypeScript) como en `locuciones_de` (Python).
- `en-US-GuyNeural` es una voz adulta, cálida y muy clara: hace de "el mismo mago hablando inglés" y modela la pronunciación mejor que una voz infantil.
