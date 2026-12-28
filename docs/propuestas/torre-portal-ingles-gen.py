import html
E = html.escape

# Fragmentos de Locución: lista de (texto, idioma). Se pintan con su idioma.
def loc(frags):
    return "".join(f"<span class='frag {l}'>{E(t)}<sup>{l}</sup></span> " for t, l in frags)

# ---- Reto Elegir: (enunciado_frags, opciones, idioma_opciones, correctas, pista)
def sig(en, ops, pista):  # G1 inglés -> español
    return ([("¿Qué significa", "es"), (en + "?", "en")], ops, "es", {0}, pista)
def como(es, ops, pista):  # G2 español -> inglés
    return ([("¿Cómo se dice", "es"), (es, "es"), ("en inglés?", "es")], ops, "en", {0}, pista)
def dialogo(intro, en, ops, pista):
    return ([(intro, "es"), (en, "en")], ops, "en", {0}, pista)
def varias(consigna, ops, ok, pista, idioma="en"):
    return ([(consigna, "es")], ops, idioma, ok, pista)

HAB = []

# ---------------- H1 GREETINGS ----------------
g1 = [
 sig("Hello", ["Hola", "Adiós", "Gracias"], "Es lo primero que dices al encontrarte con alguien."),
 sig("Goodbye", ["Adiós", "Hola", "Por favor"], "Lo dices cuando te vas a casa."),
 sig("Good morning", ["Buenos días", "Buenas noches", "Buenas tardes"], "Morning es la mañana, cuando sale el sol."),
 sig("Good night", ["Buenas noches", "Buenos días", "Hola"], "Night es la noche, la hora de dormir."),
 sig("Thank you", ["Gracias", "Perdón", "Hola"], "Lo dices cuando alguien te da un regalo."),
 sig("Please", ["Por favor", "Gracias", "Adiós"], "Es la palabra mágica para pedir algo."),
 sig("Sorry", ["Perdón", "Gracias", "Hola"], "Lo dices si pisas a alguien sin querer."),
]
g2 = [
 dialogo("Te dicen:", "Hello!", ["Hello!", "Goodbye!", "Good night!"], "Si te saludan, saludas tú también."),
 dialogo("Te preguntan:", "What is your name?", ["My name is Luna.", "I am fine.", "Thank you."], "Name es nombre. Te preguntan cómo te llamas."),
 dialogo("Te preguntan:", "How are you?", ["I am fine, thank you.", "My name is Luna.", "Goodbye."], "Te preguntan cómo estás."),
 dialogo("Te dicen:", "Thank you!", ["You are welcome.", "Good morning.", "Sorry."], "Te dan las gracias: responde «de nada»."),
 dialogo("Te preguntan:", "How old are you?", ["I am seven.", "I am fine.", "My name is Luna."], "Old habla de la edad: ¿cuántos años tienes?"),
 dialogo("Te dicen:", "Goodbye!", ["Bye bye!", "Hello!", "Good morning!"], "Alguien se va: despídete tú también."),
]
g3 = [
 varias("¿Cuáles son saludos?", ["Hello", "Good morning", "Cat", "Hi", "Blue"], {0,1,3}, "Cat es un animal y blue es un color."),
 varias("¿Cuáles son despedidas?", ["Goodbye", "Bye bye", "Hello", "See you", "Hi"], {0,1,3}, "Las despedidas se dicen al irte."),
 varias("¿Cuáles son palabras amables?", ["Please", "Thank you", "Dog", "Sorry", "Red"], {0,1,3}, "Dog es un animal y red es un color."),
 varias("¿Cuáles dices al saludar por la mañana, la tarde o la noche?", ["Good morning", "Good night", "Apple", "Good afternoon"], {0,1,3}, "Apple es una fruta."),
]
HAB.append(("H1","ingles.greetings","Greetings (Saludos)","Saludar, despedirse y las palabras amables.",
  [("G1","elegir · modo unica","Inglés → español. Opciones en español.",g1),
   ("G2","elegir · modo unica (diálogo)","Pregunta o frase → respuesta. Opciones en inglés.",g2),
   ("G3","elegir · modo multiple","Elige todas las de un grupo. Opciones en inglés.",g3)]))

