# Adivina el Garabato

Juego interactivo multijugador: dibuja, adivina y suma puntos con tus amigos en tiempo real, cada quien desde su celular.

**by Miguel Mendez** · versión 1.52.0 (la versión se toma de `package.json`)

Juego de dibujar y adivinar multijugador en tiempo real con **Node.js + Express + Socket.io** y frontend en **HTML5 / CSS / JavaScript vanilla**.

## Ejecutar localmente

Requisitos: Node.js 18 o superior.

```bash
npm install
npm start            # o: npm run dev  (se reinicia al guardar cambios)
```

Abre http://localhost:3000 en dos o más pestañas o dispositivos.
Para jugar con otras personas en tu red, compartan `http://TU-IP-LOCAL:3000/?sala=CODIGO`.

## Estructura

```
pictionary/
├── package.json
├── server.js              # Express + Socket.io: salas, turnos, puntos, reconexión y voz
├── accounts.js            # Cuentas de jugador (registro, inicio de sesión, perfil)
├── data/users.json        # Se crea solo al registrarse el primer usuario
├── words.js               # Banco de palabras: 5 temas × 60 palabras
├── DESPLIEGUE.md          # Guía para publicar la app en internet (jugar a distancia)
├── render.yaml / Dockerfile  # Configuración para publicar
└── public/
    ├── index.html         # Registro, lobby y pantalla de juego
    ├── style.css          # Diseño mobile-first + caras animadas en CSS
    ├── app.js             # Cliente: lienzo, chat, voz, ruleta, teclado móvil, vibración
    ├── avatar.js          # Avatar personalizable en SVG
    ├── manifest.webmanifest  # App instalable (PWA)
    ├── sw.js              # Service worker
    └── icons/             # Íconos de la app
```

## Chat de voz entre jugadores

Pulsa **🎙️ Unirse al audio** (en el lobby o durante la partida) y acepta el permiso del micrófono.

- 🎤 / 🔇 silencia o activa tu micrófono · 📞 sale del audio.
- En la lista de jugadores, 🎙️ = conectado al audio, 🔇 = silenciado, y la cara se ilumina en verde mientras esa persona habla.
- El anfitrión puede activar **"Silenciar el micrófono de quien dibuja"** (activado por defecto) para que el dibujante no diga la respuesta.
- El audio viaja directo entre navegadores (WebRTC); el servidor solo ayuda a conectarlos. Recomendado hasta ~8 personas en audio.

### Importante: el micrófono requiere HTTPS

Los navegadores solo permiten el micrófono en `https://` o en `localhost`. Para jugar con voz desde otros equipos:

**Opción A – túnel (la más fácil):**
```bash
npm start
npx cloudflared tunnel --url http://localhost:3000   # comparte la URL https que imprime
```

**Opción B – certificado propio:**
```bash
openssl req -x509 -newkey rsa:2048 -nodes -keyout key.pem -out cert.pem -days 365 -subj "/CN=localhost"
SSL_KEY=key.pem SSL_CERT=cert.pem npm start           # https://TU-IP:3000 (acepta la advertencia del navegador)
```

**Redes restrictivas (empresas, datos móviles):** si alguien no se escucha, configura un servidor TURN:
```bash
ICE_SERVERS='[{"urls":"stun:stun.l.google.com:19302"},{"urls":"turn:mi-turn:3478","username":"u","credential":"p"}]' npm start
```

## Pensado para el celular (mobile-first)

- **Partida en vertical sin scroll:** arriba van la palabra y el tiempo, luego la franja de jugadores, el lienzo y abajo el chat o las herramientas.
- **Teclado:** al escribir, el lienzo se encoge y la franja de jugadores se oculta para que sigas viendo el dibujo y el último mensaje.
- **Dibujo con el dedo** sin zoom, sin scroll ni menús accidentales. Se ignora un segundo dedo, por ejemplo la palma.
- **Reconexión:** si bloqueas el celular, cambias de red o recargas la página, vuelves a la partida con tu puntaje (tienes 45 s).
- **Instalable:** "Agregar a pantalla de inicio" la abre a pantalla completa, como una app. Requiere HTTPS.
- **Vibración** al acertar, cuando te toca dibujar y cuando se acaba el tiempo. La pantalla no se apaga durante la partida.
- **Compartir:** el botón 🔗 abre el menú del celular (WhatsApp, etc.).
- **Celular en horizontal:** el lienzo queda a la izquierda y el chat a la derecha. En tablet y PC hay un diseño de 3 columnas.

## 🎡 Ruleta de palabras

Cada turno empieza con una ruleta de 8 palabras del tema que eligió el anfitrión.

- **Quién gira:** el dibujante, tocando la ruleta o el botón. Si no gira en 10 s, gira sola.
- **Mismo giro para todos:** el servidor decide dónde cae, así que todos ven exactamente el mismo giro, con "tic-tic" y vibración (en Android).
- **Quienes adivinan** ven la ruleta girar con **"?"** en vez de palabras. Solo el dibujante ve la palabra que salió.
- **Más temas:** para agregar un tema basta con añadirlo en `words.js` y la ruleta lo usa automáticamente.

## Compatibilidad
- **Android:** Chrome, Samsung Internet o Firefox recientes.
- **iPhone/iPad:** Safari con iOS 15 o superior. El código tiene ajustes específicos para Safari:
  - audio y sonidos que se activan con el primer toque;
  - toque sobre la ruleta;
  - teclado manejado con `visualViewport`;
  - sin menú de copiar ni lupa al dibujar;
  - márgenes para el notch.
- **iPhone no vibra:** Safari no lo permite. Todo lo demás funciona igual.

## Bienvenida y anuncios
- **Bienvenida:** al abrir la app aparece una pantalla con el nombre, **by Miguel Mendez** y la versión. Se cierra sola a los 2 s o con un toque. Los créditos quedan también al pie del registro.
- **Cambiar la versión:** edita `"version"` en `package.json` y se actualiza en toda la app.
- **Anuncio de aciertos:** cuando alguien escribe la palabra exacta (sin importar mayúsculas, acentos ni espacios), todos ven el aviso **"¡Miguel ganó 170 puntos!"** y la app lo **dice en voz alta** con la voz en español del celular. Quien acierta oye "¡Correcto! Ganaste 170 puntos".
- **Silencio:** el botón 🔊/🔇 apaga los sonidos y la voz. La preferencia se recuerda.

## Temas y ruleta (v1.4)
- **Elegir el tema:** el anfitrión lo elige en un **menú desplegable** del lobby.
- **Palabras:** cada tema tiene **60 palabras**. Con el máximo de 12 jugadores y 5 rondas (60 turnos), ninguna palabra se repite en una partida.
- **La ruleta** toma sus 8 casillas solo del tema elegido y prefiere las palabras que aún no han salido.

