# PWA con Phaser 3 + TypeScript

El juego se construye como PWA instalable y offline con Phaser 3, TypeScript y Vite. Buscamos una estética al estilo *MathLand* (escenas 2D ilustradas, personajes animados, partículas, Retos integrados en la escena), lo que exige un motor 2D y no un framework de interfaz; a la vez, la web facilita importar Grimorios pegando JSON, funcionar en tablet y PC sin tiendas, y que el código sea mantenible íntegramente desde texto. Solo el Modo Familia se implementa en HTML convencional.

## Considered Options

- **React o Svelte (DOM)**: descartados porque no alcanzan la estética animada de *MathLand* sin reconstruir un motor a mano.
- **Godot 4**: editor visual potente y exportación nativa, pero la exportación web es pesada para tablets, la importación de JSON es menos natural y las escenas se editan fuera del código.

## Consequences

- Safari puede borrar datos de PWAs no instaladas: se pide almacenamiento persistente, se recomienda instalar en pantalla de inicio y el Modo Familia permite exportar/importar el Perfil.
- El dictado numérico usa fragmentos de audio pregrabados ensamblados (consistentes y offline), con síntesis de voz del navegador como respaldo.
- Si se necesitan apps nativas, se empaqueta con Capacitor sin reescribir.
