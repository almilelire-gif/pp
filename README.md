# Liga Hierba Alta

La web de los torneos Pokémon de la pandilla. Tiene:

- la clasificación de la liga, jornada a jornada;
- el historial completo de combates;
- las crónicas y los anuncios que publica cualquiera del grupo;
- la ficha de cada entrenador.

Todo va con paisajes pixel art que se generan solos y una Game Boy en la portada. En la consola aparecen el líder de la liga y su Pokémon, como en los juegos.

El torneo en marcha es la **Copa Fundadores**, una liga de todos contra todos:

- Cada jornada, todos combaten contra todos.
- Cada combate son 3 partidas, y cada partida ganada vale 1 punto.
- Si hay empate a puntos, decide la diferencia de partidas y, después, el enfrentamiento directo.

Las jornadas 1 a 3 se cargaron como un resumen de la tabla. Desde la 4 se apunta cada combate.

La web funciona en dos modos:

- **Modo demo.** Sin configurar nada. Usa datos de ejemplo y guarda lo que hagas en tu navegador (`localStorage`). Sirve para probarlo todo en un minuto.
- **Modo Firebase.** Con las variables de tu proyecto:
  - Firestore guarda los datos.
  - Authentication gestiona el acceso con Google.
  - Hosting sirve la web.

La web elige el modo sola al arrancar. En modo demo no descarga ni un byte del SDK de Firebase.

---

## Puesta en marcha del proyecto real (resumen)

Si el proyecto de Firebase ya está creado y enlazado (`.env.local` y `.firebaserc` en tu PC), lo que queda es esto:

```bash
git pull
npm install

# 1. Subir la web, las reglas y los índices
npm run deploy

# 2. Entra en la web con Google. En "Apuntar jornada" verás tu UID: cópialo.

# 3. Cargar los cinco entrenadores y la Copa Fundadores, y hacerte admin
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json \
ADMIN_UID=<tu-uid> ADMIN_NAME="Mile" ADMIN_PLAYER=p-mile \
npm run seed:real

# 4. Borra service-account.json (o sácalo del proyecto)
```

Para lo anterior necesitas dos cosas:

- **Activar Google** en Authentication → Método de acceso.
- **La clave de la cuenta de servicio** (`service-account.json`). Se descarga en Configuración del proyecto → Cuentas de servicio → Generar nueva clave privada. Solo hace falta para el paso 3.

A partir de ahí, el resto del grupo entra con Google y pide acceso desde la propia web. Tú lo apruebas en **Administración**.

---

## Arrancar en local

Necesitas Node 20.12 o superior.

```bash
npm install
npm run dev          # http://localhost:5173 (modo demo si no hay .env.local)
```

En modo demo, entra desde **Entrar** eligiendo cualquiera de los entrenadores de ejemplo: todos son administradores. Para empezar de cero, usa **Restablecer datos de ejemplo**, en el pie de página.

| Comando | Qué hace |
| --- | --- |
| `npm run build` | Comprueba tipos y genera `dist/` |
| `npm run preview` | Sirve `dist/` para probar la versión de producción |
| `npm test` | Pruebas unitarias: clasificación, jornadas, mapa del torneo, filtros, equipos de Showdown, sopa de letras |
| `npm run test:e2e` | Pruebas de extremo a extremo con Playwright, en escritorio y móvil. Siempre en modo demo |
| `npm run emulators` | Emuladores de Auth y Firestore (necesita Java 11 o superior) |
| `npm run dev:emu` | La web contra los emuladores |
| `npm run seed:emu` / `npm run seed:real:emu` | Carga en los emuladores los datos de ejemplo o los reales |
| `npm run test:rules` | Comprueba las reglas de seguridad contra los emuladores en marcha |
| `npm run test:rules:ci` | Igual, pero arranca y apaga los emuladores solo |
| `npm run seed:real` | Carga los datos reales en tu proyecto (no pisa nada que ya exista salvo con `-- --force`) |
| `npm run seed` | Carga los datos de ejemplo en tu proyecto |
| `npm run deploy` | Compila y despliega Hosting, reglas e índices |

La primera vez que lances `npm run test:e2e` en tu PC, instala el navegador con `npx playwright install chromium`.

### Integración continua

`.github/workflows/ci.yml` se ejecuta en cada push y en cada pull request, y lanza:

