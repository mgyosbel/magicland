# MagicLand: El Club de la Varita — Documento de Requerimientos

Este documento define los requerimientos funcionales, pedagógicos, de diseño RPG y de arquitectura modular para desarrollar **MagicLand: El Club de la Varita**, un juego educativo con estética de archipiélago mágico al estilo *MathLand* adaptado al nivel académico (7 años) y al estilo de aprendizaje de Ainoa.

## 1. Visión del Producto y Principios Pedagógicos

El objetivo del juego es consolidar los conocimientos trabajados durante el trimestre en Matemáticas, Lengua, Ciencias e Inglés dentro de una experiencia lúdica de rol (RPG), evitando la sensación de tarea repetitiva. Las notas de seguimiento del trimestre muestran que Ainoa responde con entusiasmo cuando existe una estructura clara pero flexible, disfruta del cálculo oral y pierde motivación si las sesiones se alargan o si los ejercicios repetitivos aparecen al inicio.

Para responder a esa realidad, todo el diseño funcional debe regirse por cinco principios pedagógicos no negociables.

| Principio | Traducción funcional en el juego | Propósito educativo |
| :--- | :--- | :--- |
| **Sesiones cortas sin fatiga** | Cada misión consta de 3 a 5 retos breves y se guarda automáticamente al terminar. | Mantener la atención alta y permitir jugar varios días seguidos sin cansancio. |
| **Estructura con libertad** | El mapa muestra rutas claras y las Islas nunca se bloquean; la jugadora elige qué Isla o Habilidad entrenar cada día. Solo las Misiones cuyas Habilidades tienen Prerrequisitos sin Dominar aparecen selladas (ver ADR 0001). | Dar orden visual sin imponer rigidez ni aburrirla, respetando la progresión académica real. |
| **Confianza protegida** | No existe pérdida de XP, Estrellas, vidas, Grado ni Habilidades Dominadas ante un error; el Cuervo Guía ofrece pistas. | Evitar el bloqueo emocional y fomentar el intento autónomo. |
| **Repeticiones al final** | Los bloques de repaso o práctica repetitiva se ubican como desafío opcional al cierre de cada isla. | Impedir que la monotonía inicial frene su confianza al comenzar. |
| **Soporte de Mates Orales** | Modos de audio y dictado rápido que pueden resolverse sin lápiz ni papel. | Aprovechar su fluidez natural en cálculo oral y dictado numérico. |

## 2. Mecánicas RPG, Progresión y Recompensas

El progreso académico se representa directamente como evolución de personaje. Al iniciar su partida, la jugadora elige el Género y la Apariencia de su **Aprendiz del Club de la Varita** (chica o chico) (acompañada de un cuervo guía y una bicicleta voladora) y accede a una ficha de personaje persistente. Después escucha el **Prólogo**, una historia ilustrada y narrada del Reino antes de su primer viaje.

El sistema RPG se articula en cuatro componentes interconectados (los términos siguen `GLOSSARY.md`):