## Avatar personalizable (v1.4)
- **Rasgos que se eligen:**
  - sexo;
  - color de piel (6);
  - tipo de cabello (8) y su color (8);
  - tipo de ojos (6) y su color (6);
  - tipo de labios (6);
  - barba (6, solo para hombre);
  - color de fondo (8).
- **Animación y extras:** el avatar está dibujado en SVG y parpadea y se mueve. Tiene un botón 🎲 para crear uno al azar y se recuerda en el celular.

## Novedades v1.5
### Avatar con cuello, hombros y playera
- **Playera** lisa o con rayas (Rayas, Rayitas, Verticales), con **color principal** y **color de rayas** (10 colores cada uno).

### Puntaje
- **10 puntos** por adivinar la palabra del turno. Se cambia en `server.js` con `POINTS_GUESS`. `POINTS_DRAWER` da puntos al dibujante y está en 0.
- **Se acumulan** mientras sigas conectado, aunque se jueguen varias partidas seguidas.
- **Si te desconectas, tus puntos vuelven a 0.**

### Todo editable
- **Cómo editar:** botón ✏️ del lobby, o tocar tu propia ficha en el lobby o en la partida.
- **Qué se puede cambiar:** nombre y avatar completo. Con cuenta, también el **usuario** y la **contraseña**.
- **En la sala:** todos ven el cambio al instante.

### Cuentas
- **Crear cuenta:** al crear tu jugador, abre "💾 Crear cuenta", elige usuario y contraseña, y listo.
- **Volver a entrar:** la próxima vez la app te saluda ("¡Hola, Miguel!") y entras directo con tu nombre y avatar. En otro celular, usa "Inicia sesión".
- **Seguridad:**
  - contraseñas cifradas con scrypt (nunca en texto);
  - sesiones con token;
  - límite de intentos por minuto.
- **Dónde se guardan:** en `data/users.json`, o en la carpeta indicada por la variable `DATA_DIR`.
  - Al publicar gratis en Render, usa una base de datos PostgreSQL gratuita (variable `DATABASE_URL`, ver v1.9.0 y `DESPLIEGUE.md`).
  - Para muchos usuarios conviene migrar a una base de datos.

## Novedades v1.6
- **Lentes en el avatar:**
  - 4 tipos: redondos, cuadrados, aviador y ojo de gato;
  - 10 colores de marco;
  - cristales **transparentes (solo marco)** o de color: oscuros, azules, rosas, verdes, amarillos y morados.
- **Interfaz llamativa:**
  - título "Pictionary" con letras de colores que rebotan;
  - fondo con manchas de color y botones con degradado.
- **Un color por tema:** películas en rojo y dorado, verbos en verde y azul, acciones en naranja y rosa, objetos en azul y morado. Los colores se definen en `words.js` (`colors`).
- **Portada animada:** cada vez que se abre la app aparecen objetos distintos:
  - algo que vuela (avión, cohete, ovni…);
  - algo que rueda (carro, taxi, bici…);
  - una herramienta (martillo, llave…);
  - protagonistas icónicos de películas (dinosaurio, tiburón, león, robot, fantasma…);
  - objetos (pelota, pizza, reloj…).
  Al tocarlos, saltan y suenan.
- **Ícono nuevo** y botón **"📲 Instalar en mi teléfono"**.

## Instalar la app en el teléfono (acceso directo)
1. **Abre la app en el celular:**
   - en la misma red WiFi que tu PC, entra a `http://IP-DE-TU-PC:3000`;
   - o, mejor, abre la dirección pública con `https`, cuando la app esté publicada.
2. **Toca "📲 Instalar en mi teléfono"** en la pantalla de inicio.
   - **Android (Chrome):** se abre el cuadro "Instalar app". Con `http` sin publicar, usa el menú ⋮ → "Agregar a la pantalla principal".
   - **iPhone (Safari):** botón Compartir ⬆️ → "Agregar a inicio" → Agregar.
3. **Listo:** aparece el ícono en tu pantalla de inicio y la app abre a pantalla completa.

Para la instalación completa en Android, y para el micrófono, la app debe abrirse con **https**, es decir, publicada.

## Novedades v1.7: el minuto para adivinar
- **Tiempo fijo:** cada turno dura **1 minuto** (`TURN_SECONDS` en `server.js`). El lobby lo muestra fijo, ya no hay selector.
- **Cuenta regresiva visible:**
  - reloj circular y una **barra de tiempo** sobre el lienzo, que se pone amarilla a los 20 s y roja y parpadeando a los 10 s;
  - "tic" en los últimos 5 segundos y vibración a los 10 y a los 3.
- **Si alguien adivina:** gana **10 puntos**.
- **Si se acaba el tiempo y nadie adivinó:** nadie suma puntos (regla actualizada en v1.8.1).
- **Pistas:** siguen saliendo letras a los 30 s y a los 15 s.

## Novedades v1.8: jugar a distancia
- **Publicar en internet** para que cada quien juegue con sus datos móviles: ver **`DESPLIEGUE.md`**. Incluye `render.yaml` y `Dockerfile`.
- **Preparada para datos móviles:**
  - un corte de señal de menos de **20 s** no hace perder los puntos ni el lugar;
  - al dibujante se le esperan **15 s** antes de cerrar su turno;
  - aviso "📶 Reconectando…" mientras no hay conexión.
- **Tiempo por turno: 1:30.** Hay un cronómetro grande `⏱️ 1:30 → 0:00` sobre el lienzo, visible para todos. Se pone amarillo a los 30 s y rojo a los 10 s.
- **Nuevo tema ⚽ Deportes** con 60 palabras y colores verde y naranja.

## v1.8.1: regla de puntos
- **Solo ganan los que adivinan:** 10 puntos cada uno.
- **El dibujante no suma puntos.**
- **Si se acaba el tiempo (1:30) y nadie adivinó,** nadie suma puntos en ese turno.

## v1.9.0: publicar gratis
- **`render.yaml`** ahora usa el **plan Free** de Render.
- **Cuentas en base de datos:** si existe la variable `DATABASE_URL`, las cuentas se guardan en **PostgreSQL**, por ejemplo **Neon**, que es gratis. Así no se pierden cuando Render se duerme.
  - Sin `DATABASE_URL`, se guardan en `data/users.json`, como antes.
  - Si la base de datos no responde, el juego sigue funcionando y solo se pausan las cuentas.
- **Guía:** `DESPLIEGUE.md` explica el camino 100% gratuito: Render Free + Neon + Metered.