- el build y los tipos;
- las pruebas unitarias;
- las reglas contra el emulador;
- las pruebas de extremo a extremo.

No usa secretos ni toca el proyecto real.

---

## Qué hay en la web

| Ruta | Para qué |
| --- | --- |
| `/` | Portada: la Game Boy con el líder, el estado de la liga (mapa de jornadas, tabla y últimos combates), novedades e historia |
| `/jornada` | **Apuntar la jornada entera** de una vez (miembros) |
| `/combates` | Historial con búsqueda, filtros, orden y detalle. Desde aquí se corrige o se borra un combate |
| `/clasificacion` | Tabla por torneo o histórica, con su evolución, el cara a cara y los botones de compartir |
| `/entrenadores` y `/entrenadores/:id` | Ficha de cada uno: sprite, números, rivales, combates y Pokémon más usados |
| `/torneos` y `/torneos/:id` | Ediciones con su formato, sus reglas y su campeón |
| `/novedades` y `/publicar` | Crónicas y anuncios: crear, editar, archivar y borrar |
| `/admin` | Solicitudes de acceso, miembros, torneos y entrenadores (solo admins) |

---

## Arquitectura

```
src/
  config/league.ts        nombre de la liga
  data/
    types.ts              modelo de dominio (Player, Tournament, Match, Post, Member, AccessRequest)
    fundadores.ts         los cinco entrenadores reales y la Copa Fundadores tras la jornada 3
    standings.ts          clasificación calculada a partir de los combates (y del resumen arrastrado)
    jornada.ts            emparejamientos de la jornada, marcadores válidos, jornada siguiente
    profile.ts            números de la ficha de un entrenador
    matchFilters.ts       búsqueda, filtros y orden (sincronizados con la URL)
    seed.ts               datos de ejemplo deterministas del modo demo
    repo/types.ts         contrato LeagueRepository + AuthGateway
    repo/firestoreRepo.ts implementación con Firestore y Google Auth
    repo/demoRepo.ts      implementación en memoria + localStorage
    LeagueProvider.tsx    suscripciones en tiempo real y estado compartido
  lib/showdown.ts         lee equipos pegados desde Pokémon Showdown
  features/               páginas: home, matches, standings, players, tournaments, posts, admin, auth
  components/
    pixel/                paisajes procedurales, sprites Game Boy (sprites.ts, PixelSprite, GbStage)
    graph/                mapa del torneo: jornadas o cuadro, formato y temporada
    ui/                   diálogos, pestañas, toasts, estados vacío/carga/error
  motion/                 revelado al hacer scroll, parallax, View Transitions
  styles/                 tokens, base y estilos por zona
scripts/
  seed.ts                 siembra Firestore con firebase-admin (datos reales, de ejemplo o solo el admin)
  check-rules.ts          prueba las reglas con el SDK web contra los emuladores
e2e/                      pruebas de Playwright
```

Decisiones importantes:

- **Los componentes nunca hablan con Firestore.** Usan `useLeague()`. Firestore y el modo demo cumplen el mismo contrato (`LeagueRepository`), así que cambiar de backend no toca la interfaz.
- **La clasificación no se guarda: se calcula** a partir de `matches`, más el resumen arrastrado del torneo si lo tiene. Cada torneo elige su sistema:
  - `partidas`: 1 punto por partida ganada, como la Copa Fundadores.
  - `victorias`: 3 puntos por combate ganado.

  Si hay empate, manda la diferencia de partidas y luego el enfrentamiento directo. La tabla de cualquier jornada pasada sale igual: basta con quitar las jornadas posteriores.
- **Tiempo real.** Todo son suscripciones `onSnapshot`. Si alguien apunta la jornada, la tabla, la Game Boy y las fichas cambian en todas las pantallas abiertas.
- **Filtros en la URL.** `/combates?jugador=p-andres&resultado=victorias` o `/clasificacion?jornada=4` se pueden compartir por el grupo.

### Modelo de datos en Firestore