1. **Experiencia (XP) y Nivel de Aprendiz:** Toda Misión completada otorga XP general que sube el Nivel de Aprendiz, independientemente de la materia. El Nivel es solo motivacional y **nunca bloquea contenido**.
2. **Cuatro monedas de estrellas:** Las Misiones de Matemáticas otorgan **Estrellas Azules**, las de Lengua **Estrellas Rojas**, las de Ciencias **Estrellas Verdes** y las de Inglés **Estrellas Doradas**, replicando el sistema de recompensas de sus cuadernos. Las Estrellas solo se gastan en la Tienda del Club.
3. **Árbol de Habilidades:** Cada Habilidad es una competencia académica real. Forman un grafo global de **Prerrequisitos** que puede cruzar materias y Grimorios (ver ADR 0001).
4. **Tienda del Club y Baúl del Aprendiz:** La Tienda del Club es una parada del Archipiélago (no es una Isla) donde las Estrellas se canjean por Accesorios cosméticos (varita, sombrero, capa y Bicicleta Voladora). Cada Grimorio puede añadir Accesorios; los del Juego Base cuestan entre 10 y 40 Estrellas Azules (una Misión da de 1 a 5). El **Jefe** de cada Isla otorga uno único no comprable.
   * La Tienda **solo vende**: lo comprado queda en el **Baúl del Aprendiz** y se Equipa al comprarlo. Ganar el Accesorio de un Jefe no lo Equipa: se Equipa desde el Baúl.
   * El **Baúl del Aprendiz**, siempre a mano fuera de una Misión, muestra lo que tiene el Aprendiz y permite **Equipar** o quitar Accesorios (como mucho uno por ranura). Los Accesorios Equipados se ven en el Aprendiz y en la Bicicleta en todo el juego.
   * Lo comprado o ganado **nunca afecta a la evaluación** de los Retos. No hay vidas, rachas ni ofertas que caduquen; si no hay Estrellas suficientes, la Tienda muestra cuántas faltan, sin mensajes negativos.
   * Próximas épicas de motivación: **Criaturas** (Huevos que se compran en la Tienda y se convierten en Criaturas al completar Misiones), **Rincones Secretos** (se abren con una Llave Mágica; práctica extra de Habilidades ya Dominadas) y **Capítulos** (historias narradas que se desbloquean al vencer a un Jefe).

### Ciclo de vida de una Habilidad

| Estado | Condición | Efecto |
| :--- | :--- | :--- |
| **Sellada** | Algún Prerrequisito no está Dominado. | Sus Misiones aparecen selladas en la Isla. |
| **En Aprendizaje** | Todos sus Prerrequisitos están Dominados. | El Aprendiz la practica en Misiones. |
| **Dominada** | Se alcanzó su Grado máximo (o el Modo Familia la marcó). | Entra en el **Libro de Hechizos** y desbloquea las Habilidades que dependen de ella. Es irreversible. |

### Grados y Misiones adaptativas

* Cada Habilidad define **Grados** de dificultad (por ejemplo, en sumas de 3 cifras: G1 sin llevadas, G2 una llevada, G3 dos llevadas, G4 llevadas con ceros intermedios).
* Una **Misión** entrena una Habilidad principal con 3 a 5 Retos: uno de calentamiento por debajo del Grado actual, varios del Grado actual y un **Reto Sonda** del Grado superior. Puede incluir algún Reto de repaso de Habilidades ya Dominadas.
* El Aprendiz sube de Grado al acertar de forma consistente en su Grado actual (por ejemplo, 4 de los últimos 5 Retos de ese Grado en al menos 2 Misiones). Los umbrales son configurables por Grimorio.
* **Nunca se retrocede de Grado.** Si la Aprendiza tiene dificultades, la Misión añade más Retos de calentamiento.
* Las Habilidades Dominadas reaparecen como repaso ligero dentro de otras Misiones y en el **Desafío de Repaso** opcional al cierre de cada Isla.
* Cada Isla cierra con un **Jefe** combinado: el Grimorio declara qué Habilidades entran y cuántos Retos aporta cada una, siempre en su Grado máximo. Se abre cuando todas están Dominadas (si no, el Cuervo Guía dice cuáles faltan). Los Retos alternan Habilidades sin repetir la misma dos veces seguidas. En la Isla de los Dinosaurios son 7 (1 Suma, 2 Resta, 2 Tablas y 2 Multiplicación, empezando por Tablas y terminando por Multiplicación) y se vence resolviendo 5 a la primera, con la misma ayuda que en una Misión. Un Jefe vencido sigue vencido.

#### Valores por defecto confirmados con la familia