## v1.10.0: salas privadas solo para amigos 🔒
- **Mis amigos:** cada cuenta tiene su lista de amigos y los agrega con su **usuario** (`@laura`).
- **Crear sala privada:** quien tiene cuenta toca **"🔒 Crear sala privada"**. Se genera un código aleatorio de 6 caracteres, por ejemplo `A69FB7`.
- **Quién entra:** **solo el dueño y sus amigos**.
  - Alguien que no es amigo ve "🔒 Esta sala es privada… pídele que te agregue".
  - Los invitados sin cuenta no pueden entrar.
- **Agregar amigos desde el lobby:** el dueño puede hacerlo en el momento, y ya pueden entrar.
- **Salas abiertas:** las salas por código siguen abiertas para cualquiera que tenga el código.
- **Enlaces de invitación:** al abrir uno (`?sala=CODIGO`), la app lleva a esa sala aunque estuvieras en otra.

## v1.10.1: conexión más robusta con la base de datos
- **Reconexión automática:** si la base de datos no responde al arrancar, la app **se reconecta sola** (10 s, 20 s, 40 s… hasta cada 5 min). Mientras tanto se puede jugar como invitado.
- **Dirección limpia:** a la dirección `DATABASE_URL` se le quitan las comillas o espacios pegados por error.
- **Errores claros:** los Logs explican la causa en español, por ejemplo una contraseña incorrecta o una dirección mal copiada.

**App publicada:** https://pictionary-online.onrender.com

## v1.11.0: tiempo para adivinar editable
- **Elegir el tiempo:** en el lobby, el anfitrión elige en **"Tiempo por turno"** entre **0:30, 0:45, 1:00, 1:30 (por defecto), 2:00, 2:30 y 3:00**. Las opciones están en `TIME_OPTIONS`, en `server.js`.
- **Quién lo ve:** los demás jugadores ven el tiempo elegido, pero no pueden cambiarlo. La regla del lobby muestra el tiempo con palabras.
- **Se ajusta solo:** el cronómetro, las pistas (a la mitad y al 25 % del tiempo) y los colores de la barra se adaptan al tiempo elegido.

## v1.12.0: nuevo nombre "Adivina el Garabato"
- **Qué cambia:** el nombre visible pasa a **"Adivina el Garabato"** en la bienvenida, la portada, la pestaña del navegador y el ícono instalado (que muestra "Garabato").
- **Qué se mantiene:** la dirección web, las cuentas, los amigos y las sesiones guardadas no cambian.

## v1.13.0: tres juegos en una app
En el lobby, el anfitrión elige **¿A qué jugamos?**: 🎨 Garabato, ✋ Basta o 🎲 Parchís. Los tres usan las mismas salas (también las privadas), cuentas, avatares, chat de voz y puntos acumulados.

### ✋ Basta / Stop (`games/basta.js`, `public/basta.js`)
- **Categorías:** el anfitrión elige de 3 a 8 entre 14 (Nombre, Apellido, País o ciudad, Animal, Fruta o verdura, Color, Cosa, Comida, Marca, Profesión, Película o serie, Artista, Deporte, Flor o planta). También elige las rondas (3, 5, 7 o 10) y el tiempo máximo por ronda (1 a 3 minutos).
- **La letra:** sale al azar con una animación, sin K, Ñ, Q, W, X, Y ni Z, y no se repite en la partida.
- **¡BASTA!:** quien llena todo puede tocarlo; los demás tienen 3 segundos para terminar. Mientras se escribe solo se ve cuántas categorías lleva cada uno, no las respuestas.
- **Revisión:** todos ven las respuestas y pueden votar 👎 las que no valen; se anulan por mayoría de los demás. Puntos por categoría: 20 si fue el único con respuesta válida, 10 si nadie la repitió y 5 si se repitió. Se ignoran mayúsculas y acentos.

### 🎲 Parchís (`games/parchis.js`, `public/parchis.js`)
- **Jugadores:** de 2 a 6. Con 2 a 4 se usa el tablero clásico; con 5 o 6, un tablero hexagonal con 6 colores. Si hay más personas en la sala, miran la partida.
- **Reglas:** un dado; se sale con 5 (obligatorio); con 6 se tira otra vez y tres 6 seguidos regresan la última ficha a casa. Hay seguros ⭐ y barreras de dos fichas. Comer una ficha da +20 casillas y llegar a la meta +10. La meta requiere tirada exacta.
- **Puntos para la tabla general:** comer +5, ficha en la meta +10, ganar +30.
- **Turnos:** si alguien no juega en 25 s (o se desconecta), la app juega por él. Si solo hay una jugada posible, se mueve sola.

## v1.13.1: en Garabato solo gana el primero
- **Primer acierto:** el primero que escribe la palabra gana 10 puntos y el turno termina en ese momento. El reloj se va a 0 y, tras mostrar la palabra, sigue el siguiente turno.
- **Aciertos tardíos:** quien escribe la palabra después ya no suma puntos.

## v1.14.0: ❓ Trivia (`games/trivia.js`, `games/trivia-data.js`, `public/trivia.js`)
- **Contenido:** 12 temas. Hay 193 preguntas escritas en 10 temas (Geografía, Historia, Ciencia, Deportes, Cine y TV, Música, Cultura general, Animales, Comida y Tecnología), más dos temas con imágenes y emojis:
  - 🚩 **Banderas:** 88 países, con imágenes en `public/flags`, del proyecto flag-icons (licencia MIT). Unas veces se ve la bandera y se elige el país; otras se da el país y se elige entre 4 banderas.
  - 🍿 **Películas con emojis:** 32 películas.
- **Ajustes del anfitrión:** temas (o "Todos"), cantidad de preguntas (10, 15, 20 o 30) y segundos por pregunta (10, 15, 20 o 30).
- **Cómo se juega:** todos responden a la vez y la respuesta correcta solo se envía al revelarla. Correcta: 10 puntos; la más rápida: +5.
- **Agregar preguntas:** se añaden líneas en `games/trivia-data.js`, con el formato `[pregunta, correcta, incorrecta, incorrecta, incorrecta]`.

## v1.15.0: Parchís / Parqués configurable (hasta 10 jugadores)
- **Tablero:** de 2 a 10 jugadores. Hasta 4 se usa el tablero clásico; de 5 a 10, un tablero con un brazo por color (10 colores).
- **Ajustes del anfitrión:**
  - cuántos juegan: todos los de la sala o un número fijo; el resto mira;
  - fichas por jugador: 2, 3 o 4;
  - dados: 1 (Parchís, se sale con 5) o 2 (Parqués, se sale con pares y cada dado mueve una ficha).