# ---------------- H2 EVERYDAY THINGS ----------------
e1 = [
 sig("Book",["libro","mesa","pelota"],"Tiene páginas y cuentos."),
 sig("Pencil",["lápiz","silla","taza"],"Sirve para escribir y dibujar."),
 sig("Bed",["cama","puerta","libro"],"Ahí duermes cada noche."),
 sig("Chair",["silla","ventana","lápiz"],"Te sientas en ella."),
 sig("Cup",["taza","cama","mochila"],"Bebes leche en ella."),
 sig("Ball",["pelota","mesa","puerta"],"Es redonda y rebota."),
]
e2 = [
 como("mesa",["table","door","bag"],"Comes sobre ella. Empieza por t."),
 como("puerta",["door","window","cup"],"Se abre para entrar. Empieza por d."),
 como("ventana",["window","chair","ball"],"Por ella entra la luz. Empieza por w."),
 como("mochila",["bag","bed","book"],"Llevas tus cosas al cole. Empieza por b y es corta."),
 como("manzana",["apple","pencil","table"],"Es una fruta roja. Empieza por a."),
]
e3 = ("Casa", "Cole", [("bed","Casa"),("sofa","Casa"),("bath","Casa"),("kitchen","Casa"),("cup","Casa"),("pillow","Casa"),
       ("pencil","Cole"),("teacher","Cole"),("classroom","Cole"),("crayon","Cole"),("desk","Cole"),("ruler","Cole")])
HAB.append(("H2","ingles.everyday-things","Everyday things (Cosas de cada día)","Objetos de casa y del cole.",
  [("G1","elegir · modo unica","Inglés → español.",e1),("G2","elegir · modo unica","Español → inglés (cada opción suena en inglés).",e2),
   ("G3","clasificar · 2 columnas · pista ninguna","Una palabra por Reto; tocas la columna.",e3)]))

# ---------------- H3 WINTER WORDS ----------------
w1 = [
 sig("Snow",["nieve","sol","lluvia"],"Es blanca, fría y cae del cielo en invierno."),
 sig("Cold",["frío","calor","viento"],"Lo sientes cuando necesitas abrigo."),
 sig("Hat",["gorro","bufanda","guantes"],"Se pone en la cabeza."),
 sig("Snowman",["muñeco de nieve","copo de nieve","trineo"],"Snow + man: un señor hecho de nieve."),
 sig("Scarf",["bufanda","abrigo","bota"],"Se enrolla en el cuello."),
 sig("Ice",["hielo","agua","nube"],"Agua tan fría que se pone dura."),
]
w2 = [
 como("abrigo",["coat","hat","boots"],"Te lo pones encima de la ropa."),
 como("guantes",["gloves","scarf","snow"],"Van en las manos."),
 como("copo de nieve",["snowflake","snowman","ice"],"Snow + flake, pequeñito."),
 como("botas",["boots","coat","cold"],"Van en los pies."),
 como("invierno",["winter","summer","snow"],"La estación del frío."),
]
w3 = ("Invierno", "Verano", [("snow","Invierno"),("scarf","Invierno"),("ice","Invierno"),("snowman","Invierno"),("gloves","Invierno"),("coat","Invierno"),
       ("sun","Verano"),("beach","Verano"),("sun hat","Verano"),("ice cream","Verano"),("sandals","Verano"),("hot","Verano")])
HAB.append(("H3","ingles.winter-words","Winter words (Palabras de invierno)","Ropa y cosas del invierno.",
  [("G1","elegir · modo unica","Inglés → español.",w1),("G2","elegir · modo unica","Español → inglés.",w2),
   ("G3","clasificar · 2 columnas · pista ninguna","Una palabra por Reto; tocas la columna.",w3)]))