* **Retos por Misión:** 4. En Grado 1 no hay calentamiento (no existe Grado inferior) y se usa un Reto más del Grado actual. Un Reto de repaso sustituye a uno del Grado actual si quedan al menos 2 de ese Grado; si no (Grados intermedios), se añade como quinto Reto. Con refuerzo no hay repaso.
* **Ayuda:** tras 3 intentos fallidos en un Reto se muestra la solución (con la explicación del Cuervo Guía).
* **Reto Sonda:** es informativo; acertarlo no acelera la progresión (solo cuentan los Retos del Grado actual).
* **Subir de Grado:** 4 aciertos en los últimos 5 Retos del Grado actual, repartidos en al menos 2 Misiones. Superar así el Grado máximo hace la Habilidad Dominada.
* **Más calentamiento (Tema a Reforzar):** si en los últimos 6 Retos del Grado actual, de al menos 2 Misiones, se acierta menos de la mitad, la Misión lleva 2 calentamientos y no lleva Reto Sonda. El Grado nunca baja.
* **Escudo de Suma y Rayo de Resta** se entrenan en paralelo: ninguna es Prerrequisito de la otra.

La siguiente tabla detalla las Habilidades iniciales del Juego Base y su correspondencia con los poderes dentro del juego.

| Rama | Habilidad | Poder en el juego | Mecánica asociada |
| :--- | :--- | :--- | :--- |
| **Mates** | *Escudo de Suma* | Bloquea hechizos traviesos. | Sumas de 3 cifras con y sin llevadas. |
| **Mates** | *Rayo de Resta* | Despeja obstáculos del camino. | Restas de 3 cifras con y sin llevadas. |
| **Mates** | *Tablas Mágicas* | Carga la varita de energía. | Tablas del ×2 al ×12. |
| **Mates** | *Multiplicación Mágica* | Multiplica el poder de la varita. | Algoritmo vertical de 2 cifras por 1 cifra. Prerrequisito: *Tablas Mágicas*. |
| **Mates** | *Oído de Mago* (Pasiva) | Abre cofres rúnicos sin lápiz al escuchar el *Eco del Mago*. | Dictado oral de números de 1 a 4 cifras. |
| **Lengua** | *Pluma Precisa* | Corrige carteles encantados. | Sustantivos comunes en minúscula y ortografía. |
| **Lengua** | *Onda Silábica* | Activa puentes de energía. | Conteo de sílabas y clasificación aguda, grave, esdrújula. |
| **Lengua** | *Poción de Vocales* | Prepara elixires en calderos. | Diptongos e hiatos (vocales abiertas y cerradas). |
| **Lengua** | *Hechizo del Reloj* | Ordena engranajes temporales. | Identificación de sujeto y verbo en Antes, Ahora o Después. |
| **Ciencias** | *Toque de Hielo y Calor* | Transforma elementos del entorno. | Cambios de estado de la materia. |
| **Ciencias** | *Brújula Estelar* | Orienta rutas nocturnas. | Tierra y Sol (365 días), solsticio, hibernación. |
| **Ciencias** | *Farol de Luciérnaga* | Ilumina cuevas oscuras. | Reconocimiento de insectos y su entorno. |
| **Inglés** | *Greetings* (Saludos) | Abre la campana de bienvenida del Portal. | Saludar, despedirse y las palabras amables. |
| **Inglés** | *Everyday things* (Cosas de cada día) | Ayuda a los visitantes a nombrar sus cosas. | Objetos de casa y del cole. |
| **Inglés** | *Winter words* (Palabras de invierno) | Abriga a los viajeros. | Ropa y cosas del invierno. |
| **Inglés** | *Friends & feelings* (Amigos y sentimientos) | Enciende los farolillos con palabras amables. | Emociones, amigos y conversar. |

El *Amuleto Traductor* no es una Habilidad ni un Accesorio: es un objeto de la historia que Miss Bell entrega en la primera Parada de la Torre del Portal Inglés para escuchar las palabras en inglés. No tiene lógica de juego. Propuesta completa en `docs/propuestas/torre-portal-ingles.html`.