- **Menú de reglas (selección múltiple):**
  - repetir con 6 o pares;
  - tres intentos para salir;
  - cualquier par saca todas;
  - seguros;
  - comer en la salida;
  - barreras;
  - premio por comer (+20) y por coronar (+10);
  - llegada exacta;
  - tres seguidos: a la cárcel;
  - tres pares sacan (coronan) una ficha;
  - soplar;
  - robar cielo: con el número exacto desde la entrada de un rival se cae sobre su ficha en su pasillo, se la come y se corona por ese cielo.

## v1.16.0: Basta revisa las respuestas, más palabras en Garabato y mejoras al Parqués
- **✋ Basta: "Solo aceptar respuestas correctas"** (activada por defecto). Cada respuesta se marca ✅ aceptada o ❌ rechazada.
  - **Cómo revisa:** usa un diccionario del español (635 mil palabras, con plurales y conjugaciones), una lista de países y ciudades del mundo (45 mil nombres) y listas propias por categoría (`games/basta-words.js`). Las fuentes y licencias están en `games/data/FUENTES.md`.
  - **Respuestas sin sentido:** se rechazan solas, por ejemplo "Bxx" o "aaaa".
  - **Corrección por votos:** si la app rechazó una palabra válida, la mayoría la rescata con 👍; si aceptó una que no va en esa categoría, la mayoría la anula con 👎.
  - **Categorías libres:** Nombre, Apellido, Marca, Película y Artista solo revisan la letra.
- **🎨 Garabato:**
  - 40 palabras más en cada tema; "Nombres de películas" ahora es "Películas y series".
  - 5 temas nuevos: 🐾 Animales, 🍔 Comida, 👷 Profesiones, 🗺️ Lugares y 🦸 Personajes.
  - En total hay 848 palabras.
- **🎲 Parqués:** con pares y fichas ya en juego, el jugador elige entre tocar la cárcel para sacar fichas o mover cada dado con una ficha distinta. Sin pares, cada dado mueve una ficha distinta, como antes.

## v1.16.1: dos temas nuevos en Garabato
- **🏢 Cosas de la oficina:** 70 palabras, como engrapadora, reloj checador, recibo de nómina o sala de juntas.
- **🎵 Instrumentos musicales:** 70 palabras, como guitarrón, marimba, charango o güiro.

## v1.16.2: regla "Pata de perro" 🐾
- **Qué hace:** con 2 dados, si sale **2 y 1**, en lugar de avanzar una ficha retrocede 3 casillas (el jugador elige cuál).
- **Detalles:** solo retroceden las fichas que están en el circuito y que no quedan antes de su salida. Si al retroceder cae sobre un rival fuera de un seguro, se lo come. Si ninguna ficha puede retroceder, se pierde el turno.
- **Cómo activarla:** está en el menú de reglas y viene activada.

## v1.16.3: Parqués en contra de las manecillas, última ficha y soplar corregido
- **Sentido de juego:** las fichas avanzan en contra de las manecillas del reloj. El tablero se dibuja en espejo.
- **Nueva regla "Última ficha: un solo dado"** (activada): con 2 dados, cuando la última ficha de un jugador va por el pasillo del cielo, usa un solo dado y el otro no se usa.
- **Soplar corregido:** al tirar, la app anota qué fichas podían comer, con cualquiera de los dos dados o con la suma. Si al terminar de usar la tirada no comió, se sopla la ficha que pudo comer y vuelve a la cárcel. Antes solo se revisaba el dado que se usaba y se castigaba a la ficha que se movió.

## v1.16.4: botón 🌬️ Soplar
- **Cómo se sopla:** ya no es automático. Con la regla "Soplar" activada, todos ven el botón **🌬️ ¡Soplar!**. Si alguien pudo comer (con un dado o con la suma) y no lo hizo, cualquier otro jugador puede tocarlo antes de que tire el siguiente.
- **Qué revisa la app:** si es cierto, la ficha que pudo comer vuelve a la cárcel. Si no, responde "No había nada que soplar" y nadie es castigado. Nadie puede soplarse a sí mismo.

## v1.16.5: "un solo dado" automático
- **Cuándo aplica:** con 2 dados, al tirar se revisa si al jugador le queda una sola ficha, esa ficha ya está en el pasillo del cielo y le faltan 6 casillas o menos.
- **Qué hace:** si es así, solo usa un dado y el otro no cuenta (no se suman). Ya no es una opción del menú de reglas.

## v1.16.6: el segundo dado se bloquea 🔒
- **Cuándo:** con 2 dados, en cuanto la última ficha queda a 6 casillas o menos del cielo, aunque sea en medio de la misma tirada.
- **Qué pasa:** el otro dado se bloquea solo. En el historial sale "🔒 … el otro dado se bloquea" y el dado se ve con un candado.

## v1.16.7: banderas en cualquier celular y Basta sin bloqueos
- **❓ Trivia: banderas para cualquier celular.**
  - Las banderas ahora son imágenes PNG (antes SVG) y pesan la mitad.
  - La bandera de la siguiente pregunta se descarga antes.
  - Si una imagen no carga, la app reintenta y, si sigue fallando, muestra la bandera en emoji.
  - El service worker ya no devuelve la portada cuando falla una imagen.
- **✋ Basta: la app ya no bloquea palabras que no conoce.**
  - Si una palabra no está en su diccionario, se acepta igual ✅ con una nota, y la mayoría puede anularla con 👎.
  - Solo se rechazan solas las que no empiezan con la letra y las que no parecen palabra, y estas últimas se pueden rescatar con 👍.
  - Todos los votos se pueden quitar.

## v1.17.0: Basta revisa que la respuesta sea de la categoría
- **Qué revisa:** con "Solo aceptar respuestas correctas", cada respuesta debe ser de su categoría. En Animal un animal, en Color un color, en País un país o ciudad, en Profesión una profesión (también en femenino), y así con frutas y verduras, deportes, flores y plantas y comida.
- **Listas:** están en `games/data/categorias.js`, más 546 colores y 9 mil países y ciudades de más de 50 mil habitantes.
- **Si la app rechaza una que sí vale:** sale ❌ "No parece un animal" y basta un 👍 de otro jugador para aceptarla. Todo tiene reversa: si quita el 👍, vuelve a ❌.
- **Si acepta una que no vale:** la mayoría la anula con 👎.
- **Categorías libres:** Nombre, Apellido, Marca, Película y Artista solo revisan la letra; Cosa revisa que sea una palabra del español.