| Colección | Documento | Campos principales |
| --- | --- | --- |
| `players/{playerId}` | Entrenador | `name`, `nickname`, `color`, `favoritePokemon`, `motto` |
| `tournaments/{id}` | Edición | `name`, `edition`, `season`, `format`, `status` (`upcoming`/`live`/`finished`), `scoring` (`partidas`/`victorias`), `gamesPerMatch`, `knockout`, `playerIds[]`, `carryOver` (resumen de jornadas anteriores: `label`, `matchdays`, `rows[]`), `startDate`, `endDate`, `winnerId`, `nextMatchAt`, `nextMatchLabel`, `rules[]`, `biome` |
| `matches/{id}` | Combate | `tournamentId`, `stage` (`grupo`/`eliminatoria`), `round`, `matchday`, `playedAt`, `playerAId`, `playerBId`, `scoreA`, `scoreB`, `winnerId`, `format`, `teamA[]`, `teamB[]`, `notes`, `replayUrl`, `createdBy` |
| `posts/{id}` | Novedad | `title`, `excerpt`, `body` (markdown sencillo), `category`, `status` (`published`/`draft`/`archived`), `pinned`, `tournamentId`, `matchId`, `authorUid`, `authorName`, fechas |
| `members/{uid}` | Quién puede escribir | `displayName`, `playerId`, `role` (`admin`/`editor`) |
| `accessRequests/{uid}` | Solicitud de acceso | `displayName`, `playerId`, `message`, `createdAt` |

Las fechas son `Timestamp`. Las de creación y actualización las pone el servidor, y las reglas rechazan cualquier fecha inventada por el cliente.

### Permisos (`firestore.rules`)

- Cualquiera, sin cuenta, lee entrenadores, torneos, combates y novedades **publicadas**.
- Un miembro es quien tiene documento en `members/{uid}`. Los miembros pueden:
  - apuntar jornadas y combates;
  - corregir resultados;
  - borrar los combates que apuntaron ellos;
  - publicar novedades.
- Cada miembro edita de su ficha solo el apodo, el Pokémon favorito y el lema.
- Quien entra con Google sin ser miembro puede enviar **una** solicitud de acceso a su nombre. Solo los admins las ven.
- Los admins gestionan miembros, solicitudes, entrenadores y torneos, y pueden borrar cualquier cosa.
- Las reglas validan los datos:
  - que el torneo exista y, si puntúa por partidas, que el marcador sume las partidas de un combate (3: 2-1, 3-0…);
  - que el ganador cuadre con el marcador;
  - que la repetición sea un enlace `https`;
  - que nadie escriba en nombre de otro.

`npm run test:rules` lo comprueba caso a caso.

### Por qué no hay secretos en el repositorio

Los valores `VITE_FIREBASE_*` identifican tu app web, pero no son secretos: acaban en el JavaScript que descarga cualquier visitante, y así funciona Firebase. Lo que protege los datos son las reglas y la lista `members`. Aun así, `.env.local` y `.firebaserc` están en `.gitignore`.

`.env.emulators` sí está en el repositorio, a propósito: solo apunta al proyecto local `demo-hierba-alta` de los emuladores.

Lo que **sí** es secreto es la clave de la cuenta de servicio (`service-account*.json`). Solo sirve para los scripts de carga, está ignorada en git y no debe compartirse nunca. Bórrala cuando termines.

---

## Configurar Firebase desde cero

### 1. Crear el proyecto