## 3. Requerimientos Curriculares por Materia (Juego Base)

El Juego Base cubre los contenidos del trimestre de invierno. Cada materia debe implementar mecánicas interactivas específicas y fieles al procedimiento escolar trabajado.

### Matemáticas (La Isla de los Dinosaurios Numéricos)

* **Sumas de tres cifras:** Interfaz vertical con casillas alineadas para unidades, decenas y centenas, incluyendo soporte visual opcional para anotar las llevadas.
* **Restas de tres cifras:** Interfaz vertical con llevadas, permitiendo marcar la transformación en la columna siguiente cuando el minuendo es menor que el sustraendo. Se usa el **método del tachado**: la cifra que presta se tacha y se anota con uno menos; un 0 que presta pasa a 9.
* **Tablas del ×2 al ×12:** Práctica breve de los productos (el otro factor, del 1 al 10) como Prerrequisito de la multiplicación. Grados: G1 del ×2 al ×5, G2 del ×6 al ×12, G3 todas mezcladas y G4 con el factor desconocido (`3 × ? = 21`). Sin temporizador.
* **Algoritmo de multiplicación (2 cifras × 1 cifra):** La operación debe presentarse en formato vertical paso a paso, exigiendo resolver primero las unidades, registrar la llevada si corresponde y calcular después las decenas. El multiplicador va del ×2 al ×9. Grados: G1 sin llevada, G2 con llevada y resultado de 2 cifras, G3 con llevada y resultado de 3 cifras (×2 a ×5) y G4 igual con ×6 a ×9. La casilla de la llevada es un apoyo visual que no se evalúa; solo cuenta el resultado.
* **Dictado numérico (Mates Orales):** El *Eco del Mago* dicta números de 1 a 4 cifras (por ejemplo, 7, 18, 235, 492 o 1987) para que la jugadora los introduzca en un teclado numérico mágico. La respuesta es siempre por teclado (sin reconocimiento de voz).

### Lengua / Español (El Bosque de las Luciérnagas)

* **Sustantivos comunes y ortografía:** Retos de corrección de mayúsculas iniciales indebidas en sustantivos comunes (por ejemplo, *zapato, tejado, magia, cuervo, varita*) y dictados breves con vocabulario del club (*pertenecer, llena, irrompibles*).
* **Sílabas y acentuación:** Clasificación de palabras de 2, 3 y 4 sílabas (como *ratón, árbol, edificio, rápido, dinosaurio*) según el número de sílabas y su categoría en **agudas, graves o esdrújulas**.
* **Diptongos e hiatos:** Mecánica de clasificación de vocales **abiertas (A, E, O)** y **cerradas (U, I)** para distinguir **diptongos** (*huevo, después, edificio, dinosaurio, estudio*) de **hiatos** (*oído, río, leer, koala*).
* **Sujeto y tiempos verbales:** Análisis guiado de oraciones para señalar el sujeto y clasificar la forma verbal en tres columnas temporales: **Antes** (pasado), **Ahora** (presente) y **Después** (futuro).

### Ciencias (El Observatorio del Sol y el Hielo)

Cuatro Habilidades **independientes** (sin Prerrequisitos), con 3 Grados cada una. Usan las Mecánicas **Clasificar**, **Frío o calor** y **Elegir** (modo única, «Elige una», o múltiple, «Elige varias»). Enunciados y opciones con botón de leer y Locución pregrabada; opciones con texto + emoji.