## v1.18.0: nuevo juego de cartas (hoy ONE) (`games/cartas.js`, `public/cartas.js`)
- **Qué es:** juego de cartas de colores, estilo clásico, para 2 a 10 jugadores con baraja de 108 cartas: números del 0 al 9, ⊘ Salta, ⇄ Reversa, +2, Comodín y Comodín +4. Cada quien ve solo sus cartas.
- **Cómo se juega:** se tira una carta del mismo color o número, o un comodín (y se elige el color). Si no puedes, robas; la carta robada se puede tirar si sirve.
- **📣 ¡Última!:** al quedarte con una carta debes tocarlo. Si se te olvida, cualquiera puede tocar 🚨 ¡Te atrapé! antes de que juegue el siguiente: robas 2 y quien atrapa gana +5.
- **Menú de reglas:** acumular +2 y +4, robar hasta poder jugar, ¡Última! obligatorio y +4 libre.
- **Turnos:** si alguien no juega en 30 s (o se desconecta), la app juega por él.
- **Puntos:** ganar +30.
- **Nombre:** se llama "¡Última!" para no usar la marca registrada "UNO".

## v1.18.1: banderas más rápidas
- **Formato:** WebP de 240×180; las 88 banderas pesan 192 KB (antes 494 KB en PNG). Si un celular no muestra WebP, usa el PNG, y si tampoco carga, el emoji.
- **Precarga:** al elegir Trivia con banderas en el lobby se descargan todas; durante "¡Prepárate!" se precargan las de la partida.
- **Caché:** el servidor las marca para guardarse 30 días y el service worker las sirve desde el celular (caché aparte que no se borra con las actualizaciones).

## v1.19.0: colores en el Parchís, sin repeticiones y el juego ONE
- **🎲 Parchís: cada jugador elige su color.** En el lobby hay 10 colores para todos, también para el anfitrión, y un color ocupado muestra el avatar de su dueño. Quien no elige recibe el primer color libre y el tablero se pinta con los colores elegidos. También se corrigió la lista de jugadores dentro de la partida, que no se veía por un id repetido.
- **No repetir:** cada sala recuerda lo que ya salió, también entre partidas. Las salas privadas lo recuerdan por dueño. Aplica a:
  - las palabras de Garabato por tema;
  - las preguntas de Trivia (cada bandera, en sus dos formas);
  - las letras de Basta.
  
  No se repite nada hasta agotar el tema. La memoria vive en el servidor y se borra si se reinicia.
- **Trivia:** 59 preguntas nuevas, 252 en total.
- **🃏 El juego de cartas ahora se llama ONE.** El botón dice "📣 ¡ONE!".

## v1.19.1: elegir dado y un solo dado al final
- **🎲 Elegir con qué dado mover primero:** con dos dados distintos, toca el que quieras usar. El elegido se marca con ✓ y el otro se ve apagado. Un aviso dice "Mueves primero con el X · toca el otro dado para cambiar".
- **🏁 Un solo dado al final:** si tu última ficha está en el pasillo del cielo a 6 casillas o menos de coronar, se tira y se muestra un solo dado. Si llegas a esa distancia a mitad de jugada, el segundo dado se bloquea.

## v1.19.2: arreglo al elegir el dado
- **🎲 Parchís:** al tocar el otro dado, la app seguía moviendo con el primero cuando el servidor guardaba los dados en otro orden (por ejemplo 6 y 5 contra 5 y 6). Ahora se mueve con el dado que marcaste con ✓.

## v1.19.3: robar cielo arreglado y revisión de reglas
- **🌩️ Robar cielo:** ahora también funciona si tu ficha está parada justo en la entrada del rival, y con la suma de los dos dados (gasta los dos). Antes solo funcionaba pasando por la entrada con un dado.
- **Revisión:** se probó cada regla del Parchís por separado (salir con 5, repetir, comer y premio +20, seguros, barreras, comer en la salida, coronar y premio +10, llegada exacta, tres seguidos, pata de perro, soplar, un solo dado al final, robar cielo). También se simularon 120 partidas completas de 2 a 10 jugadores con reglas al azar, sin errores ni bloqueos.

## v1.19.4: robar cielo con un 5
- **🌩️ Parchís con 1 dado:** si sacas 5 y tienes fichas en la cárcel, antes la app te obligaba a salir aunque el 5 diera exacto para robar el cielo. Ahora eliges: sacar la ficha o robar.

## v1.20.0: dos reglas nuevas en el Parchís
- **🎯 Una ficha: mueve la suma** (activada por defecto). Con 2 dados, si solo tienes una ficha corriendo por el tablero, mueves la suma de los dos dados de corrido. Así no puedes comer con un solo dado; solo comes si la suma cae exacto. Si la suma se pasa del cielo, puedes usar un dado. Con pares y fichas en la cárcel puedes elegir entre sacarlas o mover la suma.
- **🌩️ Comerse al ladrón de cielo** (con "Robar cielo"). Mientras el que robó un cielo no corone, cualquier otro jugador que dé el número exacto para entrar a ese pasillo se lo come. El dueño del pasillo también se lo come si cae exacto sobre él.

## v1.20.1: los pares rompen la barrera
- **🧱 Pares rompen barrera** (activada por defecto, funciona junto con "Barreras"). Con 2 dados, dos fichas juntas no dejan pasar a nadie, salvo al que saca pares: ese puede pasar por encima, pero no caer en la barrera. Aplica también al robar cielo. Los premios de +20 y +10 no rompen barreras.

## v1.21.0: colores para dibujar, temas nuevos y ajustes al Parchís
- **🎨 Garabato con colores:** el botón 🎨 de la barra de dibujo abre 20 colores. Los puntos de grosor muestran el color elegido y todos ven el dibujo a color.
- **Temas nuevos:**
  - 🏷️ **Marcas y logos** (100): ropa, carros, electrodomésticos, tecnología, restaurantes y bebidas.
  - 🏙️ **Ciudades famosas** (75).
  - 🎲 **Aleatorio**: la ruleta mezcla palabras de todos los temas y arriba se muestra de qué tema es la palabra de cada turno.
- **🎲 Parchís:**
  - **Bloqueo:** dos fichas solo bloquean en los seguros y las salidas. En las demás casillas se puede pasar, y si caes encima de dos fichas rivales te las comes.
  - **Pata de perro:** no se puede retroceder pasando por encima de un bloqueo.
  - **Una sola ficha en la cárcel:** con un par sale usando la mitad, y la otra mitad se corre con esa ficha o con otra que esté en juego.
  - **Soplar:** no se puede soplar a quien, con un par, tenía la opción de sacar fichas de la cárcel en lugar de comer.

## v1.22.0: recuperar contraseña, ciudades emblemáticas y menos repeticiones
- **🔑 Recuperar la contraseña** con una pregunta de seguridad:
  - Al crear la cuenta se elige una pregunta y se escribe la respuesta. La respuesta se guarda cifrada y se compara sin mayúsculas ni tildes.
  - En "Iniciar sesión" está el enlace "¿Olvidaste tu contraseña?": escribes tu usuario, respondes tu pregunta y pones una contraseña nueva.
  - Quien tenía cuenta antes ve un aviso para configurar su pregunta en "Editar perfil".
  - Para evitar abusos, se permiten máximo 5 respuestas equivocadas por hora.