# ---------------- H4 FRIENDS & FEELINGS ----------------
f1 = [
 sig("Happy",["feliz","triste","cansado/a"],"Así te sientes en tu cumpleaños."),
 sig("Sad",["triste","feliz","enfadado/a"],"Así te sientes si se rompe tu juguete."),
 sig("Friend",["amigo/a","hermano/a","maestro/a"],"Juega contigo en el recreo."),
 sig("Tired",["cansado/a","feliz","con miedo"],"Así te sientes al final del día, cuando quieres dormir."),
 sig("Angry",["enfadado/a","feliz","cansado/a"],"Así te sientes si alguien rompe tu dibujo."),
 sig("Scared",["con miedo","feliz","triste"],"Así te sientes si hay una tormenta muy fuerte."),
]
f2 = [
 dialogo("Te preguntan:","Are you happy?",["Yes, I am happy!","My name is Luna.","Goodbye!"],"Te preguntan si estás feliz: empieza con yes o no."),
 dialogo("Te preguntan:","Are you tired?",["Yes, I am tired.","I am seven.","Thank you."],"Tired significa cansado/a."),
 dialogo("Te preguntan:","Do you want to play?",["Yes, let's play!","Good night.","I am sad."],"Play es jugar."),
 dialogo("Luna dice:","I am sad.",["Oh no! Can I help you?","Hooray!","Good morning."],"Luna está triste: ofrécele ayuda."),
 dialogo("Te preguntan:","Who is your friend?",["My friend is Leo.","I am happy.","Please."],"Who pregunta por una persona."),
]
f3 = [
 varias("¿Cuáles son sentimientos?",["Happy","Sad","Table","Angry","Snow"],{0,1,3},"Table es un mueble y snow es nieve."),
 varias("¿Cuáles son personas?",["Friend","Mom","Ball","Teacher","Cup"],{0,1,3},"Ball y cup son cosas, no personas."),
 varias("¿Qué hacen los buenos amigos?",["Share","Help","Push","Play together"],{0,1,3},"Push es empujar: eso no lo hace un buen amigo."),
 varias("¿Cuáles dices cuando estás bien?",["I am happy","I am fine","I am sad","I am great"],{0,1,3},"Sad es triste."),
]
HAB.append(("H4","ingles.friends-feelings","Friends &amp; feelings (Amigos y sentimientos)","Emociones, amigos y conversar.",
  [("G1","elegir · modo unica","Inglés → español.",f1),("G2","elegir · modo unica (diálogo)","Pregunta → respuesta.",f2),
   ("G3","elegir · modo multiple","Elige todas las de un grupo.",f3)]))

