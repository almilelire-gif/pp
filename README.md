# Liga Hierba Alta

La web de los torneos Pokémon de la pandilla: crónicas y anuncios que publica cualquiera del grupo, el historial completo de combates, la clasificación y el cuadro de cada edición. Todo con paisajes pixel art que se generan solos y una consola portátil en la portada que muestra la liga en directo.

Funciona en dos modos:

- **Modo demo.** Sin configurar nada. Usa datos de ejemplo y guarda lo que publiques en tu navegador (`localStorage`). Sirve para probarlo todo en un minuto.
- **Modo Firebase.** Con las variables de tu proyecto. Firestore guarda los datos, Authentication gestiona el acceso con Google y Hosting sirve la web.

La web decide el modo sola al arrancar. En modo demo no descarga ni un byte del SDK de Firebase.

---

## Arrancar en local

Necesitas Node 20.12 o superior.

```bash
npm install
npm run dev          # http://localhost:5173, en modo demo
```

En modo demo, entra desde **Entrar** eligiendo a cualquiera de los seis entrenadores de ejemplo: todos son administradores. Si quieres empezar de cero, en el pie de página tienes **Restablecer datos de ejemplo**.

Otros comandos:

| Comando | Qué hace |
| --- | --- |
| `npm run build` | Comprueba tipos y genera `dist/` |
| `npm run preview` | Sirve `dist/` para probar la versión de producción |
| `npm test` | Tests unitarios (clasificación, filtros, semilla, sopa de letras) |
| `npm run emulators` | Emuladores de Auth y Firestore (necesita Java 11 o superior) |
| `npm run dev:emu` | La web contra los emuladores |
| `npm run seed:emu` | Carga los datos de ejemplo en los emuladores |
| `npm run test:rules` | Comprueba las reglas de seguridad contra los emuladores |
| `npm run seed` | Carga los datos de ejemplo en tu proyecto real |
| `npm run deploy` | Compila y despliega Hosting, reglas e índices |

---

## Arquitectura

```
src/
  config/league.ts        nombre de la liga y puntos por victoria
  data/
    types.ts              modelo de dominio (Player, Tournament, Match, Post, Member)
    repo/types.ts         contrato LeagueRepository + AuthGateway
    repo/firestoreRepo.ts implementación con Firestore y Google Auth
    repo/demoRepo.ts      implementación en memoria + localStorage
    repo/loadBackend.ts   elige el backend en tiempo de ejecución (import dinámico)
    LeagueProvider.tsx    suscripciones en tiempo real y estado compartido
    standings.ts          clasificación calculada a partir de los combates
    matchFilters.ts       búsqueda, filtros y orden (sincronizados con la URL)
    seed.ts               datos de ejemplo deterministas
  features/               páginas: home, posts, matches, standings, tournaments, auth
  components/
    pixel/                escenas pixel art procedurales (SVG) y bordes de terreno
    graph/                diagrama de la liga: cuadro, formato y temporada
    ui/                   diálogos, pestañas, toasts, estados vacío/carga/error
  motion/                 revelado al hacer scroll, parallax, View Transitions
  styles/                 tokens, base y estilos por zona
scripts/
  seed.ts                 siembra Firestore con firebase-admin
  check-rules.ts          prueba las reglas con el SDK web contra los emuladores
```

Decisiones importantes:

- **Los componentes nunca hablan con Firestore.** Usan `useLeague()`. Firestore y el modo demo cumplen el mismo contrato (`LeagueRepository`), así que cambiar de backend no toca la interfaz.
- **La clasificación no se guarda: se calcula.** Sale de `matches`, la única fuente de verdad: 3 puntos por victoria, desempate por diferencia de partidas y luego por victorias. Igual con el campeón: si se registra la final, el torneo queda resuelto sin editar nada más.
- **Tiempo real.** Todo son suscripciones `onSnapshot`. Si alguien registra un combate, la tabla y la clasificación cambian en todas las pantallas abiertas. Hay caché persistente en IndexedDB, así que las visitas repetidas cargan al instante.
- **Filtros en la URL.** `/combates?jugador=p-lucia&resultado=victorias&orden=margen` se puede compartir por el grupo.

### Modelo de datos en Firestore

