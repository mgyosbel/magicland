# MagicLand: El Club de la Varita — Biblia de Estética y Dirección de Arte

Este documento define la estética base del mundo (**El Reino de los Saberes Mágicos**), los personajes principales, los habitantes de las Islas y los mapas (**Archipiélago**, recorrido de **Isla** y escena de **Reto**) para **MagicLand: El Club de la Varita**.

Toda la dirección visual responde a los principios pedagógicos de [magicland-requerimientos.md](file:///home/mgyosbel/dev/games/magicland/magicland-requerimientos.md), al universo de [magicland-lore.md](file:///home/mgyosbel/dev/games/magicland/magicland-lore.md), al vocabulario canónico de [GLOSSARY.md](file:///home/mgyosbel/dev/games/magicland/GLOSSARY.md) y a la arquitectura técnica en Phaser 3 + TypeScript ([0002-pwa-con-phaser.md](file:///home/mgyosbel/dev/games/magicland/docs/adr/0002-pwa-con-phaser.md)).

---

## 1. Estética del Mundo: El Reino de los Saberes Mágicos

### 1.1 Pilares visuales

1. **Cuento ilustrado estilo *MathLand*:** Escenas 2D pintadas con personalidad de libro ilustrado infantil: formas redondeadas, proporciones simpáticas, volúmenes legibles de un vistazo y colores vivos que destacan sin ruido visual.
2. **Noche cálida de invierno:** A diferencia de mundos diurnos genéricos, el Archipiélago vive en un cielo nocturno azul-violeta sereno que hace brillar las luces cálidas (luciérnagas, faroles, engranajes dorados y Estrellas). La noche aquí nunca es oscura ni fría emocionalmente: es acogedora, mágica y festiva.
3. **Confianza protegida en cada píxel:** Ningún elemento visual transmite castigo, peligro real ni error vergonzoso. Se descartan cruces rojas agresivas, candados metálicos hostiles, monstruos amenazantes o pantallas oscurecidas por fallo. Incluso lo **Sellado** o desordenado por el Hechizo Travieso se ve juguetón, misterioso y reparable.
4. **Legibilidad táctica para 7 años:** Siluetas claras, contraste alto entre fondo y elementos interactivos, botones amplios y animaciones suaves que guían la mirada hacia la acción principal sin distraer durante un **Reto**.

### 1.2 Reglas de trazo, forma y sombreado

* **Trazo (lineart):** Trazo grueso, limpio y ligeramente redondeado en sus remates, teñido en **índigo nocturno profundo (`#1B1638`)** en lugar de negro puro. En elementos del fondo lejano (nubes, montañas distantes, corrientes estelares) el trazo se suaviza o desaparece para crear profundidad atmosférica.
* **Lenguaje de formas:** Predominio de **círculos, arcos y siluetas blandas** en personajes amigables, dinosaurios, luciérnagas y botones; **triángulos redondeados y espirales** en elementos mágicos (sombrero, tejados puntiagudos, estrellas, estelas); **cuadrados con esquinas suaves** en puentes rúnicos y paneles de **Mecánica**.
* **Sombreado:** *Cel-shading* suave de 2 a 3 valores por superficie (color base saturado + sombra teñida hacia violeta/azul + luz de borde cálida en dorado o turquesa según la fuente de luz cercana).
* **Texturas:** Sutiles y pictóricas (vetas suaves en piedra o madera, puntos de brillo en vegetación), siempre subordinadas a la silueta para que no compitan con números ni letras.

### 1.3 Paleta maestra del mundo

| Rol visual | Color principal | Hex | Uso en el juego |
| :--- | :--- | :--- | :--- |
| **Trazo base** | Índigo tinta | `#1B1638` | Contornos de personajes, props interactivos y nodos. |
| **Cielo profundo** | Azul medianoche | `#161942` | Fondo del Archipiélago y cielo superior nocturno. |
| **Cielo horizonte** | Violeta crepuscular | `#342B6E` | Degradado atmosférico y profundidad de Islas. |
| **Corrientes estelares** | Lavanda luminoso | `#7C6AE6` | Ríos de luz que sostienen las Islas flotantes. |
| **Luz cálida / Luciérnagas** | Ámbar luciérnaga | `#FFD65A` | Faroles, luciérnagas, Gran Reloj del Sol, nodo activo. |
| **Brillo cálido suave** | Crema estelar | `#FFF4CC` | Núcleos de brillo, texto claro, páginas del Libro de Hechizos. |
| **Magia numérica** | Celeste rúnico (**Estrella Azul**) | `#3BC9FF` | Recompensas de Matemáticas, runas de puentes, Eco del Mago. |
| **Magia de palabras y naturaleza** | Coral rubí (**Estrella Roja**) | `#FF5A79` | Recompensas de Lengua y Ciencias, sellos festivos y acentos cálidos. |
| **Portal y naturaleza viva** | Turquesa mágico | `#2ED3B7` | Vegetación bioluminiscente, *Amuleto Traductor*, reflejos del Cuervo. |
| **Estado Sellada** | Lila escarcha | `#9D93C8` | Sello mágico suave sobre Misiones con Prerrequisitos pendientes. |
| **Estado Dominada** | Oro solsticio | `#F6B73C` | Halo de dominio, marcos del Libro de Hechizos y celebraciones. |
| **Panel UI nocturno** | Pizarra índigo | `#222554` | Contenedores de Reto y Tienda del Club (alta legibilidad). |

### 1.4 Iluminación, atmósfera y el Gran Reloj del Sol

* **Contraste cálido sobre fondo frío:** El mundo usa una regla de iluminación constante: los entornos nocturnos son azul-violeta desaturado en el fondo, mientras que los puntos de interés (la **Aprendiza**, el **Cuervo Guía**, las paradas de **Misión**, los cofres y los personajes de la Isla) reciben luz cálida dorada o luz mágica celeste/coral.
* **Partículas ambientales suaves:** Luciérnagas de deriva lenta, motas de polvo estelar ascendente y destellos al lanzar un hechizo. Nunca flashes estroboscópicos ni sacudidas bruscas de cámara.
* **El Gran Reloj del Sol como barómetro visual del Reino:** Ubicado en el corazón del **Archipiélago**, es una estructura circular de latón dorado, cristal estelar y anillos orbitales que simbolizan los **365 días** del año.
  * Al inicio de la aventura (bajo el Hechizo Travieso), sus engranajes giran despacio y algunas secciones de su anillo permanecen tenues.
  * Con cada **Habilidad Dominada** y cada **Jefe** superado, se encienden arcos de luz y corrientes hacia las Islas hasta iluminar el cielo de la **Fiesta del Solsticio**.

### 1.5 Lenguaje visual de "Confianza protegida"

| Situación | Qué se muestra | Qué se evita |
| :--- | :--- | :--- |
| **Acierto en un Reto** | Destello de la varita, rastro de chispas hacia el elemento de la escena (puente, farol, engranaje) y sonrisa luminosa de la Aprendiza. | Explosiones estridentes o contadores de combo estresantes. |
| **Respuesta incorrecta** | El hechizo hace un "puf" cómico de burbujas lilas; el **Cuervo Guía** aletea suave y ofrece una pista cálida. | Cruces rojas, sonidos graves de alarma, bajar barras o expresiones de tristeza. |
| **Habilidad Sellada** | Medallón con sello de cera lila y bruma suave de estrellas; al tocarlo, una línea punteada muestra qué Habilidad Prerrequisito la abre. | Candados oxidados, cadenas o texto "BLOQUEADO". |
| **Subida de Grado / Dominada** | Nuevo brillo inscrito en el **Libro de Hechizos** con fanfarria suave y partículas doradas. | Rankings competitivos o temporizadores. |

---

## 2. Estética de los Personajes Básicos

Concepto visual de referencia: [characters-concept.jpg](file:///home/mgyosbel/dev/games/magicland/docs/concepts/characters-concept.jpg)

### 2.1 La Aprendiza

Es el corazón emocional del juego: cercana, curiosa, serena y capaz.

* **Proporciones y silueta:** ~3,5 cabezas de altura para resultar entrañable y súper legible incluso en tamaño pequeño sobre el recorrido de una Isla. Silueta triangular-suave reconocible al instante gracias a tres hitos: **sombrero puntiagudo ligeramente sobredimensionado**, **capa acampanada** y **varita luminosa**.
* **Vestuario base (sin Accesorios de tienda):**
  * Sombrero puntiagudo de fieltro azul-violeta con cinta dorada y hebilla de estrella pequeña.
  * Capa corta azul petróleo/índigo con ribete dorado suave y broche redondo del Club de la Varita.
  * Túnica cómoda de exploradora con bolsillo lateral (donde asoma un mini cuaderno) y botas suaves de viaje.
  * Varita de madera cálida ligeramente curva con una pequeña gema estelar en la punta que cambia sutilmente de tono según la materia del **Reto** (celeste en Matemáticas, ámbar/coral en Lengua, turquesa en Ciencias, oro-turquesa en Inglés).
* **Personalización inicial del Perfil (gratuita, independiente de la Tienda del Club):**
  * Selección amable de 5–6 tonos de piel, 6–8 peinados (pelo suelto, coleta, trenzas, rizos, media melena) en varios colores y 4–5 tonos de ojos. Todos los peinados están diseñados para encajar bajo cualquier sombrero sin solapamientos incómodos.
* **Ranuras de Accesorios (Tienda del Club y recompensas de Jefe):**
  * `sombrero`: sombrero de estrella fugaz, gorro astronómico con anillos, corona de luciérnagas, etc.
  * `capa`: capa estelar azul, capa de hojas de invierno, capa con estela de chispas.
  * `varita`: varita de cristal helado, varita de pluma de luciérnaga, varita rúnica (recompensa del **Jefe** de *La Isla de los Dinosaurios Numéricos*).
* **Expresiones clave (4 estados mínimos):**
  1. *Curiosa / Reposo:* ojos grandes brillantes, media sonrisa atenta.
  2. *Pensando con calma:* mirada ligeramente hacia arriba, mejilla apoyada o varita cerca de la barbilla (durante un Reto).
  3. *Lanzando hechizo / Celebrando:* ojos felices en arco, varita alzada con destello.
  4. *Escuchando al Eco del Mago:* mano o gesto atento con ondas celestes suaves alrededor.
* **Despiece modular para animación procedural en Phaser 3:**
  * Capas independientes ancladas a un contenedor raíz (`AprendizaContainer`): `capa_trasera` → `cuerpo_base` → `cabeza` (con subcapas `pelo_trasero`, `rostro`, `ojos_parpadeo`, `boca`, `pelo_delantero`) → `capa_delantera` → `brazo_varita` (pivote en hombro + punto emisor de partículas en la punta de la varita) → `sombrero` (pivote en la coronilla).
  * Animaciones iniciales sin hojas de sprites pesadas: flotación/respiración suave (scaleY ±2%), balanceo de capa (rotación ±3°), inclinación de brazo al lanzar hechizo y parpadeo cada 3–5 s.

### 2.2 El Cuervo Guía

Compañero astuto, cálido y protector que materializa el principio de *Confianza protegida*.

* **Diseño y silueta:** Cuerpo regordete y redondeado (nunca anguloso ni sombrío), del tamaño aproximado de la cabeza de la Aprendiza para tener gran expresividad facial.
* **Color y materiales:** Plumaje índigo oscuro (`#242252`) con reflejos iridiscentes turquesa-violeta en puntas de alas y cola para que no se funda con el cielo nocturno. Pico corto redondeado en dorado-ocre suave, ojos grandes de color **ámbar cálido (`#FFC857`)** y un pequeño pañuelo o insignia roja-dorada del Club de la Varita al cuello.
* **Estados y lenguaje corporal:**
  * *Acompañando:* posado en la cesta de la Bicicleta Voladora o en un poste/hombro junto a la Aprendiza, inclinando la cabeza con curiosidad.
  * *Ofreciendo pista:* planea ligeramente hacia el centro con un halo dorado suave, abre un ala señalando el detalle clave (p. ej., la columna de llevadas o la sílaba tónica) y muestra un bocadillo de pista amable.
  * *Celebrando:* hace un pequeño giro alegre en el aire soltando 2–3 plumas brillantes.
* **Despiece para Phaser 3:** `ala_trasera` → `cuerpo` → `cabeza` (pivote en cuello, con parpadeo) → `ala_delantera` (pivote en hombro).

### 2.3 La Bicicleta Voladora

Medio de transporte mágico entre las Islas y pieza central de expresión personal.

* **Diseño:** Bicicleta de aire *vintage* de cuento: cuadro curvado azul-índigo y latón dorado, ruedas ligeras cuyos radios emiten un brillo ámbar constante al girar, sillín acogedor y manillar alto con una **cesta delantera de mimbre** donde viajan el Cuervo Guía y el Libro de Hechizos.
* **Efecto de vuelo:** Al desplazarse entre Islas por las rutas aéreas, las ruedas giran despacio y dejan una **estela serpenteante de luz de luciérnaga** con chispas doradas.
* **Ranuras de Accesorios de la Bicicleta:**
  * `farol`: farol de estrella, tarro de luciérnagas, cristal polar.
  * `alas_o_adorno`: pequeñas alas de papel estelar o plumas en el portaequipajes trasero.
  * `estela`: luciérnagas doradas (base), polvo celeste, cintas de aurora.
  * `cesta`: cesta de mimbre base, cesta trenzada con flores brillantes, cofre viajero.

### 2.4 Habitantes, Guardianes y Jefes por Isla (Arquetipos del Juego Base)

Todos los habitantes comparten el mismo grosor de trazo (`#1B1638`), ojos expresivos y formas amigables:

* **La Isla de los Dinosaurios Numéricos (prioridad Rebanada Vertical):**
  * *Dinosaurios amigables:* Herbívoros de cuello suave y cuerpo redondo (estilo brontosaurio y triceratops simpático) en tonos **verde esmeralda cálido y terracota**, decorados con placas o amuletos de piedra donde brillan runas celestes. Sonríen al ver pasar a la Aprendiza y celebran cuando se reconstruye un puente.
  * *Jefe de la Isla:* Un gran dinosaurio guardián anciano (con collar de runas celestes y corona de helechos brillantes) que protege un cofre monumental junto al arco antiguo. No "ataca": plantea un gran reto rúnico de puente/cerradura y entrega su **Accesorio** único al superarlo.
  * *Eco del Mago (visual):* No es un personaje amenazante, sino una **campana o tótem rúnico flotante** que emite anillos concéntricos de luz celeste y dorada al dictar números, con botón grande de "volver a escuchar".
* **El Bosque de las Luciérnagas:**
  * *Luciérnagas:* Bolitas de luz cálida con alitas traslúcidas y gorritos de bellota; inicialmente adormiladas o apagadas por el Hechizo Travieso, recuperan su halo dorado al resolver Retos.
  * *Elementos vivos:* Carteles de madera torcidos con letras traviesas, calderos de cobre burbujeantes para las vocales y la **Máquina del Tiempo** (un templete de latón con tres esferas: *Antes*, *Ahora*, *Después*).
* **El Observatorio del Sol y el Hielo:**
  * *Criaturas del invierno:* Osos pequeños, zorros y erizos arropados buscando su madriguera de hibernación, más insectos nocturnos observados en fichas luminosas.
  * *Entorno mágico:* Maqueta flotante del Sol y la Tierra en latón dorado y cristales que responden con halos azul hielo (frío) o naranja cálido (calor).
* **La Torre del Portal Inglés:**
  * *Guardianes viajeros:* Personajes amables con capas de viajero, faroles colgantes y medallones bilingües. Al acercarse, el *Amuleto Traductor* genera burbujas de diálogo ilustradas (icono + palabra + audio) con calidez de bienvenida.

---

## 3. Estética de los Mapas

### 3.1 Mapa del Archipiélago (Vista general de Islas)

Concepto visual de referencia: [archipelago-map-concept.jpg](file:///home/mgyosbel/dev/games/magicland/docs/concepts/archipelago-map-concept.jpg)

* **Composición y perspectiva:** Vista aérea 3/4 de cuento ilustrado (similar a *MathLand*), donde el **Archipiélago** flota sobre corrientes espirales de luz estelar en un cielo azul-violeta nocturno.
* **Ancla central:** El **Gran Reloj del Sol** en el centro del encuadre, marcando el equilibrio visual y el progreso global hacia la Fiesta del Solsticio.
* **Disposición de las 4 Islas del Juego Base (Grimorio 0):**
  * **Suroeste (abajo-izquierda):** *La Isla de los Dinosaurios Numéricos* — silueta orgánica de selva, acantilados terracota y puentes iluminados en celeste.
  * **Noroeste (arriba-izquierda):** *El Bosque de las Luciérnagas* — copa densa de árboles azul-índigo salpicada de tejados puntiagudos y enjambres de luz ámbar.
  * **Noreste (arriba-derecha):** *El Observatorio del Sol y el Hielo* — pico nevado con cúpula de cristal, aros planetarios dorados y un toque suave de aurora.
  * **Sureste (abajo-derecha):** *La Torre del Portal Inglés* — peñasco luminoso con torre-faro de piedra cálida y arco-portal turquesa-oro.
* **Rutas aéreas y navegación:** Líneas curvas punteadas de luz de luciérnaga unen el centro y las Islas. Al tocar una Isla, la **Aprendiza** vuela automáticamente en su **Bicicleta Voladora** siguiendo la curva con estela luminosa (sin navegación libre que desoriente).
* **Escalabilidad para nuevos Grimorios:** En el anillo exterior del cielo pueden flotar suaves bancos de nubes estelares. Cuando el **Modo Familia** activa un nuevo **Grimorio** (por ejemplo, *El Archipiélago de las Tablas* con torres de cristal celeste o *La Isla de la Primavera* con flores luminosas y verdes tiernos), las nubes se abren suavemente revelando la nueva Isla sin apretar ni mover las cuatro originales. Si un Grimorio está desactivado, su Isla permanece oculta tras nubes neutras para no abrumar.
* **Identidad comparativa de las 4 Islas del Juego Base:**

| Isla | Materia | Paleta local (sobre el nocturno base) | Hitos visuales reconocibles | Emblema de recompensa |
| :--- | :--- | :--- | :--- | :--- |
| **La Isla de los Dinosaurios Numéricos** | Matemáticas | Verde esmeralda, terracota cálida y celeste rúnico (`#3BC9FF`). | Puentes de piedra rúnica, selva tibia, dinosaurios amigables, cofres azules. | **Estrella Azul** |
| **El Bosque de las Luciérnagas** | Lengua | Índigo bosque, madera cálida, ámbar luciérnaga (`#FFD65A`) y coral (`#FF5A79`). | Tejados puntiagudos, faroles colgantes, carteles encantados, Máquina del Tiempo. | **Estrella Roja** |
| **El Observatorio del Sol y el Hielo** | Ciencias | Azul hielo claro, nieve lavanda, latón dorado y menta aurora. | Cúpula de cristal, planetas orbitales, madrigueras acogedoras, cristales de agua/hielo. | **Estrella Roja** |
| **La Torre del Portal Inglés** | Inglés | Piedra cálida crema, turquesa portal (`#2ED3B7`) y oro farol. | Torre-faro oriental, arco brillante, farolillos de papel con iconos cotidianos. | XP y **Accesorios** |

### 3.2 Mapa de Recorrido dentro de cada Isla (Vista de Misiones)

Concepto visual de referencia (Rebanada Vertical): [island-dinosaurios-concept.jpg](file:///home/mgyosbel/dev/games/magicland/docs/concepts/island-dinosaurios-concept.jpg)

Cada Isla se presenta como una escena panorámica ilustrada atravesada por un **sendero serpenteante** claro que guía la vista desde el punto de aterrizaje de la Bicicleta Voladora hasta el arco del **Jefe**.

* **Paradas narrativas integradas en el terreno:** Cada nodo de **Misión** no es un círculo genérico flotando sobre un fondo plano, sino un hito físico del escenario (una piedra de puente, un cofre rúnico del *Eco del Mago*, un cartel apagado, un caldero o un engranaje) con una plataforma circular claramente tocable.
* **Estados visuales de cada parada de Misión:**
  1. **Sellada:** Plataforma rodeada por una fina bruma lila (`#9D93C8`) y un pequeño sello de cera mágica. El camino que la une con su **Prerrequisito** se ve en trazos punteados tenues hasta que la Habilidad previa se Domina.
  2. **En Aprendizaje:** Plataforma iluminada con un farol cálido ámbar y pulso suave de escala/brillo. Pequeñas gemas alrededor del borde muestran los **Grados** alcanzados sin usar números técnicos intimidantes.
  3. **Dominada:** Plataforma florecida en oro cálido (`#F6B73C`) con su **Estrella Azul** o **Estrella Roja** flotando suavemente encima, siempre rejugable.
* **Zonas especiales al cierre de la Isla:**
  * **Desafío de Repaso (opcional):** Un claro acogedor lateral junto al tramo final (p. ej., una hoguera de luciérnagas o fuente estelar), claramente opcional y separado del camino principal para cumplir el principio de *Repeticiones al final*.
  * **Jefe de la Isla:** Un hito arquitectónico elevado al final del recorrido (arco antiguo de los dinosaurios, torre del gran reloj del bosque, cúpula mayor del observatorio) donde espera el guardián con su cofre de **Accesorio** único.

### 3.3 Composición visual durante un Reto (Escena + Mecánica)

Para cumplir ADR 0002 y lograr que los **Retos** se sientan integrados en la escena y no como un examen plano:

* **Formato objetivo:** Horizontal (*landscape*) pensado para tablet (16:9 con zona segura 4:3) y escritorio.
* **Distribución espacial en 3 bandas limpias:**
  1. **Barra superior ligera (HUD discreto, ~10% altura):** Botón de volver a la Isla, progreso suave de la Misión (3 a 5 cuentas luminosas, sin reloj ni vidas), contadores de **Estrellas Azules/Rojas** y acceso al **Libro de Hechizos**.
  2. **Escenario vivo (izquierda / fondo, ~40–45% del protagonismo visual):** Se ve el lugar concreto de la Isla (p. ej., el puente con piedras faltantes y el dinosaurio esperando), con la **Aprendiza** y el **Cuervo Guía** colocados en escena. Cada acierto anima el entorno (se ilumina una piedra del puente, se enciende un farol, se abre un cofre).
  3. **Tablero de Mecánica (derecha o centro-inferior, ~55% del área interactiva):** Tarjeta de pizarra nocturna (`#222554` con borde dorado suave y esquinas redondeadas) con contraste altísimo para números, columnas de unidades/decenas/centenas, fichas de sílabas o teclado numérico del *Eco del Mago*. Botones grandes (mínimo `56–64 px` lógicos) con respuesta táctil inmediata.
* **Estética del Modo Familia:** Al implementarse en HTML convencional, utiliza una interfaz luminosa, limpia y sobria (fondo claro neutro, tipografía sans-serif de alta legibilidad, acentos discretos índigo/ámbar) que lo separa deliberadamente del mundo mágico de la niña.

---

## 4. Lista Mínima de Assets para la Rebanada Vertical

Para validar el motor en Phaser 3 con *La Isla de los Dinosaurios Numéricos* (*Escudo de Suma*, *Rayo de Resta*, *Oído de Mago*, Jefe y Libro de Hechizos) sin sobre-producir:

1. **Personajes (capas PNG separadas para animación procedural):**
   * `aprendiza`: cuerpo base, 1 peinado inicial (+ variantes de personalización en fase 2), cabeza con 3–4 expresiones, brazo con varita base, sombrero base, capa base.
   * `cuervo_guia`: cuerpo, ala trasera, ala delantera, cabeza con ojos abiertos/cerrados.
   * `bicicleta_voladora`: cuadro + cesta, rueda (instanciada x2 para rotar).
   * `dinosaurio_amistoso` (1 variante de camino) + `dinosaurio_jefe` (1 guardián del arco final).
2. **Mapas:**
   * Fondo del **Archipiélago** con el **Gran Reloj del Sol** + sprite de *La Isla de los Dinosaurios Numéricos* + siluetas/nubes suaves para las otras Islas.
   * Ilustración panorámica del recorrido de *La Isla de los Dinosaurios Numéricos* + 3 estados de nodo de **Misión** (*Sellada*, *En Aprendizaje*, *Dominada*) + marcador de **Jefe**.
3. **Escena de Reto y UI mágica:**
   * 2 fondos de escena reutilizables (*Puente de Piedra* para sumas/restas, *Cofre del Eco del Mago* para dictado).
   * Iconos vectoriales/PNG nítidos: **Estrella Azul**, **Estrella Roja**, **Libro de Hechizos**, botón de audio del *Eco del Mago*, cofre cerrado/abierto, 1 **Accesorio** único del Jefe y partículas básicas (círculo suave de luciérnaga, estrella pequeña, chispa).