# ---------- render ----------
out = []
A = out.append
A("""<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Propuesta: La Torre del Portal Inglés</title>
<style>
body{font-family:system-ui,sans-serif;max-width:980px;margin:auto;padding:24px;background:#f4f1fb;color:#2a2440;line-height:1.5}
h1{color:#5b3fa8}h2{color:#3a6fa8;border-bottom:3px solid #c9b8f0;padding-bottom:4px;margin-top:40px}h3{color:#7a4fb0}
.card{background:#fff;border-radius:12px;padding:12px 16px;margin:10px 0;box-shadow:0 1px 4px #0001}
.id{display:inline-block;background:#5b3fa8;color:#fff;border-radius:6px;padding:0 8px;font-weight:bold;font-size:.85em;margin-right:6px}
.frag{border-radius:6px;padding:1px 5px}.frag.en{background:#dcecff;color:#1d5f9a;font-style:italic}.frag.es{background:#fdeede}
sup{font-size:.65em;color:#888;margin-left:2px}
.ok{background:#d8f5d8;border:2px solid #3a9a3a;font-weight:bold}.op{display:inline-block;border:1px solid #ccc;border-radius:8px;padding:2px 10px;margin:3px}
.pista{color:#6a5a30;font-size:.92em}.pista::before{content:"Cuervo (si el motor lo permite): "; font-weight:bold}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:6px;text-align:left;vertical-align:top}th{background:#ece6fa}
.nota{background:#fff7d6;border-left:4px solid #e0b000;padding:8px 12px}.res{color:#2b7a2b;font-weight:bold}
.tec{background:#eef6ff;border-left:4px solid #3a6fa8}
</style></head><body>
<h1>Propuesta: La Torre del Portal Inglés</h1>
<p class="nota"><b>Versión 2 — aprobada por la familia con cambios aplicados.</b> Cada elemento tiene un código (por ejemplo <b>R-H2-G1-3</b>, <b>P-4</b>, <b>A-2</b>) para comentar. Cada trozo de texto hablado lleva su idioma: <span class='frag es'>español<sup>es</sup></span> o <span class='frag en'>inglés<sup>en</sup></span>, y cada trozo tiene su propia Locución en ese idioma. La respuesta correcta va en verde. Los Retos no llevan emojis.</p>
""")
A("""<h2>1. Resumen narrativo</h2>
<div class="card"><span class="id">N-1</span><b>La Isla.</b> En el borde oriental del Archipiélago se alza una torre luminosa de piedra lila con un gran arco en lo alto: el Portal Inglés, que une las Islas con tierras lejanas.</div>
<div class="card"><span class="id">N-2</span><b>La guardiana: Miss Bell.</b> Una campana mágica de bronce con gafitas redondas y un lazo azul, que tintinea al hablar. Habla despacio, mezcla español e inglés y siempre dice «Well done!» cuando aciertas.</div>
<div class="card"><span class="id">N-3</span><b>El conflicto.</b> El Invierno Infinito revuelve los carteles de la torre: cambian de idioma solos y sus ecos suenan confusos. Por eso los visitantes de otros reinos, que traen farolillos para la Fiesta del Solsticio, no entienden los carteles y no pueden cruzar el Portal.</div>
<div class="card"><span class="id">N-4</span><b>El Amuleto Traductor.</b> En la primera Parada, Miss Bell te da el Amuleto Traductor (objeto de la historia, no es un Accesorio): una pequeña concha con forma de oreja que te ayuda a escuchar las palabras en inglés. Con él ordenas los carteles, uno a uno, y abres paso a los visitantes.</div>
<div class="card"><span class="id">N-5</span><b>Bienvenida (texto en la Isla):</b> «¡Te damos la bienvenida a la Torre del Portal Inglés! Toca una parada que brille.»</div>
""")
paradas = [
 ("P-1","puerta-campana","La campana de bienvenida","ingles.greetings","Puerta de la torre con Miss Bell colgada de un arco de piedra lila; aquí recibes el Amuleto Traductor.","Miss Bell te saluda y te da el Amuleto Traductor. ¡Aprende a saludar!"),
 ("P-2","mercadillo","El mercadillo de los visitantes","ingles.everyday-things","Puestecitos con toldos de rayas, cestas con libros, tazas y pelotas.","Los visitantes no saben cómo se llaman sus cosas. Ayúdales."),
 ("P-3","casita-viajera","La casita de los viajeros","ingles.everyday-things","Una casita de madera con camas, mesa y una ventana redonda, junto a una pequeña escuela.","Ordena qué cosas son de casa y cuáles del cole."),
 ("P-4","perchero-nevado","El perchero nevado","ingles.winter-words","Un perchero alto lleno de gorros, bufandas y guantes cubiertos de nieve.","Los viajeros tienen frío. Encuentra su ropa de invierno."),
 ("P-5","muneco-de-nieve","El muñeco de nieve parlante","ingles.winter-words","Un muñeco de nieve con bufanda roja y sombrero junto a un estanque helado.","El muñeco de nieve mezcla el invierno y el verano. Pon cada cosa en su estación."),
 ("P-6","banco-amigos","El banco de los amigos","ingles.friends-feelings","Un banco de piedra bajo un farol, con niños de otros reinos sentados.","Pregunta a los visitantes cómo se sienten."),
 ("P-7","balcon-farolillos","El balcón de los farolillos","ingles.friends-feelings","Un balcón alto con farolillos de colores apagados que se encienden con palabras amables.","Enciende los farolillos con palabras de amistad."),
]
A("<h2>2. Paradas y Misiones</h2><table><tr><th>#</th><th>Parada (id)</th><th>Misión</th><th>Habilidad</th><th>Arte de la Parada</th><th>Texto de la Misión</th></tr>")
for c,pid,n,h,arte,t in paradas:
    A(f"<tr><td><span class='id'>{c}</span></td><td><code>{pid}</code></td><td>{n}</td><td><code>{h}</code></td><td>{arte}</td><td>{t}</td></tr>")
