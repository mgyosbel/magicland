# AGENTS.md — MagicLand: El Club de la Varita

Juego educativo RPG para una niña de 7 años. Lee esto antes de trabajar en cualquier historia.

## Fuentes de verdad

- `GLOSSARY.md`: vocabulario del dominio. Usa exactamente esos términos en código, commits e issues (respeta los _Avoid_).
- `docs/adr/`: decisiones de arquitectura. No las contradigas sin proponer un ADR nuevo.
- `magicland-requerimientos.md`: requerimientos funcionales y pedagógicos.
- `magicland-lore.md`: narrativa, personajes y tono.

Si una historia choca con estos documentos, detente y pregunta.

## Stack

PWA con Phaser 3 + TypeScript + Vite; tests con Vitest (ver ADR 0002).

## Estructura

```
src/
  domain/        reglas puras: habilidades, grados, misiones, recompensas, perfil
  contenido/     esquema y validación de Grimorios; grimorios/*.json
  mecanicas/     una carpeta por Mecánica: generador.ts (puro) + escena.ts (Phaser)
  escenas/       escenas Phaser (Archipiélago, Isla, Misión, Libro de Hechizos, Tienda)
  partida/       la Partida en curso (Perfil activo + Grimorios); recibe sus almacenes, sin Phaser
  persistencia/  guardado local del Perfil, exportar/importar
  familia/       Modo Familia (HTML, sin Phaser)
  audio/         Eco del Mago y audio pregrabado
```

## Reglas

- `domain/`, `contenido/`, `partida/` y los `generador.ts` **no importan Phaser** ni APIs del navegador. Son deterministas (reciben una semilla o un RNG) y tienen tests unitarios.
- Toda Mecánica implementa el mismo contrato: generar un Reto para un Grado, presentarlo y evaluar la respuesta.
- El motor nunca contiene contenido curricular: todo sale de un Grimorio.
- Principios no negociables: no se pierde nunca XP, Estrellas, Grado ni Habilidades Dominadas; los errores solo generan pistas del Cuervo Guía.
- Identificadores de código en español cuando son términos del dominio (`Habilidad`, `Grado`, `Mision`), sin tildes.

## Flujo de trabajo

- El trabajo se organiza en issues de GitHub (`mgyosbel/magicland`): épicas (label `epica`) e historias (label `historia`).
- Una historia = una rama `historia/<numero>-<slug>` = un PR que cierra el issue (`Closes #N`).
- Antes de abrir el PR: `npm run typecheck`, `npm test` y `npm run build` en verde.
- El arte es lo más lento (cuota de generación limitada): ninguna historia espera por un issue de `arte`. Usa imágenes provisionales (placeholders) con el nombre y tamaño finales, de modo que el arte definitivo solo reemplace el archivo.
- Respeta el "Fuera de alcance" de cada historia; si descubres trabajo nuevo, propón un issue en lugar de ampliarla.