1. En [console.firebase.google.com](https://console.firebase.google.com), crea un proyecto.
2. **Firestore Database** → Crear base de datos en modo producción, en una región europea (por ejemplo `eur3`).
3. **Authentication** → Método de acceso → activa **Google**.
4. **Configuración del proyecto** → Tus apps → añade una **app web** y copia su configuración.

### 2. Variables de entorno

```bash
cp .env.example .env.local     # y rellena los VITE_FIREBASE_* de la app web
cp .firebaserc.example .firebaserc   # y pon el id de tu proyecto
npx firebase-tools@14 login
```

Si quieres forzar el modo demo aunque haya credenciales, usa `VITE_DATA_MODE=demo`.

### 3. Desplegar

```bash
npm run deploy
```

Compila y despliega Hosting junto con las reglas y los índices. `firebase.json` ya incluye:

- la reescritura SPA, para que `/combates?jugador=...` funcione al recargar;
- caché larga para `/assets/**`;
- `no-cache` en `index.html`;
- cabeceras de seguridad básicas.

El índice compuesto de `posts` tarda un par de minutos en construirse.

Si usas un dominio propio, añádelo en Authentication → Configuración → **Dominios autorizados**.

### 4. Datos y primer admin

La primera persona no puede darse de alta sola, porque las reglas solo dejan a los admins tocar `members`. Por eso se hace una vez con la cuenta de servicio:

1. Abre la web y entra con Google. Como aún no eres miembro, verás tu UID en cualquier página de miembros (por ejemplo **Apuntar jornada**), dentro de "Si la administración te pide tu identificador".
2. Descarga la clave de la cuenta de servicio como `service-account.json` en la raíz del proyecto.
3. Ejecuta `seed:real` con `ADMIN_UID`, como en el resumen de arriba.

Opciones de `seed:real`:

- Sin `ADMIN_UID`, solo carga los datos.
- Si ya existen los documentos, no los pisa salvo con `-- --force`.
- Con `npm run seed -- --only-admin` solo crea el admin, sin tocar los datos.

### 5. Dar acceso al resto

Cada amigo entra con Google y rellena **Pedir acceso**, eligiendo qué entrenador es. Tú lo ves en **Administración → Solicitudes**: eliges su entrenador y su permiso (editor o admin) y lo apruebas. Entra al momento, sin recargar.

En **Administración** también puedes:

- cambiar el permiso de alguien o quitarle el acceso (nunca puede quedarse la liga sin admins);
- crear, editar y **cerrar** torneos: al cerrar se elige el campeón, que por defecto es el líder;
- dar de alta o editar entrenadores.

### Trabajar con emuladores (sin tocar la nube)

```bash
npm run emulators            # terminal 1: Auth :9099, Firestore :8080, panel en :4000
npm run seed:real:emu        # terminal 2: los datos reales (o seed:emu para los de ejemplo)
npm run dev:emu              # la web contra los emuladores
npm run test:rules           # opcional: prueba las reglas
```

Para escribir desde la web en los emuladores, entra con Google (el emulador muestra un selector de cuentas falso), copia tu UID y date de alta:

```bash
ADMIN_UID=<uid> npm run seed:emu -- --only-admin
```

---

## Publicar desde GitHub (también desde el móvil)

El flujo `.github/workflows/deploy.yml` publica la web y las reglas de Firestore cada vez que llegan cambios a la rama principal. También se puede lanzar a mano: pestaña **Actions** → **Publicar la web** → **Run workflow**. Necesita una sola cosa: la clave de una cuenta de servicio guardada como secreto del repositorio. Mientras no esté, el flujo no hace nada.

1. En la consola de Firebase: **Configuración del proyecto** → **Cuentas de servicio** → **Generar nueva clave privada**. Se descarga un archivo `.json`. Apunta el correo de la cuenta (`firebase-adminsdk-…@….iam.gserviceaccount.com`).
2. En Google Cloud, **IAM** del mismo proyecto: **Otorgar acceso**, pega ese correo y dale el rol **Administrador de Firebase**.
3. En GitHub, en el repositorio: **Settings** → **Secrets and variables** → **Actions** → **New repository secret**. De nombre, `FIREBASE_SERVICE_ACCOUNT`; de valor, el contenido entero del `.json`.
4. Borra el `.json` del dispositivo.

La configuración pública de la app web se pide a Firebase durante la publicación, así que no hace falta copiarla. Si el proyecto tiene varias apps web, guarda el id de la buena en la variable de repositorio `FIREBASE_WEB_APP_ID`. La clave solo la usa este flujo: GitHub no la enseña en los registros, y las pull requests que vengan de forks no pueden leerla.

---

## Cómo probarlo

Todo funciona igual en modo demo que con Firebase.

### Apuntar una jornada

1. **Apuntar jornada**, en la cabecera.
2. La web propone la jornada siguiente con todos los emparejamientos. Si alguien falta, quítalo en "Quién juega".
3. En cada emparejamiento, toca el marcador (2-1, 3-0…). Solo se ofrecen marcadores válidos para el torneo.
4. Opcional: en "Detalles" se pegan los equipos tal cual salen de Showdown, el enlace a la repetición y una nota.
5. Mientras apuntas, a la derecha (abajo en el móvil) ves cómo quedará la tabla.
6. **Guardar**. Si faltan combates, te pregunta si quieres guardar los que hay. Al volver, la jornada sigue donde la dejaste. El borrador se guarda en el navegador por si cierras la pestaña.

Para un combate suelto, o para corregir o borrar uno, usa **Combates** y abre el combate.

### Clasificación y compartir

- **Ver tras la jornada** enseña la tabla de cualquier jornada pasada, con flechas de cuánto ha subido o bajado cada uno.
- **Cómo ha ido cambiando** muestra los puntos acumulados por jornada, con su tabla de datos.
- **Cara a cara** muestra las partidas ganadas y perdidas de cada uno contra cada uno.
- **Compartir la tabla como imagen** genera una imagen de 1080×1350, lista para el grupo. En el móvil abre el menú de compartir; en el ordenador la descarga.
- **Copiar resumen para el grupo** copia un texto con formato de WhatsApp.

### Fichas de entrenador

En **Entrenadores**, cada ficha tiene su escena de Game Boy, sus números, su balance contra cada rival, sus últimos combates y los Pokémon que más saca. Cada uno puede editar su apodo, su Pokémon favorito y su lema.

En su ficha, y solo ahí, cada entrenador del grupo tiene una animación propia y un bocadillo con su lema. Las animaciones y las frases de serie están en `src/components/pixel/profileFx.ts`; los fotogramas extra, en `TRAINER_FRAMES` de `sprites.ts`. Si alguien escribe un lema en «Editar mi ficha», sale ese en lugar de la frase de serie. Con «reducir movimiento» activado, el sprite se queda quieto.

### Pokémon salvajes

En los paisajes de las cabeceras, la portada y la página del torneo viven Pokémon salvajes:
- **Pradera:** Pidgey, Caterpie, Oddish, Rattata, Butterfree y Bulbasaur.
- **Costa:** Magikarp, Krabby, Psyduck, Wingull y Staryu.
- **Nieve:** Snorunt, Swinub, Spheal, Delibird y Sneasel.
- **Volcán:** Charmander, Slugma, Ponyta, Torkoal y Numel.

Unos se esconden, otros pasean, ruedan, saltan del agua o duermen. Cambian en cada visita y salen de 3 a 5 por escena, solo en el suelo libre de texto; los que van por el cielo o saltan, solo en la parte sin texto y nunca en el móvil. Con «reducir movimiento» activado se quedan quietos, y cuando la escena no se ve se paran.

Algunas sorpresas:
- **Variocolor:** más o menos uno de cada 24 sale con otros colores y brilla de vez en cuando (Magikarp dorado, Psyduck azul, Ponyta de llamas azules…).
- **Ho-Oh:** en una de cada 8 visitas a la portada cruza una vez el cielo, junto a la consola, y se pierde antes de llegar al título. En el móvil no sale.
- **Tocarlos:** al tocar uno, da un saltito con un «!» (o se agacha, si solo asomaba la cabeza) y sale un aviso: «¡Un Oddish salvaje apareció!». No se puede llegar a ellos con el teclado a propósito: son un detalle, no una función, y no deben llenar de paradas el tabulador en cada página.

Para enseñarlos sin esperar a la suerte, añade `?variocolor` o `?ho-oh` a la dirección (por ejemplo, `/?ho-oh&variocolor`).

Los dibujos están en `src/components/pixel/wild/` (un archivo por paisaje; Ho-Oh en `legend.ts` y los colores variocolor en `shiny.ts`). Quién vive dónde y qué hace está en `wild/place.ts`, y las animaciones, al final de `styles/pixel.css`. Una escena los lleva si se le pasa `wild` a `PixelScene`.

### Repeticiones de Showdown

Al apuntar un combate (en la jornada, dentro de «Añadir repeticiones, equipos o notas», o al editarlo) se pueden pegar los enlaces de las repeticiones de Pokémon Showdown, uno por partida y hasta 5.
- **Leer las repeticiones** las descarga y rellena los equipos solos. Adivina qué nombre de Showdown es cada entrenador por el parecido de nombre o por los equipos ya apuntados; si se equivoca, «Es al revés» lo cambia. Lo aprendido se recuerda en ese navegador.
- **En la ficha del combate** sale el resumen de cada partida: quién ganó, en cuántos turnos, el Pokémon más valioso (el que más debilitó), el primero en caer, los golpes críticos y quién debilitó a quién turno a turno.
- **Copiar para analizar con IA** copia las partidas (sin el chat) con unas instrucciones. Se pega en Claude o ChatGPT y devuelve un análisis de errores, consejos para cada uno y una crónica para publicar en Novedades.

Las repeticiones se leen desde el navegador, directamente de Showdown; si una partida es privada o el enlace está mal, se avisa y el enlace se guarda igual. La lectura está en `src/lib/replay.ts`.

### Récords

La página **Récords** (`/records`) se calcula sola con los combates apuntados uno a uno:
- **Mejores marcas**, en una pantalla de consola: la racha más larga (y la que sigue viva), más barridas (ganar sin ceder ni una partida), la mejor jornada, las jornadas perfectas y los títulos. Las que aún no tienen dueño salen con rayas y lo que hace falta para estrenarlas.
- **Rivalidades:** la bestia negra (el emparejamiento más desigual) y el clásico (el más igualado). Hace falta haberse enfrentado al menos 3 veces.
- **Pokémon:** los 5 más usados y el que más gana (con al menos 3 combates). Salen de los equipos que se apuntan con cada combate.
- **Muro de campeones:** la medalla de cada torneo y quién la ganó.

Las jornadas que un torneo arrastra como resumen (las 1 a 3 de la Copa Fundadores) no cuentan, porque no se sabe quién ganó a quién. Los cálculos están en `src/data/records.ts`.

### Portadas de torneo

Cada torneo se enseña como la caja de un juego: en la estantería de la portada (todos los torneos, el que está en juego primero, y debajo cómo va el actual) y en la página **Torneos**. El mapa de jornadas de cada torneo está en su ficha.

La Copa Fundadores tiene su propia portada, en `src/assets/covers/copa-fundadores.webp`. Para darle portada a otro torneo, se guarda la imagen en esa carpeta (720 px de ancho, mejor con el fondo transparente) y se añade a `COVERS` en `src/components/tournament/covers.ts` con el id del torneo. Si un torneo no tiene, se le monta una con su paisaje, su nombre y su número de edición.

### Medallas de torneo

Cada torneo tiene una medalla en pixel art a color, en `src/components/pixel/medals.ts`. La de la Copa Fundadores es una esmeralda en un marco dorado con cinco remaches, uno por fundador. Mientras el torneo está en juego, su página enseña la medalla sin dueño. Cuando un admin lo marca como **terminado** y elige campeón, la medalla pasa a esa persona: aparece en la esquina de sus avatares, en su pantalla de la ficha, junto a su nombre en la clasificación y en el Palmarés. Para dar a un torneo nuevo su propio diseño, añádelo a `MEDALS` con el id del torneo; si no, recibe la misma gema tallada en la piedra de su paisaje: zafiro en la costa, hielo en la nieve y rubí en el volcán.

### Añadir sprites a la Game Boy

Los sprites están en `src/components/pixel/sprites.ts`. Son rejillas de texto con cinco caracteres:

- `.` transparente;
- `w` claro;
- `l` medio claro;
- `d` medio oscuro;
- `k` oscuro.

Dibuja la rejilla y regístrala:

- en `TRAINER_SPRITES`, por id de jugador (`'p-prego'`);
- o en `POKEMON_SPRITES`, por nombre en minúsculas (`'gengar'`).

Quien no tenga sprite propio sale con uno genérico. Un Pokémon sin sprite sale como Poké Ball.

### Novedades y combates

- **Publicar** crea una crónica, con vista previa mientras escribes. Puede enlazarse a un torneo y a un combate. Desde la crónica se puede editar, archivar o eliminar.
- En **Combates**:
  - **Buscar** encuentra entrenadores, Pokémon, jornadas y notas.
  - Hay filtros por entrenador, torneo, formato y resultado, y orden por fecha, torneo o resultado.
  - La URL guarda los filtros.

### Accesibilidad y movimiento

- Con "reducir movimiento" activado en el sistema no hay parallax ni animaciones en bucle, y el contenido aparece sin animación. Hay una prueba de extremo a extremo que lo comprueba.
- Todo se maneja con teclado: pestañas con flechas, diálogos con Escape, marcadores de la jornada como botones de opción.
- En el móvil, la tabla, la jornada y la administración caben sin scroll horizontal. También lo comprueban las pruebas.
