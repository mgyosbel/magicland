# Idioma por texto y Trozos: los Retos y las narraciones mezclan español e inglés

Amplía el ADR 0003, que dejaba un único idioma por Locución y marcaba en `es` todo lo que se leía de un Reto. Para la Torre del Portal Inglés (épica #250, propuesta en `docs/propuestas/torre-portal-ingles.html`) cada texto que se lee declara su idioma: el `enunciado` y cada opción de `elegir` y cada elemento de `clasificar` llevan un `idioma` opcional (`es` por defecto, así los Grimorios existentes no cambian). Cuando una misma línea mezcla idiomas («¿Qué significa» + «Hello?»), se escribe como una secuencia de **Trozos** `[{texto, idioma}, …]`: el enunciado de `elegir` y la `frase` de Estampas y páginas de Capítulo admiten una Locución o una lista de Trozos.

Cada Trozo es una Locución normal con su id (el formato del id no cambia, así que todos los clips existentes siguen valiendo). Se muestran unidos por un espacio en una sola línea, y el Eco del Mago los dice seguidos: si todos tienen clip pregrabado los encadena en el reloj de Web Audio como los números; si falta alguno, dice cada Trozo con la voz del navegador de su idioma, uno tras otro.

## Considered Options

- **Un `idioma` por Grado**: no permite enunciados mixtos ni preguntas con opciones en español y enunciado en inglés en el mismo banco.
- **Una sola Locución mixta pregrabada con una voz**: la voz española pronuncia mal el inglés, y al revés.
- **Marcado en línea (`¿Qué significa [en]Hello?[/en]`)**: más corto de escribir, pero obliga a parsear texto y es más fácil de romper al editar un Grimorio desde el Modo Familia.

## Consequences

- `locucionesDe` (TypeScript) y `locuciones_de` (Python) recogen cada Trozo y cada texto con su idioma; deben seguir siendo iguales.
