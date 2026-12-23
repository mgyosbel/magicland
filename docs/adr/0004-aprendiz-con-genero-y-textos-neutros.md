# El Aprendiz puede ser chica o chico: término neutro y textos con marcador de género

El personaje del Perfil se elige chica o chico al crearlo. El término del dominio pasa de "Aprendiza" a **Aprendiz** (forma común en español) en el glosario y el código; la pantalla usa "Aprendiza" o "Aprendiz" según el Género. Los textos (Grimorios, Cuervo Guía, Prólogo, resúmenes) se escriben neutros siempre que se pueda ("¡Te damos la bienvenida!"); cuando no, llevan un marcador corto `{femenino|masculino}` que el juego resuelve con el Género del Perfil. Solo las Locuciones con marcador se graban dos veces, una por forma.

## Considered Options

- **Mantener "Aprendiza" como término y cambiar solo la palabra en pantalla**: barato, pero el código y el glosario dirían algo distinto de lo que ve un jugador chico.
- **Dos versiones completas de cada texto**: duplica el contenido de cada Grimorio y obliga a mantenerlas sincronizadas.

## Consequences

- Los Grimorios importados pueden usar el marcador; un texto sin marcador se muestra tal cual.
- Renombrar `Aprendiza` → `Aprendiz` en el código y migrar el Perfil guardado: la Apariencia sustituye a `colorSombrero`/`colorCapa`.
- La migración v2→v3 (#56) descarta `colorSombrero` y `colorCapa` en lugar de convertirlos en Accesorios. No se pierde progreso: esos colores nunca fueron elegibles, así que no eran algo ganado ni elegido por el Aprendiz.