| Colección | Documento | Campos principales |
| --- | --- | --- |
| `players/{playerId}` | Entrenador | `name`, `nickname`, `color`, `favoritePokemon`, `motto` |
| `tournaments/{id}` | Edición | `name`, `edition`, `season`, `format`, `status` (`upcoming`/`live`/`finished`), `startDate`, `endDate`, `winnerId`, `nextMatchAt`, `nextMatchLabel`, `rules[]`, `biome` |
| `matches/{id}` | Combate | `tournamentId`, `stage` (`grupo`/`eliminatoria`), `round`, `playedAt`, `playerAId`, `playerBId`, `scoreA`, `scoreB`, `winnerId`, `format`, `teamA[]`, `teamB[]`, `notes`, `createdBy` |
| `posts/{id}` | Novedad | `title`, `excerpt`, `body` (markdown sencillo), `category` (`anuncio`/`cronica`/`normativa`/`resultado`), `status` (`published`/`draft`/`archived`), `pinned`, `tournamentId`, `matchId`, `authorUid`, `authorName`, `createdAt`, `updatedAt`, `publishedAt` |
| `members/{uid}` | Quién puede escribir | `displayName`, `playerId`, `role` (`admin`/`editor`) |

Las fechas son `Timestamp`. `createdAt`, `updatedAt` y `publishedAt` las pone el servidor, y las reglas rechazan cualquier fecha inventada por el cliente.

**Índice compuesto:** `posts` por `status` ASC + `publishedAt` DESC, para la lista pública. Está en `firestore.indexes.json` y se despliega con las reglas.

### Permisos (`firestore.rules`)

- Cualquiera, sin cuenta, lee jugadores, torneos, combates y novedades **publicadas**.
- Borradores y archivadas solo los ven los miembros.
- Un miembro es quien tiene documento en `members/{uid}`. Los miembros publican novedades y registran combates. Cada uno edita y borra lo suyo; los admins, todo.
- Solo los admins gestionan miembros, jugadores y torneos, y borran combates.
- Las reglas validan los datos: longitudes, categorías, que el ganador cuadre con el marcador, que no haya empates, que nadie publique en nombre de otro.

`npm run test:rules` comprueba 29 casos de estos contra los emuladores.

### Por qué no hay secretos en el repositorio

Los valores `VITE_FIREBASE_*` identifican tu app web, pero no son secretos: acaban en el JavaScript que descarga cualquier visitante, y así es como funciona Firebase. Lo que protege los datos son las reglas de Firestore y la lista `members`. Aun así, `.env.local` está en `.gitignore` para que cada uno use su proyecto.

Lo que **sí** es secreto es la clave de una cuenta de servicio (`service-account*.json`), que solo se usa para `npm run seed` contra el proyecto real. Está ignorada en git, y no debe compartirse ni subirse nunca.

---

## Configurar Firebase

### 1. Crear el proyecto