| Habilidad | G1 | G2 | G3 |
|---|---|---|---|
| **Estados de la materia** | Clasificar (sólido/líquido/gas) | Frío o calor (agua→hielo, nieve→agua, agua→vapor) | Elegir |
| **El universo** (galaxias, estrellas, Sistema Solar) | Elegir una | Clasificar (estrella/planeta/satélite…) | Elegir varias |
| **La Tierra y el Sol** (rotación y traslación; día/noche, **365 días**, estaciones, **solsticio de invierno**, **noches largas y días cortos**) | Elegir una | Clasificar (¿de la rotación o de la traslación?) | Elegir varias |
| **Tipos de animales** (vertebrados/invertebrados; mamíferos, aves, peces, reptiles, anfibios; insectos, arácnidos, moluscos, gusanos; **hibernación**) | Clasificar (vertebrado/invertebrado) | Clasificar (grupos) | Elegir varias |

La Isla tiene **7 Paradas** (1 de Estados de la materia y 2 de cada una de las otras Habilidades) y un Jefe que combina las cuatro Habilidades en su Grado máximo. Las Misiones de Ciencias otorgan Estrellas Verdes.

### Inglés (La Torre del Portal Inglés)

* **Minijuego exploratorio opcional:** Diálogos cortos con audio y apoyo visual sobre saludos, objetos cotidianos y vocabulario de invierno, diseñados para despertar curiosidad e interés por el idioma sin penalizaciones.
* **Retos:** las opciones son solo texto, sin emojis, y todo lo que está en inglés lleva su Locución. Cada texto de `elegir` (enunciado y opciones) y de `clasificar` declara su `idioma` (`es` por defecto); un enunciado puede ser una secuencia de Trozos, cada uno con su idioma («¿Qué significa» `es` + «Hello?» `en`), que se muestra en una sola línea y se lee trozo a trozo, cada uno con su voz. Las frases de Estampas y Capítulos también pueden ir por Trozos.
* Las Misiones de Inglés otorgan Estrellas Doradas.

## 4. Arquitectura Modular y Sistema de Grimorios

Para que el juego pueda crecer durante todo el curso a medida que Ainoa avance, el sistema separa estrictamente el **motor de juego** (reglas RPG, Mecánicas, interfaz, guardado y renderizado de Islas) de los **Grimorios** (paquetes de contenido). El Juego Base es el **Grimorio 0**. Plataforma: PWA con Phaser 3 + TypeScript (ver ADR 0002).

Cada Grimorio es un módulo independiente cargado dinámicamente, que mantiene intacto el progreso del Perfil (Nivel, XP, Estrellas, Accesorios y estado de las Habilidades). El contenido se organiza **por Habilidad, no por materia**:

| Campo del Grimorio | Tipo de dato | Función en el motor | Ejemplo de contenido |
| :--- | :--- | :--- | :--- |
| **id_grimorio** | Texto único | Identifica el Grimorio y evita duplicados. | `grim-01-tablas` |
| **islas** | Lista | Islas que aporta: nombre, tema visual, Misiones, Desafío de Repaso, Jefe y su Accesorio único. Referencian Habilidades por `id`. | *El Archipiélago de las Tablas* |
| **habilidades** | Lista | Cada Habilidad declara `id` global, materia, `prerrequisitos` (ids, incluso de otros Grimorios), tipo de Estrella, efecto narrativo y sus **Grados**. | `mates.multiplicacion-2x1` |
| **grados** (por Habilidad) | Lista | Cada Grado configura una **Mecánica** del motor: parámetros de generador (Mates) o lista etiquetada de Retos (Lengua, Ciencias, Inglés). | G3: 2 cifras × 1 cifra, multiplicadores 4–9, con llevadas |
| **umbrales** | Objeto opcional | Ajusta los criterios de subida de Grado. | 4 de 5 en 2 Misiones |
| **accesorios** | Lista | Accesorios que se añaden a la Tienda del Club, con su precio en Estrellas. | Capa estelar azul |
| **audio** | Lista opcional | Locuciones (`texto` + `idioma`: `es` o `en`) que se pregraban al construir el juego; sin clip se usa la voz del navegador (ver ADR 0003). | `{ "texto": "Hello, how are you?", "idioma": "en" }` |

Reglas del sistema:

* **Mecánicas cerradas:** un Grimorio solo configura Mecánicas que ya existen en el motor. Una Mecánica nueva requiere una nueva versión del juego.
* **Progreso por identificador:** el progreso pertenece al `id` de la Habilidad, no al Grimorio. Al reimportar un Grimorio actualizado se conserva el progreso; si un `id` desaparece, su progreso se conserva oculto.
* **Prerrequisitos ausentes:** si una Habilidad depende de otra cuyo Grimorio no está cargado, permanece Sellada y el Modo Familia lo explica.

El uso de **generadores paramétricos para Matemáticas** es un requerimiento clave: en lugar de almacenar listas fijas de operaciones, cada Grado declara el tipo de operación, el número de cifras, si admite llevadas y el rango de multiplicadores, permitiendo generar Retos infinitos.

## 5. Requerimientos de Interfaz, Audio y Modo Familia

La estética se inspira en *MathLand*: escenas 2D ilustradas en cartoon de trazo grueso y colores saturados, pero con una **paleta nocturna azul-violeta iluminada por luces cálidas** (luciérnagas, faroles, estrellas). Personajes animados (inicialmente con animaciones procedurales sobre ilustraciones estáticas), partículas y Retos integrados en la escena. Tipografía legible, botones grandes para pantalla táctil o ratón y retroalimentación sonora positiva al ganar Estrellas.

* **Mapa:** el Aprendiz vuela en su Bicicleta Voladora hacia la Isla que toca (ruta animada, sin control libre). Dentro de cada Isla, un camino de Misiones con paradas (puertas, cofres, dinosaurios).
* **Tienda y Baúl:** la Tienda del Club es una parada más del Archipiélago (la Bicicleta vuela hasta ella como a una Isla). El botón del Baúl del Aprendiz está en el Archipiélago, en cada Isla y en el Libro de Hechizos, nunca durante una Misión ni en el Prólogo, y vuelve a la escena de la que se vino.
* **Audio:** el *Eco del Mago* ensambla fragmentos de número pregrabados (consistentes y offline), con síntesis de voz del navegador como respaldo. Los diálogos de Inglés y la narración son Locuciones pregrabadas por Grimorio (ver ADR 0003).
* **Perfiles:** varios Perfiles locales en el mismo dispositivo.
* **Persistencia local:** el estado del Perfil (Habilidades y Grados, Estrellas, Accesorios, Grimorios activos) se guarda automáticamente tras cada Reto. Nada se pierde nunca; las Estrellas solo bajan al gastarlas en la Tienda.
* **Modo Familia (Panel de Control Adulto):** Acceso discreto protegido mediante una operación matemática o pulsación prolongada, desde el cual los adultos pueden:
  1. **Activar o desactivar Grimorios** según lo que Ainoa esté viendo en el colegio, manteniendo ocultas las Islas futuras para no abrumarla.
  2. **Importar o pegar nuevos Grimorios** en formato estructurado sin modificar el código ni reiniciar la partida.
  3. **Consultar el progreso** por Habilidad: estado, Grado actual y **Temas a Reforzar** (Habilidades En Aprendizaje con baja precisión sostenida), presentados como sugerencia.
  4. **Marcar Habilidades como Dominadas** (y con ellas sus Prerrequisitos) cuando ya se dominan en el colegio. Nunca se puede bajar un Grado.
  5. **Exportar e importar el Perfil** como copia de seguridad.

## 6. Primer Entregable: Rebanada Vertical

Una sola Isla (*La Isla de los Dinosaurios Numéricos*) con 2–3 Habilidades (*Escudo de Suma*, *Rayo de Resta*, *Oído de Mago*) con sus Grados, Misiones adaptativas, Jefe, Libro de Hechizos, guardado local y un Modo Familia básico. Su objetivo es validar el motor completo (Grimorio, Mecánicas, Grados, Prerrequisitos) con poco contenido y que Ainoa pueda probarlo pronto.