- **🛠️ Restablecer contraseñas (administrador):** con la variable `ADMIN_USERS` en Render (tu usuario), aparece un botón para poner una contraseña nueva a un jugador que no tiene pregunta de seguridad.
- **🏙️ Ciudades famosas:** solo 65 ciudades con algo muy conocido para dibujar. El que dibuja ve una pista, por ejemplo "París → 💡 Torre Eiffel".
- **🎲 Aleatorio corregido:** antes, si una palabra estaba en dos temas (por ejemplo "Barbie" en Películas y en Marcas), arriba podía salir el tema equivocado. Ahora primero se sortea el tema y luego una palabra de ese tema.
- **No repetir:** la memoria de palabras, preguntas y letras que ya salieron se guarda en la base de datos. Antes se borraba cada vez que Render dormía el servidor y por eso se repetían.

## v1.23.0: avatares estilo anime, portada sobria y agregar amigos en la partida
- **🧑‍🎨 Avatares estilo anime:** ojos grandes con brillos y delineado, cabello con degradado, mechones en punta y brillo, mejillas sonrojadas, cara con barbilla en punta y bocas pequeñas. Se mantienen las mismas opciones, así que los avatares guardados siguen funcionando.
- **Portada más sobria:** tarjeta oscura con el nombre en letra clásica y la lista de juegos. Se quitaron los dibujos animados que flotaban.
- **➕ Agregar amigos durante la partida:** junto a cada jugador que tiene cuenta aparece ➕, y al tocarlo queda como amigo (🤝). Aparece en el lobby, en la lista de jugadores del Garabato y del Parchís, y en el podio al final de cada juego.

## v1.24.0: avatares más humanos y con más opciones
- **Rostro más humano:** cara con mandíbula (más marcada en hombres), orejas con detalle, nariz con sombra, labios con forma, pliegue del párpado, iris con degradado, piel con volumen y cuello con sombra.
- **Más opciones** (los avatares guardados no cambian):
  - **Piel:** 10 tonos (nuevos: Porcelana, Oliva, Canela y Ébano).
  - **Cabello:** 14 peinados (nuevos: Ondulado, Raya al lado, Coleta, Trenzas, Afro y Hacia atrás) y 14 colores (nuevos: Castaño claro, Rubio platino, Caoba, Gris, Morado y Verde).
  - **Cejas** (opción nueva): Naturales, Gruesas, Finas, Arqueadas y Rectas.
  - **Ojos:** 10 tipos, entre ellos 3 estilo anime (Anime brillantes, Anime y Anime serios) y Rasgados. Hay 8 colores (nuevos: Miel y Violeta).
  - **Barba:** 9 tipos (nuevos: Larga, Patillas, Chivo y Bigote fino).
  - **Lentes ópticos:** 9 tipos (nuevos: Rectangulares, Media montura, Sin montura, Hexagonales y Ovalados), con cristales transparentes o de color.
  - **Labios:** 8 tipos (nuevos: Labios finos y Sonrisa de lado).

## v1.25.0: avatares con estilo de redes sociales
- **Estilo inspirado en los avatares de redes sociales** (sin copiar ningún diseño):
  - cabeza más grande en proporción al cuerpo;
  - ojos más abiertos, con dos brillos, anillo oscuro en el iris y pestañas finas y curvas en las mujeres;
  - sombras suaves con efecto 3D en los lados de la cara, debajo de la barbilla, alrededor de los ojos, al costado de la nariz y debajo del labio;
  - brillos en los pómulos, la frente, la punta de la nariz, los labios y el cabello;
  - rubor difuminado, cuello con sombra y playera con volumen.

## v1.26.0: forma de cara, gorras, accesorios y más estilos
- **Forma de la cara** (en "Sexo y piel"): Normal, Ovalada, Cuadrada, Redonda, Alargada y Corazón.
- **Pestaña nueva 🧢 Accesorios:**
  - **Gorras y sombreros:** Gorra, Gorra al revés, Gorro de lana con pompón, Sombrero, Boina, Sombrero vueltiao, Bandana y Diadema. Tienen 10 colores.
  - **Accesorios:** Aretes pequeños, Argollas, Perlas, Aretes largos, Piercing en la nariz, Audífonos y Collar.
- **Cabello:** 20 peinados (nuevos: Pixie, Rastas, Copete, Dos moños, Rapado a los lados y Media melena) y 20 colores (nuevos: Rojo fuego, Turquesa, Lila, Miel, Negro azulado y Blanco).
- **Barba:** 13 tipos (nuevos: Corta, Herradura, Imperial y Mosca).
- **Lentes:** 13 tipos (nuevos: Grandes, De lectura, Deportivos y Corazón).
- Los avatares guardados no cambian. Las mujeres conservan sus aretes pequeños, que ahora se pueden quitar o cambiar.

## v1.27.0: Naturaleza y clima en lugar de Instrumentos musicales
- **Garabato:** se quitó el tema 🎵 Instrumentos musicales. En su lugar está **🌋 Naturaleza y clima**, con 80 palabras como arcoíris, tornado, aurora boreal, eclipse, iceberg, girasol o copo de nieve. Ninguna se repite con otros temas.

## v1.27.1: Partes del cuerpo
- **Garabato:** el tema 🌋 Naturaleza y clima se cambió por **🫀 Partes del cuerpo**, con 70 palabras: de ojo, codo u ombligo a esqueleto, huella digital o columna vertebral. Ninguna se repite con otros temas.

## v1.28.0: pata de perro repartida, desde la salida y coronando
- **🐾 Pata de perro repartida** (regla nueva, activada por defecto): con 2 y 1 se retrocede 2 con una ficha y 1 con otra, o los 3 con la misma ficha. Se toca el dado y luego la ficha.
- **Desde la salida también se retrocede:** la ficha queda hasta 4 casillas detrás de su salida y desde ahí avanza normal.
- **☁️ Coronar con la pata de perro:** si una ficha que está detrás de su salida retrocede exacto hasta la entrada de su propio cielo (5 casillas antes de la salida), corona.

## v1.28.1: coronar con varias patas de perro
- **☁️ Pata de perro:** una ficha que retrocede desde su salida puede llegar a su cielo en una o varias patas de perro. Entre una y otra se queda detrás de la salida. Corona aunque el número se pase de la entrada de su cielo. Coronar es una opción: el jugador puede hacer otra jugada.

## v1.29.0: ONE, sumar +2 y +4
- **🃏 Regla nueva "Sumar +2 y +4 sin importar el color"** (activada por defecto). Los +2 y +4 se acumulan mezclados y de cualquier color: un +2 encima de un +4, un +4 encima de un +2 o un +2 verde encima de un +2 azul. El siguiente jugador responde con otro o roba la suma.