1. En [console.firebase.google.com](https://console.firebase.google.com), crea un proyecto.
2. **Firestore Database** → Crear base de datos, en modo producción. Elige una región europea, por ejemplo `eur3`.
3. **Authentication** → Método de acceso → activa **Google**.
4. **Configuración del proyecto** → Tus apps → añade una **app web**. Copia el objeto de configuración.

### 2. Variables de entorno

```bash
cp .env.example .env.local
```

Rellena `.env.local` con los valores de la app web:

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=tu-proyecto
VITE_FIREBASE_STORAGE_BUCKET=tu-proyecto.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

Reinicia `npm run dev`. Si quieres forzar el modo demo aunque haya credenciales, usa `VITE_DATA_MODE=demo`.

### 3. Enlazar la CLI y desplegar reglas e índices

```bash
cp .firebaserc.example .firebaserc       # y pon el id de tu proyecto
npx firebase-tools@14 login
npx firebase-tools@14 deploy --only firestore
```

El índice tarda un par de minutos en construirse. Mientras tanto, la lista pública de novedades puede dar un error que enlaza a la consola.

### 4. Cargar datos y nombrar al primer admin

La primera persona no puede darse de alta a sí misma, porque las reglas solo dejan a los admins tocar `members`. Hazlo una vez con la cuenta de servicio:

1. Abre la web, pulsa **Entrar** e inicia sesión con Google. Como aún no eres miembro, en **Publicar** verás tu identificador (UID) con un botón para copiarlo.
2. En la consola de Firebase, ve a Configuración del proyecto → Cuentas de servicio → **Generar nueva clave privada**. Guárdala como `service-account.json` en la raíz (está ignorada en git).
3. Ejecuta:

```bash
GOOGLE_APPLICATION_CREDENTIALS=./service-account.json \
ADMIN_UID=<tu-uid> ADMIN_NAME="Marta" ADMIN_PLAYER=p-marta \
npm run seed
```

Esto carga los datos de ejemplo y te crea en `members` como admin. La web lo detecta al momento, sin recargar.

- Si no quieres los datos de ejemplo, añade `-- --only-admin`.
- Si ya hay combates en la base de datos, el script se detiene por seguridad. Con `-- --force` sobrescribe solo los documentos de ejemplo.

Cuando termines, borra la clave privada o guárdala fuera del proyecto.

Para dar acceso a los demás, cada amigo entra con Google y te pasa su UID. Tú creas `members/{uid}` desde la consola de Firestore con `displayName`, `role: "editor"` (o `"admin"`) y `playerId` (por ejemplo `"p-lucia"`, o `null`).

Los jugadores de ejemplo están en `src/data/seed.ts`. Cambia nombres, colores y Pokémon favoritos antes de sembrar, o edítalos luego desde la consola.

### 5. Desplegar la web

```bash
npm run deploy
```

Compila y despliega Hosting junto con las reglas y los índices. `firebase.json` ya incluye:

- la reescritura SPA (`**` → `/index.html`), para que `/combates?jugador=...` funcione al recargar;
- caché inmutable de un año para `/assets/**`, que lleva hash en el nombre;
- `no-cache` en `index.html`, para que un despliegue se vea al momento;
- cabeceras `nosniff` y `Referrer-Policy`.

Añade tu dominio de Hosting (y el propio, si tienes) en Authentication → Configuración → **Dominios autorizados**. Los de `*.web.app` y `*.firebaseapp.com` ya vienen.

### Trabajar con emuladores (sin tocar la nube)

```bash
npm run emulators            # terminal 1: Auth :9099, Firestore :8080, panel en :4000
npm run seed:emu             # terminal 2: datos de ejemplo
npm run dev:emu              # la web contra los emuladores
npm run test:rules           # opcional: prueba las reglas
```

`.env.emulators` usa el proyecto local `demo-hierba-alta`, que nunca llega a la nube. Los datos se guardan en `.emulator-data/` al parar los emuladores.

Para publicar desde la web en los emuladores, entra con Google: el emulador muestra un selector de cuentas falso. Copia tu UID y date de alta:

```bash
ADMIN_UID=<uid> npm run seed:emu -- --only-admin
```

---

## Cómo probarlo

Todo esto funciona igual en modo demo que con Firebase.

### Publicar una novedad

1. **Entrar** → elige un entrenador (demo) o entra con Google (Firebase, con tu cuenta en `members`).
2. **Publicar** en la cabecera. Escribe un título de al menos 3 caracteres y un texto. La vista previa se actualiza mientras escribes: prueba `## Subtítulo`, `- lista`, `**negrita**` y `> cita`.
3. Opcional: enlázala a un torneo y a un combate concreto. Aparecerá en la ficha de ambos.
4. **Publicar**. Aparece el aviso "Novedad publicada" y la crónica, ya en **Novedades**.
5. Desde la crónica:
   - **Editar** cambia el texto. Si intentas salir con cambios sin guardar, te lo avisa.
   - **Archivar** la oculta al público, aunque los miembros la siguen viendo en la pestaña **Archivadas**.
   - **Eliminar** la borra. Pide confirmación y te ofrece archivarla en su lugar.
6. **Guardar borrador** la deja visible solo para miembros, en la pestaña **Borradores**.

### Filtrar y ordenar combates

En **Combates**:

- **Buscar** encuentra entrenadores, Pokémon de los equipos, rondas o notas. Prueba "gengar".
- **Entrenador** muestra su balance (victorias, derrotas y porcentaje) y activa los filtros **Sus victorias** y **Sus derrotas**.
- **Torneo**, **Formato** y **Resultado** filtran por edición, formato y resultado. En Resultado, **Ajustados** muestra los combates ganados por una sola partida y **Barridas** el resto.
- Para ordenar, pulsa las cabeceras **Fecha**, **Torneo y ronda** o **Resultado**, o usa el selector **Ordenar por**. Las filas se deslizan a su sitio nuevo.
- Los filtros activos aparecen como etiquetas que se quitan con un toque. La URL cambia: cópiala y compártela.
- Pulsa una fila para abrir el detalle, con equipos, notas, historial entre los dos y crónicas relacionadas.
- **Registrar combate** (miembros): por ejemplo, la final de la Copa Costa. La fila nueva se resalta, y la clasificación, el cuadro y el campeón se actualizan solos.

En **Clasificación** puedes cambiar entre histórico y cada edición, y entre todo, liguilla y eliminatorias. En móvil, la tabla se convierte en fichas, sin scroll horizontal.

### Accesibilidad y movimiento

- Con "reducir movimiento" activado en el sistema, no hay parallax, las nubes y la hierba se quedan quietas, y el contenido aparece sin animación.
- Todo se maneja con teclado: pestañas con flechas, diálogos con Escape y la sopa de letras con flechas, Enter o Espacio.
- Si el JavaScript tarda o falla, el contenido nunca se queda oculto esperando su animación.