A("</table><p>Orden sugerido en el mapa: de la puerta (abajo) subiendo en espiral hasta el balcón, con el Jefe en lo alto del Portal.</p>")

A("""<h2>3. Habilidades y Retos</h2>
<p>Total: Greetings 17, Everyday things 11 + 12 palabras para clasificar, Winter words 11 + 12 palabras para clasificar, Friends &amp; feelings 15.
Todas las opciones de <code>elegir</code> están entre 2 y 6 (máximo del motor). En <code>clasificar</code> cada Reto es <b>una sola palabra</b> que se lleva a una de 2 columnas (el motor admite 2–4); la palabra tiene su propio botón de leer, así que no hay frase larga.</p>
<p class="nota">El Cuervo Guía hoy solo da un ánimo genérico al fallar en <code>elegir</code> («¡Casi! Prueba otra vez.») y en <code>clasificar</code> con pista <code>ninguna</code>. Las pistas propias de cada Reto quedan escritas para cuando el motor las admita (ver Notas técnicas, NT-3).</p>""")
for hc,hid,hn,hd,grados in HAB:
    A(f"<h3><span class='id'>{hc}</span>{hn} — <code>{hid}</code></h3><p>{hd}</p>")
    for gc,mec,gd,retos in grados:
        A(f"<h4><span class='id'>{hc}-{gc}</span>{gc}: {mec} — {gd}</h4>")
        if isinstance(retos, tuple):
            c1, c2, items = retos
            A(f"<div class='card'>Columnas: <b>{c1}</b> | <b>{c2}</b> (rótulos en español, sin Locución). Cada palabra es un Reto, con Locución en inglés.<table><tr><th>#</th><th>Palabra</th><th>Columna correcta</th></tr>")
            for k,(w,col) in enumerate(items,1):
                A(f"<tr><td><span class='id'>R-{hc}-{gc}-{k}</span></td><td>{loc([(w,'en')])}</td><td class='ok'>{col}</td></tr>")
            A("</table></div>")
            continue
        for k,(enun,ops,idi,ok,pista) in enumerate(retos,1):
            A(f"<div class='card'><span class='id'>R-{hc}-{gc}-{k}</span><b>Enunciado:</b> {loc(enun)}<br>Opciones (Locución <b>{idi}</b>): ")
            A("".join(f"<span class='op{' ok' if i in ok else ''}'>{E(o)}</span>" for i,o in enumerate(ops)))
            A(f"<div class='pista'>{E(pista)}</div></div>")

A("""<h2>4. Jefe</h2>
<div class="card"><span class="id">J-1</span><b>El Eco Enredado.</b> Un remolino de letras de hielo que sale del Portal y repite las palabras al revés. Al vencerlo, las letras caen como nieve dorada y los carteles quedan en su sitio.<br>
Retos: 2 de cada Habilidad al Grado máximo (G3), 8 en total; hacen falta <b>6 aciertos de 8</b>. Si no llegas, no pierdes nada: el Cuervo Guía te anima y puedes volver.<br>
Texto de entrada: «El Eco Enredado revuelve los carteles. Ordénalos con tu Amuleto Traductor.»<br>
Arte: remolino lila y azul de letras sueltas, con dos ojos traviesos y una bufanda de niebla. Altura aprox. 200 px.<br>
Premio: Accesorio único <b>A-1</b>.</div>
<h2>5. Criaturas y Huevo</h2>
<div class="card"><span class="id">C-1</span><b>Erizito</b> (<code>cria-erizito</code>): un erizo pequeñito con una bufanda.</div>
<div class="card"><span class="id">C-2</span><b>Ardillita Roja</b> (<code>cria-ardillita-roja</code>): una ardilla roja con gorrito de lana y una bellota entre las patas.</div>
<div class="card"><span class="id">C-3</span><b>Foquita</b> (<code>cria-foquita</code>): una cría de foca que llega nadando del mar helado.</div>
<div class="card"><span class="id">C-4</span><b>Renito</b> (<code>cria-renito</code>): una cría de reno con un cascabel, de las tierras del norte.</div>
<div class="card"><span class="id">C-5</span><b>Huevo del Portal</b>: 30 Estrellas Doradas. Cascarón lila con letras doradas pintadas.</div>
<h2>6. Accesorios</h2>
<div class="card"><span class="id">A-1</span><b>Capa del Eco</b> (<code>capa-eco</code>), premio único del Jefe: capa lila con letras doradas bordadas que brillan y cuello alto.</div>
<div class="card"><span class="id">A-2</span><b>Gorro de Pompón Viajero</b> (<code>gorro-pompon-viajero</code>), en la Tienda del Club por <b>25 Estrellas Doradas</b>: gorro de lana azul con pompón blanco.</div>
""")
A("<h2>7. Rincón Secreto: «La Biblioteca de los Ecos»</h2><p>Llave Mágica: 40 Estrellas Doradas (a la venta tras vencer al Jefe). Tras una puerta en la base de la torre hay una biblioteca redonda. Cada Estampa tiene una frase partida en trozos; cada trozo es una Locución en su idioma y se dicen seguidos.</p>")
estampas = [
 [("Detrás de una puertecita de la torre hay una biblioteca redonda llena de libros.","es")],
 [("En un estante, un librito llamado Pip no puede hablar: sus letras se escapan.","es")],
 [("Las letras vuelan por la sala como mariposas de papel.","es")],
 [("Tú dices","es"),("Hello, letters!","en"),("con tu Amuleto Traductor, y las letras te escuchan.","es")],
 [("Una a una, las letras vuelven a las páginas de Pip.","es")],
 [("Pip abre sus tapas y dice:","es"),("Thank you, friend!","en")],
]
for k,f in enumerate(estampas,1):
    A(f"<div class='card'><span class='id'>RC-{k}</span>{loc(f)}<br><small>Trozos: {len(f)} · Arte: rincones/torre/estampa-{k}.webp</small></div>")