## v1.30.0: Garabato sin palabras adelantadas y con 10 s antes de responder
- **Menos repeticiones:** la ruleta llenaba sus casillas de relleno con palabras que aún no habían salido. Así el dibujante conocía de antemano palabras que después le tocaba adivinar y respondía sin esperar el dibujo. Ahora el relleno usa primero palabras que ya salieron. Las que se vieron como relleno quedan al final de la fila para salir como palabra del turno.
- **⏳ Regla nueva "Responder solo después de 10 segundos"** (activada por defecto; el anfitrión la puede apagar en el lobby). Al empezar el dibujo, el teclado de quien adivina queda bloqueado 10 s con cuenta regresiva. El servidor también rechaza respuestas antes de tiempo.
- **🎲 Aleatorio:** cada turno sale de un tema distinto, sin repetir tema hasta pasar por todos. En la ruleta aparece una palabra de cada tema.

## v1.30.1: el juego se llama Parchís
- En la portada, en el lobby, dentro del juego y en los mensajes de ganador ahora dice **Parchís**, también cuando se juega con 2 dados. Antes decía "Parqués".

## v1.31.0: imagen de inicio nueva
- **Nuevo logo e ícono de la app:** un cuadro oscuro con los juegos en cuatro cuadros: 🎨 Garabato (lápiz y trazo), 🎲 Parchís (tablero), 🃏 ONE (cartas) y ❓ Trivia. Reemplaza la carita con el lápiz en la pantalla de carga, el ícono del celular y la pestaña del navegador.

## v1.31.1: el logo con los 5 juegos
- Al logo de los cuatro cuadros se le agregó en el centro un círculo amarillo con la mano de ✋ **Basta**. Así aparecen los 5 juegos.

## v1.31.2: el ícono instalado se actualiza solo
- Las direcciones de los íconos llevan una marca de versión. Así el celular detecta el logo nuevo y cambia el ícono de la app instalada sin tener que reinstalarla.
- La barra superior y la pantalla de carga de la app instalada usan el tono oscuro del logo.

## v1.32.0: colores a la vista en Garabato
- **🎨 Colores con un solo toque:** los 20 colores quedan siempre visibles en dos filas encima de las herramientas de dibujo, con los fuertes arriba y los claros abajo. Antes había que abrir una ventana con el botón 🎨. El color elegido se marca con un aro y los puntos de grosor se pintan de ese color.

## v1.32.1: botón arcoíris
- **🌈 Botón arcoíris** en la barra de dibujo: muestra u oculta las dos filas de colores, para tener más espacio al dibujar. En el centro del botón se ve el color con el que estás dibujando. El celular recuerda si los dejaste visibles u ocultos.

## v1.33.0: primero sacar de la cárcel
- **🔓 Regla nueva "Primero sacar de la cárcel"** (activada por defecto): si con el mismo número (los pares, o el 5 con un dado) puedes sacar fichas de la cárcel o comerte a alguien, es obligatorio sacar las fichas y nadie te puede soplar por no comer. Si no hay a quién comer, se juega como siempre. Con un dado, el 5 ya no ofrece robar el cielo en lugar de salir.

## v1.33.1: ONE cambia los puestos en cada partida
- **🔀 ONE:** en cada partida se mezcla el orden de los jugadores y quién empieza, sin repetir el orden de la partida anterior. Con 2 jugadores se turnan para empezar. Al comenzar, el chat muestra el orden, por ejemplo "Ana → Pedro → Miguel → Laura".

## v1.34.0: Basta con todas las letras
- **🔤 Basta / Stop:** ahora salen las 27 letras del abecedario. Antes no salían K, Ñ, Q, W, X, Y ni Z. No se repite ninguna letra hasta que hayan salido todas. Con la Ñ, la respuesta tiene que empezar con Ñ (por ejemplo "Ñandú").

## v1.35.0: 🎄 Navidad
- **Diseño navideño automático** del 1 de diciembre al 6 de enero. Se puede forzar con `?navidad=1` o quitar con `?navidad=0` en la dirección.
  - **Portada:** guirnalda de luces que titilan, nieve que cae, gorro de Papá Noel sobre la "G" y el letrero "Feliz Navidad".
  - **Tablero de Parchís:**
    - borde de bastón de caramelo, copos de nieve y seguros con estrella;
    - en cada cárcel una corona con moño y una figura distinta: muñeco de nieve, jengibre, Papá Noel, reno, duende, Mamá Noel, campanas, media, bastón y regalo (hasta 10 jugadores);
    - en el centro, Papá Noel en su trineo con los renos en un cielo nocturno.
- **Elegir ficha** (todo el año): en el lobby del Parchís cada jugador elige la forma de su ficha: clásica, bola de árbol, regalo, gorro, arbolito, copo de nieve, bastón o media. Va en el color del jugador. En Navidad viene marcado el arbolito y el resto del año la clásica.

## v1.35.1: 🎆 fuegos artificiales al ganar el Parchís
- Cuando alguien gana el Parchís, la pantalla se oscurece y durante unos 5 segundos se lanzan cohetes que explotan en chispas de colores, sobre todo del color del ganador, con un sonido de explosión. Después aparece el podio. Si el celular tiene activado "reducir movimiento", no se muestran.

## v1.35.2: fuegos artificiales sobre el tablero, de muchos colores
- Los fuegos artificiales salen **sobre el tablero del Parchís** cuando el ganador corona su última ficha. Si alguien gana porque los demás salieron, no salen.
- **Varios colores:** cada cohete es de un color, y las explosiones son de uno, de dos o de muchos colores mezclados.
- La celebración dura 6,5 segundos antes de mostrar el podio.

## v1.35.3: pata de perro hasta la entrada del cielo
- **🐾 Pata de perro:** una ficha que retrocede desde su salida ya no corona de una vez al llegar a su cielo. Llega a la **entrada de su cielo** (5 casillas antes de la salida), o más atrás si el número se pasa, y desde ahí **sigue normal**: entra por su pasillo y corona con el número exacto.

## v1.36.0: 🁫 Dominó y nieve en el Parchís
- **Juego nuevo: Dominó** (2 a 4 jugadores, doble seis, 7 fichas cada uno).
  - **Cómo se juega:** en tu turno tocas una ficha que coincida con una de las dos puntas de la mesa. Si sirve en las dos, eliges en cuál ponerla. Si no tienes ficha, robas del pozo o pasas.
  - **Quién gana la mano:** quien se queda sin fichas (¡Dominó!). Si nadie puede jugar (tranque), gana quien tenga menos puntos en la mano. El ganador suma los puntos de las fichas de los rivales, y al final de cada mano se muestran las fichas que le quedaron a cada uno.
  - **Opciones en el lobby:** número de jugadores; jugar a una sola mano o a 50, 100, 150 o 200 puntos; **en parejas** con 4 jugadores (los que quedan enfrente); y robar del pozo.
  - **Quién empieza:** en la primera mano, quien tenga el doble más alto; en las demás, quien ganó la anterior. Los puestos se mezclan en cada partida.
