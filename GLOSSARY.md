# MagicLand: El Club de la Varita

Juego educativo de rol en un archipiélago mágico donde una aprendiza consolida contenidos escolares (Matemáticas, Lengua, Ciencias e Inglés) dominando hechizos que representan competencias académicas reales.

## Jugadora y personaje

**Perfil**:
Una jugadora concreta con su propia partida guardada en el dispositivo; puede haber hasta cuatro. Se reconoce por el retrato de su Aprendiz y, si un adulto se lo puso, por su nombre.
_Avoid_: Usuario, cuenta

**Perfil activo**:
El Perfil con el que se está jugando ahora; todo lo que se gana o se gasta es suyo.
_Avoid_: Perfil actual, usuario conectado

**Selector de Perfiles**:
Pantalla donde se elige con qué Perfil jugar o se crea uno nuevo; solo aparece cuando hay más de un Perfil.
_Avoid_: Login, pantalla de usuarios, Puerta del Club

**Partida**:
El juego en curso en el dispositivo: el Perfil activo con sus Grimorios cargados; cada cambio se guarda sin perder nunca progreso.
_Avoid_: Sesión (es otra cosa: ver Misión), estado global

**Aprendiz**:
El personaje personalizable de un Perfil, chica o chico, miembro del Club de la Varita. En pantalla se nombra según su Género ("Aprendiza" o "Aprendiz").
_Avoid_: Avatar, héroe, jugador, Aprendiza (como término general)

**Género**:
Si el Aprendiz es chica o chico; decide su cuerpo base y la forma gramatical de los textos, nunca el juego ni las recompensas.
_Avoid_: Sexo

**Apariencia**:
Rasgos del Aprendiz elegidos gratis al crearlo (Género, tono de piel, peinado, color de pelo y de ojos); no incluye Accesorios.
_Avoid_: Skin, aspecto

**Prólogo**:
Historia ilustrada y narrada del Reino que el Aprendiz escucha antes de su primer viaje.
_Avoid_: Intro, tutorial, cinemática

**Cuervo Guía**:
Compañero del Aprendiz que ofrece pistas amables y nunca reprende un error.
_Avoid_: Tutor, ayudante

**Bicicleta Voladora**:
Medio de transporte del Aprendiz entre Islas y objeto personalizable con Accesorios.

**Nivel de Aprendiz**:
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
Estado de una Habilidad desbloqueada que el Aprendiz está practicando.
_Avoid_: Desbloqueada, activa

**Dominada**:
Estado de una Habilidad cuyo Grado máximo ha sido alcanzado; es irreversible.
_Avoid_: Completada, aprendida

**Grado**:
Escalón de dificultad dentro de una Habilidad; el Aprendiz nunca retrocede de Grado.
_Avoid_: Nivel, dificultad

**Libro de Hechizos**:
El conjunto de Habilidades Dominadas del Aprendiz.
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

**Parada**:
Lugar del camino de una Isla donde se coloca una Misión (un cofre, un puente, un triceratops…). Cada Isla declara sus Paradas en el Grimorio, con su arte.

**Reto**:
Un ejercicio individual dentro de una Misión, resuelto mediante una Mecánica.
_Avoid_: Pregunta, ejercicio, problema

**Reto Sonda**:
Reto de un Grado superior al actual incluido en una Misión para medir si el Aprendiz está listo para subir.

**Desafío de Repaso**:
Bloque opcional de práctica repetitiva al cierre de una Isla.
_Avoid_: Examen, test

**Jefe**:
Desafío final de una Isla: una serie de Retos que combina varias Habilidades de la Isla en su Grado máximo. Se abre cuando todas esas Habilidades están Dominadas y, al vencerlo, otorga un Accesorio único.
_Avoid_: Boss, enemigo

**Mecánica**:
Tipo de interacción con la que se resuelve un Reto (suma vertical, dictado, clasificación de sílabas…).
_Avoid_: Minijuego, tipo de ejercicio

**Elegir**:
Mecánica de trivia: un enunciado y varias opciones (texto + emoji). En modo **única** («Elige una») hay una sola correcta; en modo **múltiple** («Elige varias», sin decir cuántas) el Reto es correcto solo si se marcan exactamente las correctas. Al fallar, el Cuervo Guía solo da ánimo genérico, sin pista específica.
_Avoid_: Test, quiz, opción múltiple

**Frío o calor**:
Mecánica de Ciencias en la que se aplica ❄️ o 🔥 a un elemento y se ve su cambio de estado (agua→hielo, nieve→agua, agua→vapor).

**Oído de Mago**:
Habilidad pasiva de comprender números dictados sin lápiz.

**Eco del Mago**:
La voz del mundo que dicta números y dice Locuciones al Aprendiz.

**Locución**:
Texto que el juego dice en voz alta en un idioma (español o inglés); un Grimorio las declara para que se pregraben al construir el juego. Cada texto que se lee de un Reto (`clasificar`, `corregir`, `elegir`, `frio-calor`) es también una Locución, en el idioma que declara (`es` por defecto), que el Eco del Mago lee con el botón 🔊.