A("<h2>8. Capítulo: «El Portal se Abre»</h2>")
pags = [
 [("El Eco Enredado se deshace en nieve dorada, y los carteles de la torre vuelven a su sitio.","es")],
 [("Miss Bell tintinea feliz:","es"),("Well done! Thank you!","en")],
 [("Los visitantes de otros reinos leen los carteles y sonríen:","es"),("Hello, friends!","en")],
 [("Con gorros, bufandas y guantes, cruzan el Portal hacia el Archipiélago.","es")],
 [("En el balcón, los farolillos se encienden uno a uno, de todos los colores.","es")],
 [("Ahora todos pueden ir juntos a la Fiesta del Solsticio.","es"),("Goodbye, Portal Tower!","en")],
]
for k,f in enumerate(pags,1):
    A(f"<div class='card'><span class='id'>CP-{k}</span>{loc(f)}<br><small>Trozos: {len(f)} · Arte: capitulos/torre/pagina-{k}.webp</small></div>")
arte = [
 "torre/fondo-isla-torre.webp — fondo de la Isla (torre lila, nieve, arco del Portal arriba)",
 "torre/puerta-campana.webp (P-1)","torre/mercadillo.webp (P-2)","torre/casita-viajera.webp (P-3)",
 "torre/perchero-nevado.webp (P-4)","torre/muneco-de-nieve.webp (P-5)","torre/banco-amigos.webp (P-6)","torre/balcon-farolillos.webp (P-7)",
 "torre/eco-enredado.webp — Jefe (J-1)",
 "Criaturas C-1 a C-4: Erizito, Ardillita Roja, Foquita, Renito (rutas que construye el código; provisionales en ARTE_PROVISIONAL)",
 "Huevo del Portal (C-5)",
 "Accesorios capa-eco (A-1) y gorro-pompon-viajero (A-2)",
 "Miss Bell (guardiana) — si se muestra en diálogos",
 "rincones/torre/rincon-sellado.webp, rincon-abierto.webp, llave.webp",
 "rincones/torre/estampa-1 … 6.webp","capitulos/torre/pagina-1 … 6.webp",
 "Icono de la Estrella Dorada (moneda nueva, ver NT-6)",
]
A("<h2>9. Piezas de arte necesarias</h2><ol>"+"".join(f"<li><span class='id'>ART-{k}</span>{a}</li>" for k,a in enumerate(arte,1))+"</ol>")
A("""<h2>10. Dudas para la familia</h2><ol>
<li><span class='id'>D-1</span><span class="res">Resuelta:</span> se mantienen las frases mixtas en el Rincón y el Capítulo; cada trozo con su Locución en su idioma (ver RC-4, RC-6, CP-2, CP-3, CP-6).</li>
<li><span class='id'>D-2</span><span class="res">Resuelta:</span> palabras neutras (feliz, triste, con miedo); donde no hay, «enfadado/a», «cansado/a», «amigo/a».</li>
<li><span class='id'>D-3</span><span class="res">Resuelta:</span> Luna y Leo se quedan.</li>
<li><span class='id'>D-4</span><span class="res">Resuelta:</span> swimsuit → sun hat, toothbrush → cup; sofa y sandals se quedan.</li>
</ol>
<h2>11. Notas técnicas (lo que el motor necesita y hoy no tiene)</h2>
<div class="card tec"><span class="id">NT-1</span><b>Idioma en BotonLeer.</b> <code>src/escenas/ui/BotonLeer.ts</code> siempre lee con <code>idioma: 'es'</code>. Hace falta pasarle el idioma (o una Locución) para leer en inglés el enunciado, cada opción de <code>elegir</code> y la palabra de <code>clasificar</code>.</div>
<div class="card tec"><span class="id">NT-2</span><b>Idioma en los parámetros de las Mecánicas.</b> <code>PreguntaElegir</code> (enunciado, opciones) y <code>EntradaClasificar</code> (texto) no tienen idioma. Propuesta: un <code>idioma</code> por Grado para las opciones/palabras (<code>es</code> en G1 de inglés→español, <code>en</code> en el resto) y el enunciado como Locución mixta (NT-4). Las Locuciones de estos Retos deben recogerse para pregrabarse (hoy <code>locuciones.ts</code> marca las de Retos como <code>es</code>).</div>
<div class="card tec"><span class="id">NT-3</span><b>Pista por Reto.</b> <code>elegir</code> solo da <code>PISTA_ELEGIR</code> genérica y el glosario dice que Elegir no tiene pista específica; <code>clasificar</code> solo tiene pistas de Lengua (palmadas, tónica, vocales, verbo) o <code>ninguna</code>. Las pistas del Cuervo escritas aquí requieren un campo opcional <code>pista</code> por pregunta/entrada (y actualizar el glosario o un ADR). Sin eso, se usan los genéricos y las pistas se descartan.</div>
<div class="card tec"><span class="id">NT-4</span><b>Locuciones mixtas.</b> Una Locución tiene un único idioma, y <code>Narrada.ts</code> (Estampas, Capítulo) dice la frase siempre en <code>es</code>. Hace falta que una frase pueda ser una lista de trozos <code>{texto, idioma}</code> que el Eco del Mago dice seguidos (el Eco ya ensambla fragmentos). Lo mismo para enunciados como «¿Qué significa | Hello?».</div>
<div class="card tec"><span class="id">NT-5</span><b>Sin consigna en clasificar.</b> La escena de <code>clasificar</code> solo pinta la palabra y las columnas; no hay texto de instrucción. Con columnas «Casa/Cole» e «Invierno/Verano» se entiende, pero la instrucción en español solo sale en el texto de la Misión.</div>
<div class="card tec"><span class="id">NT-6</span><b>Estrella Dorada.</b> No existe en el glosario (solo Azul, Roja y Verde) y <code>magicland-requerimientos.md</code> dice que Inglés «otorga solo XP y Accesorios». Usar Estrellas Doradas (Misiones, Huevo 30, Llave Mágica 40, A-2 25) requiere un ADR, actualizar el glosario y los requerimientos, y añadir la moneda al Perfil y a la Tienda del Club.</div>
<div class="card tec"><span class="id">NT-7</span><b>Amuleto Traductor.</b> Los requerimientos lo describen como objeto que «desbloquea diálogos bilingües». Aquí es solo narrativo (lo da Miss Bell en P-1); no requiere lógica, pero conviene confirmarlo para que no se implemente como Accesorio.</div>
</body></html>""")
open("docs/propuestas/torre-portal-ingles.html","w").write("\n".join(out))