- **❄️ Nieve en el Parchís:** en temporada navideña caen copos de nieve sobre la pantalla mientras se juega.

## v1.36.1: Dominó, robar una sola vez
- **☝️ Regla nueva "Robar una sola vez"** (activada por defecto, en el lobby): si no tienes ficha que sirva, robas una del pozo. Si esa tampoco sirve, pasas automáticamente. Sin la regla se sigue robando hasta encontrar una que sirva.
- El tranque solo cuenta cuando todos pasan y ya no queda pozo.

## v1.37.0: 🀄 Rummi
- **Juego nuevo: Rummi** (Rummikub), de 2 a 4 jugadores. Son 106 fichas: del 1 al 13 en 4 colores, dos de cada una, y 2 comodines. Cada jugador recibe 14.
  - Se bajan **escaleras** (números seguidos del mismo color) o **grupos** (el mismo número en colores distintos) de 3 o más fichas.
  - **Cómo se juega en la pantalla:** tocas una ficha y luego el grupo donde la quieres poner, o "➕ Grupo nuevo". Cada grupo muestra si está bien armado (✅ con su valor, o ❌). "↺ Deshacer" deja la mesa como estaba al empezar el turno, y "↩️ A mi mano" devuelve una ficha que bajaste en ese turno.
  - **Primera bajada:** puede exigir 30 puntos (opción del lobby) y solo con fichas propias. Después se puede **reacomodar toda la mesa**, siempre que al terminar todo quede bien armado. El servidor lo revisa.
  - Si no bajas nada, robas una ficha y pasas. Hay un tiempo por turno de 1, 2 o 3 minutos; si se acaba, la app roba por ti.
  - Gana quien se queda sin fichas y suma los puntos que les quedaron a los demás (el comodín vale 30). Si se acaba el pozo y nadie puede bajar, gana quien tenga menos puntos.


## 😀 Emojis en las partidas (v1.39.0)

Dentro de una sala (sala de espera y todos los juegos) hay un botón redondo 😀 abajo a la derecha. Al tocarlo se abren 16 emojis; el que elijas sube flotando en la pantalla de todos los jugadores, con tu nombre. Para que no se llene la pantalla, cada persona puede enviar uno cada 0,7 segundos.

## ✋ Más categorías en Stop (v1.40.0)

12 categorías nuevas para escoger en la sala (hasta 8 por partida): Parte del cuerpo, Ropa o calzado, Transporte, Bebida, Postre o dulce, Instrumento musical, Cosa de la casa, Persona famosa, Personaje o superhéroe, Equipo de fútbol, Canción y Apodo. Las siete primeras tienen lista de palabras para aprobar solas las respuestas correctas; las demás se deciden con los votos de los jugadores.

**v1.40.1:** se quitaron Persona famosa, Bebida, Apodo, Flor o planta, Ropa o calzado, Postre o dulce e Instrumento musical. "Artista o cantante" se separó en **Cantante** y **Actor o actriz**, y "Personaje o superhéroe" ahora es solo **Superhéroe**.

**v1.40.2:** el botón 😀 ahora tiene 52 emojis (entre ellos el reloj ⏰ para apurar y el puño 👊).

## 🀄 Mesa del Rummi completa y app en horizontal (v1.41.0)

- **Rummi:** los grupos de la mesa se acomodan uno al lado del otro, como en el juego de verdad, y la mesa siempre se ve completa: entre más fichas hay, más pequeñas se ponen, en vez de tener que desplazarse.
- **Vertical y horizontal:** la app ya no se queda fija en vertical. Al girar el celular, Parchís, Rummi, Dominó y ONE ponen el tablero o la mesa a la izquierda y el turno, los botones y tus fichas a la derecha.

**v1.41.1:** en horizontal, en el Rummi tus fichas quedan debajo de la mesa (ya no tapan el tablero) y el turno y los botones a la derecha.


**v1.42.1 (Rummi):** si se acaba el tiempo del turno con una jugada bien armada, la app la envía sola en vez de hacerte robar (antes se perdía la bajada). Si el servidor rechaza una jugada, el motivo queda escrito arriba de tus fichas.

**v1.42.2 (Rummi):** ahora se pueden tocar **varias fichas de tu mano** a la vez y luego «➕ Grupo nuevo»: quedan todas juntas en el mismo grupo (antes cada ficha quedaba en un grupo aparte y no dejaba bajar).

**v1.43.0:** se quitaron las monedas y las apuestas.

**v1.43.1:** nuevo gorro para el avatar: 🎅 **Gorro navideño** (rojo con borde blanco y pompón).

**v1.43.2 (Rummi):** las fichas naranjas ahora son **verdes**, para diferenciarlas mejor de las rojas.

**v1.44.0 (Parchís en 3D):** tablero inclinado con borde de madera, dados en forma de cubo que ruedan, fichas con volumen y sombra que saltan casilla por casilla.

**v1.45.0 (3D):** Dominó, Rummi y ONE con mesa inclinada, fichas y cartas con grosor y animación de volteo.

**v1.46.0 (efectos):** sonidos de dados, fichas, reparto y aplausos; vibración al ser comido; confeti, copa y fuegos al ganar; explosión al comer en Parchís; reparto animado; letreros de jugadas; avatares que celebran; temporadas (Navidad, Año Nuevo, Halloween).

**v1.47.0 (avatares):** estilo de película animada 3D: cabeza y ojos más grandes, brillo en los ojos, luz suave en la piel y mejillas.

**v1.48.0 (personajes 3D):** los avatares ahora son una galería de 24 personajes 3D (imágenes generadas con IA, originales).

**v1.49.0 (hinchas):** gorra, gorro, sombrero y pasamontañas del Deportivo Cali (verde y blanco, iniciales DC, sin escudos). Cada jugador decide si lo usa.

**v1.50.0 (portada):** presentación animada en 3D y portada ilustrada estilo videojuego.

**v1.51.0 (presentaciones):** al escoger un juego se abre una pantalla en 3D con su título y ambiente propio.

**v1.52.0 (ropa y Nacional):** los 24 personajes visten ropa normal (camisetas, camisas, esqueletos y blusas). Accesorios del Atlético Nacional: gorra, gorro, sombrero y pasamontañas (verde y blanco, iniciales AN, sin escudos). Los del Cali quedan ocultos hasta rehacerlos con la ropa nueva.