_Avoid_: Audio, clip, frase, diálogo (como término técnico)

**Trozo**:
Cada Locución, con su propio idioma, de un texto que mezcla idiomas: el enunciado de `elegir` «¿Qué significa» (es) + «Hello?» (en), o la frase de una Estampa o página de Capítulo. Se muestran juntos en una sola línea y el Eco del Mago los dice seguidos, cada uno con su voz.
_Avoid_: Fragmento (los fragmentos son los clips de un número), Locución mixta

## Recompensas

**Estrella Azul**:
Moneda obtenida en Misiones de Matemáticas.

**Estrella Roja**:
Moneda obtenida en Misiones de Lengua.

**Estrella Verde**:
Moneda obtenida en Misiones de Ciencias.

**Estrella Dorada**:
Moneda obtenida en Misiones de Inglés; se muestra en color oro.

**Accesorio**:
Mejora cosmética para la varita, el sombrero, la capa o la Bicicleta Voladora.
_Avoid_: Ítem, objeto, equipo

**Tienda del Club**:
Parada del Archipiélago (no es una Isla) donde se canjean Estrellas; es la única forma de gastar Estrellas. Cada precio va en una sola moneda (Estrellas Azules, Rojas, Verdes o Doradas). Solo vende: lo comprado se lleva al Baúl del Aprendiz.
_Avoid_: Tienda, mercado

**Baúl del Aprendiz**:
Lugar, siempre a mano fuera de una Misión, donde el Aprendiz guarda lo que ha comprado o ganado y elige qué Accesorios lleva equipados.
_Avoid_: Inventario, mochila, bolsa

**Equipar**:
Ponerse o quitarse un Accesorio del Baúl del Aprendiz; como mucho uno por ranura.

**Criatura**:
Compañero coleccionable propio de cada Isla que sale de un Huevo. El Aprendiz elige en el Baúl una (o ninguna) como **acompañante**, que le sigue por el Archipiélago y la Isla. Nunca se va ni se pone triste.
_Avoid_: Mascota, pet

**Huevo**:
Uno por Isla. Se compra en la Tienda del Club (se puede volver a comprar hasta completar la colección) y eclosiona al completar 3 Misiones cualesquiera, dando una Criatura de esa Isla que aún no tiene. Solo se incuba un Huevo a la vez.

**Rincón Secreto**:
Lugar oculto en el mapa de una Isla (uno por Isla), abierto con una Llave Mágica, donde la práctica extra de las Habilidades Dominadas de esa Isla se recompensa con Estampas; nunca enseña Habilidades nuevas. Una vez abierto, queda abierto para siempre.
_Avoid_: Isla secreta, nivel secreto

**Exploración**:
Sesión de 3 a 5 Retos dentro de un Rincón Secreto que mezcla las Habilidades Dominadas de su Isla en su Grado máximo. Da Estrellas como una Misión y una Estampa nueva mientras queden; no cambia ningún Grado.
_Avoid_: Misión secreta, visita

**Llave Mágica**:
Abre el Rincón Secreto de una Isla concreta. La Tienda del Club solo la vende tras vencer al Jefe de esa Isla. Tras usarla se queda en el Baúl como recuerdo.

**Estampa**:
Coleccionable de un Rincón Secreto: una ilustración de la Isla con una frase narrada. Se gana una, sin repetir, por cada Exploración completada en el Rincón. Completar las Estampas de un Rincón cuenta su pequeña historia.
_Avoid_: Cromo, pegatina, sticker

**Álbum**:
Sección del Baúl del Aprendiz donde se ven las Estampas de todos los Rincones Secretos y se vuelve a escuchar la historia de cada Rincón completo.

**Capítulo**:
Historia narrada de una Isla, al estilo del Prólogo, que continúa la historia del Reino: al vencer a su Jefe, la Isla devuelve su energía al Gran Reloj del Sol. Se escucha justo después de vencer al Jefe y se puede volver a escuchar en el Libro de Hechizos.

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

- Un **Perfil** tiene exactamente un **Aprendiz**, con una **Apariencia** y Accesorios equipados.
- Cualquiera puede crear un **Perfil** desde el **Selector de Perfiles**; solo el **Modo Familia** puede borrarlo o ponerle nombre.
- Importar una copia de seguridad añade un **Perfil**; nunca sustituye a otro sin preguntar.
- Los **Grimorios** activos son de cada **Perfil**.
- Al crear un **Perfil** se elige la **Apariencia** y después se escucha el **Prólogo**.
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
- "Aprendiza" era el término del personaje cuando solo podía ser chica: el término canónico es **Aprendiz**; "Aprendiza" es solo la forma en pantalla cuando su Género es chica.
- "Desbloquear" una Habilidad significa pasar a **En Aprendizaje**, no a **Dominada**.
