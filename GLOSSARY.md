# MagicLand: El Club de la Varita

Juego educativo de rol en un archipiélago mágico donde una aprendiza consolida contenidos escolares (Matemáticas, Lengua, Ciencias e Inglés) dominando hechizos que representan competencias académicas reales.

## Jugadora y personaje

**Perfil**:
Una jugadora concreta con su propia partida guardada en el dispositivo; puede haber varios.
_Avoid_: Usuario, cuenta

**Aprendiza**:
El personaje personalizable de un Perfil, miembro del Club de la Varita.
_Avoid_: Avatar, héroe, jugador

**Cuervo Guía**:
Compañero de la Aprendiza que ofrece pistas amables y nunca reprende un error.
_Avoid_: Tutor, ayudante

**Bicicleta Voladora**:
Medio de transporte de la Aprendiza entre Islas y objeto personalizable con Accesorios.

**Nivel de Aprendiza**:
Medida motivacional del progreso general obtenida con XP; nunca bloquea contenido.
_Avoid_: Rango

**XP**:
Experiencia general que otorga toda Misión completada, sin importar la materia.

## Habilidades y progreso

**Habilidad**:
Una competencia académica real representada como hechizo de la varita.
_Avoid_: Poder, skill, hechizo (como término técnico)

**Prerrequisito**:
Habilidad que debe estar Dominada para que otra deje de estar Sellada.
_Avoid_: Requisito, dependencia

**Árbol de Habilidades**:
El grafo global de Habilidades y sus Prerrequisitos, que puede cruzar materias y Grimorios.
_Avoid_: Árbol de talentos

**Sellada**:
Estado de una Habilidad cuyos Prerrequisitos aún no están todos Dominados.
_Avoid_: Bloqueada

**En Aprendizaje**:
Estado de una Habilidad desbloqueada que la Aprendiza está practicando.
_Avoid_: Desbloqueada, activa

**Dominada**:
Estado de una Habilidad cuyo Grado máximo ha sido alcanzado; es irreversible.
_Avoid_: Completada, aprendida

**Grado**:
Escalón de dificultad dentro de una Habilidad; la Aprendiza nunca retrocede de Grado.
_Avoid_: Nivel, dificultad

**Libro de Hechizos**:
El conjunto de Habilidades Dominadas de la Aprendiza.
_Avoid_: Grimorio personal, inventario de habilidades

**Tema a Reforzar**:
Habilidad En Aprendizaje con baja precisión sostenida en su Grado actual, sugerida (nunca impuesta) en el Modo Familia.
_Avoid_: Punto débil, fallo

## Mundo y actividades

**Archipiélago**:
El mapa de Islas del Reino de los Saberes Mágicos.
_Avoid_: Mundo, mapa (como término de dominio)

**Isla**:
Zona del Archipiélago aportada por un Grimorio; siempre accesible cuando su Grimorio está activo.
_Avoid_: Nivel, mundo

**Misión**:
Sesión breve de 3 a 5 Retos centrada en una Habilidad principal, con repaso opcional de Habilidades Dominadas.
_Avoid_: Nivel, lección, encuentro

**Reto**:
Un ejercicio individual dentro de una Misión, resuelto mediante una Mecánica.
_Avoid_: Pregunta, ejercicio, problema

**Reto Sonda**:
Reto de un Grado superior al actual incluido en una Misión para medir si la Aprendiza está lista para subir.

**Desafío de Repaso**:
Bloque opcional de práctica repetitiva al cierre de una Isla.
_Avoid_: Examen, test

**Jefe**:
Reto final de una Isla en Grado alto, que otorga un Accesorio único.
_Avoid_: Boss, enemigo

**Mecánica**:
Tipo de interacción con la que se resuelve un Reto (suma vertical, dictado, clasificación de sílabas…).
_Avoid_: Minijuego, tipo de ejercicio

**Oído de Mago**:
Habilidad pasiva de comprender números dictados sin lápiz.

**Eco del Mago**:
La voz del mundo que dicta números y dice Locuciones a la Aprendiza.

**Locución**:
Texto que el juego dice en voz alta en un idioma (español o inglés); un Grimorio las declara para que se pregraben al construir el juego.
_Avoid_: Audio, clip, frase, diálogo (como término técnico)

## Recompensas

**Estrella Azul**:
Moneda obtenida en Misiones de Matemáticas.

**Estrella Roja**:
Moneda obtenida en Misiones de Lengua y Ciencias.

**Accesorio**:
Mejora cosmética para la varita, el sombrero, la capa o la Bicicleta Voladora.
_Avoid_: Ítem, objeto, equipo

**Tienda del Club**:
Lugar donde se canjean Estrellas por Accesorios; es la única forma de gastar Estrellas.
_Avoid_: Tienda, mercado

## Contenido

**Grimorio**:
Paquete de contenido que añade Islas, Habilidades y Accesorios al juego; el Juego Base es el Grimorio 0.
_Avoid_: Expansión, paquete, DLC, módulo

**Juego Base**:
El Grimorio 0, con las cuatro Islas del trimestre de invierno.

**Modo Familia**:
Panel protegido para adultos donde se activan Grimorios, se consulta el progreso y se marcan Habilidades como Dominadas.
_Avoid_: Panel de padres, modo adulto, admin

## Relaciones

- Un **Perfil** tiene exactamente una **Aprendiza**.
- Un **Grimorio** aporta una o más **Islas** y **Habilidades**; las Habilidades pueden tener **Prerrequisitos** de otros Grimorios.
- Una **Isla** contiene **Misiones**, un **Desafío de Repaso** opcional y un **Jefe**.
- Una **Misión** entrena una **Habilidad** principal en **Retos** de distintos **Grados**.
- Una **Habilidad** pasa de **Sellada** → **En Aprendizaje** → **Dominada**; al Dominarse entra en el **Libro de Hechizos**.
- Un **Grimorio** declara las **Locuciones** que el **Eco del Mago** dice con audio pregrabado; las que no lo tienen se dicen con la voz del navegador.
- Marcar una Habilidad como **Dominada** en el **Modo Familia** marca también sus Prerrequisitos.

## Ambigüedades resueltas

- "Expansión" y "Nuevo Grimorio" designaban lo mismo: el término canónico es **Grimorio**.
- "Oído de Mago" y "Eco del Mago" no son sinónimos: la primera es la Habilidad, el segundo la voz del mundo.
- "Encuentro del mapa" no es un concepto propio: es la representación visual de una **Misión**.
- "Desbloquear" una Habilidad significa pasar a **En Aprendizaje**, no a **Dominada**.
