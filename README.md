# 🎆 NOCHEVIEJA GAMES

El concurso de Nochevieja de tu grupo de amigos, con formato de programa de televisión: **3 equipos**, juegos hechos con vuestras propias historias, una **pantalla de TV** para todos y un **panel privado** para quien presenta. Los móviles pueden participar con un QR.

- **Pantalla de TV** (`/tv/<id>`): lo que ve todo el mundo. Nunca recibe una respuesta antes de que la reveles.
- **Panel del presentador** (`/host/<id>`): está protegido con PIN y lo controla todo: escaleta, juegos, tiempo, puntos, cartas y rótulos.
- **Buzón anónimo** (`/c/<código>`): sirve para mandar anécdotas, frases, preguntas, fotos y acusaciones. Nadie ve el contenido, ni siquiera quien presenta, hasta que sale en la tele.
- **Mando móvil** (`/p/<código>`): sirve para votar en el Juicio y ver el marcador.
- **Moderación** (`/mod/<id>`): opcional. La hace una persona distinta de quien presenta.

---

## 1. Arrancar en casa (sin servicios externos)

Necesitas **Node.js 20 o posterior** en el ordenador que irá conectado a la tele.

```bash
npm install
npm run build
npm start          # sirve en http://localhost:3000 y en la red local
```

1. Abre `http://localhost:3000` y pulsa **Crear nuevo evento**. Elige un PIN de presentador.
2. En el panel, pulsa **📺 Abrir pantalla TV**. Arrastra esa ventana a la tele (HDMI en modo *pantalla extendida*), pulsa sobre ella y después **F11**, o deja que se ponga a pantalla completa sola.
3. El QR de la portada de la TV lleva al buzón anónimo. **Los móviles tienen que estar en la misma wifi.** La app detecta la IP local del ordenador y la pone en el QR automáticamente.
   - Si el QR no funciona, en *Ajustes → URL pública* escribe la dirección a mano (por ejemplo, `http://192.168.1.40:3000`).
   - Si el cortafuegos de Windows o macOS pregunta, permite las conexiones entrantes de Node.

Otras formas de llevar la imagen a la TV:

- **Chromecast o AirPlay:** abre `/tv/<id>` en el navegador y envía la pestaña.
- **Smart TV con navegador:** abre la URL `http://IP-del-ordenador:3000/tv/<id>` en la propia tele. No necesita PIN.

Los datos se guardan en la carpeta `data/`, un JSON por evento más los archivos subidos. Para hacer una copia de seguridad basta con copiar esa carpeta. Desde *Ajustes* también puedes **exportar el evento** a un JSON e importarlo en otro equipo.

### Desarrollo

```bash
npm run dev          # modo desarrollo (http://localhost:3000)
npm run typecheck    # TypeScript
npm test             # pruebas unitarias y de lógica (vitest)
npm run e2e          # prueba completa con 4 navegadores (requiere: npm i -D playwright && npx playwright install chromium)
```

---

## 2. Cómo funciona la noche

1. **Antes de la fiesta** (días antes): pasa el enlace del buzón por WhatsApp (*Aportaciones → Compartir*). Cada persona manda sus secretos de forma anónima.
2. **Prepara el contenido:**
   - En *Equipos*, pon nombres, colores, avatares y jugadores. Puedes usar el **sorteo aleatorio de equipos**.
   - En *Programa*, elige el orden de los juegos, los puntos y la duración.
   - En *Contenido*, edita roscos, frases, pruebas, palabras, preguntas, vídeos y fotos.
   - En *Contenido → Roscos*, pulsa **Generar desde aportaciones**: crea roscos **sellados**, cuyas preguntas solo se descubren en el momento de jugarlas.
3. **Durante el concurso**, en la pestaña *En directo*:
   - Cada juego de la escaleta tiene **Presentar** (pantalla de presentación con las reglas) y **Jugar**.
   - Los botones de **📦 Sacar del buzón** extraen al azar una aportación secreta del tipo que necesita ese juego. Se ve por primera vez en ese momento, tanto en el panel como en la tele, y queda marcada como usada.
   - A la derecha tienes el temporizador general, los puntos rápidos, las **cartas especiales**, los **efectos activos**, los rótulos (por ejemplo, «¡Que beba el equipo perdedor!») y los sonidos.
4. **Final:** *Clasificación* y después *Podio final*, con confeti. Si hay empate, en *Marcador* tienes el botón de **desempate**, que lanza una pregunta de aproximación de El Gran Desafío.

### Juegos incluidos

| Juego | Qué hace |
|---|---|
| 🔤 **El Rosco de los Amigos** | 27 letras con la Ñ, «empieza por» o «contiene», reloj por equipo, acierto, fallo y pasapalabra (atajos de teclado **A / F / P / Espacio**), modo por turnos y **rebote** a otro equipo. Incluye editor de roscos (crear, duplicar, importar y exportar JSON, temática, dificultad y validación de que cada respuesta cumple su letra) y generación desde las aportaciones. |
| 💬 **¿Quién dijo eso?** | Una frase en pantalla. Cada equipo elige a una persona y se revela quién la dijo. |
| ⚖️ **El Juicio de los Amigos** | Acusación o situación comprometida. Los equipos señalan a alguien, los móviles votan y se dicta veredicto. |
| 😐 **NO TE RÍAS** | Vuestra biblioteca de vídeos: archivos subidos o enlaces de YouTube o Vimeo **embebidos, nunca descargados**. Tiene cuenta atrás, vídeo aleatorio, duración, pausa, registro de quién se ríe, modo los 3 equipos a la vez y variante «con agua en la boca». |
| 🕵️ **Gymkana: Expediente Secreto** | Un banco de más de 40 pruebas en 6 categorías (con materiales, tiempo, dificultad, puntos y solución) más pruebas personalizadas. Cada prueba superada revela una letra de la palabra secreta. Quien presenta aprueba o rechaza cada una. |
| 🧒 **¿Quién es ese?** | Fotos antiguas o de la infancia. Modos quién es, edad, año, parte de la foto y anécdota. Se revela al final. |
| 🎭 **Mímica y Tabú** | Mímica, tabú, dibujar (se dibuja en el panel y se ve en la tele) o explicar. La palabra **solo aparece en el panel**. Permite elegir dificultad y añadir palabras propias. |
| ⚡ **El Gran Desafío** | Preguntas de 4 opciones, de aproximación y de respuesta rápida, con rondas simultáneas y desempates. |

**Cartas especiales:** DOBLE, ROBO, REBOTE, REVANCHA, SABOTAJE, COMODÍN y APUESTA. Se reparten a mano o al azar, quien presenta las activa y la TV las anuncia. **DOBLE** duplica automáticamente los puntos de juego de ese equipo en la prueba actual. **APUESTA** se resuelve como ganada (×2) o perdida (se restan los puntos apostados).

---

## 3. Privacidad (aplicada en el servidor, no con CSS)

- Quien presenta **solo recibe recuentos** de las aportaciones (cuántas hay de cada tipo), nunca el texto. La API `/api/events/<id>/contributions` no devuelve contenido.
- Una aportación solo sale del servidor cuando se **sortea para jugarla**. En ese momento se marca como usada y nunca se repite.
- Las fotos enviadas al buzón quedan **selladas**: el servidor responde 403 a cualquiera salvo a quien modera, hasta que se revelan en juego.
- Los **roscos sellados** llegan al panel con las preguntas enmascaradas. Cada pregunta solo se ve cuando le toca a esa letra.
- La **TV recibe una proyección pública** del estado, sin respuestas, autores ni palabras de mímica. Cada juego define su propia vista pública en `publicView()`.
- **Moderación opcional:** quien presenta invita a otra persona (*Aportaciones → Privacidad y moderación*), que elige su propio PIN. Quien presenta no lo conoce y no puede entrar en `/mod`. Hay dos modos:
  - **Automático** (por defecto): se juega todo salvo lo que el filtro de palabras marca como delicado. Lo marcado solo entra si quien modera lo aprueba.
  - **Con moderador:** *ninguna* aportación sale en juego hasta que quien modera la aprueba. El panel muestra cuántas quedan pendientes, sin enseñar su contenido.
- Quien envía algo puede **borrarlo desde su móvil** mientras no se haya usado (usa un token guardado solo en su navegador).
- Los PIN se guardan con *scrypt* y sal. Las sesiones usan cookies httpOnly firmadas con HMAC. Cambiar el PIN cierra todas las sesiones. Hay límite de intentos.

> Ojo: quien tenga acceso al servidor o a la carpeta `data/` puede leer los ficheros. La privacidad protege frente a quien presenta usando la app, no frente al administrador de la máquina. Si quien presenta es también quien hospeda, tiene que comprometerse a no abrir `data/`.

---

## 4. Instalar como app (PWA)

La app tiene manifiesto, iconos y *service worker* (con pantalla sin conexión; la API nunca se cachea). Los navegadores **solo permiten instalarla con HTTPS** (o en `localhost`):

- **iPhone (Safari):** Compartir → *Añadir a pantalla de inicio*.
- **Android (Chrome):** menú ⋮ → *Instalar aplicación*.
- **Escritorio (Chrome o Edge):** el icono de instalar de la barra de direcciones.

En la red local por `http://192.168.x.x` todo funciona en el navegador; lo único que no aparece es la opción de instalar.

---

## 5. Publicarlo en internet con HTTPS

Es útil si quieres que la gente mande aportaciones días antes desde casa. La app es **un único proceso Node con disco persistente**: el tiempo real va por *Server-Sent Events* y los datos se guardan en ficheros. Por eso necesita un servidor que esté siempre encendido, como un VPS, Railway, Fly.io o Render con disco. **No sirve una plataforma *serverless* como Vercel.**

Con Docker y Caddy, que obtiene el certificado HTTPS automáticamente:

```bash
cd deploy
# edita Caddyfile (tu dominio) y docker-compose.yml (APP_SECRET)
docker compose up -d --build
```

Variables de entorno:

| Variable | Para qué |
|---|---|
| `DATA_DIR` | Carpeta de datos (por defecto `./data`; en Docker es `/data`, un volumen persistente). |
| `APP_SECRET` | Secreto para firmar sesiones. Si no se define, se genera uno en `DATA_DIR/secret.key`. |
| `COOKIE_SECURE=1` | Cookies solo por HTTPS (actívalo en producción). |
| `PORT` | Puerto (3000 por defecto). |

Después, en *Ajustes → URL pública*, pon `https://tu-dominio` para que los QR apunten allí.

Si usas otro proxy, como nginx, desactiva el *buffering* para `/api/events/*/stream` (SSE) y sube el tamaño máximo de petición si vas a subir vídeos (el límite es 1 GB).

---

## 6. ¿Y Supabase?

La petición original sugería Supabase. Se ha optado por un **backend local sin servicios externos** porque:

- en Nochevieja la app tiene que funcionar **aunque falle internet**, con todo en la wifi de casa;
- no hace falta crear cuentas, claves ni configurar nada;
- la privacidad se controla en un único servidor propio.

La arquitectura está preparada para cambiarlo si algún día se quiere:

- `src/server/store.ts` es la única capa de persistencia (`getEvent`, `saveEvent`, aportaciones).
- `src/server/media.ts` concentra el almacenamiento de archivos.
- `src/server/bus.ts` es el canal de tiempo real.

Para usar Supabase habría que:

1. Crear un proyecto y una tabla `events (id text primary key, doc jsonb)` más otra tabla `contributions` con **RLS que niegue toda lectura** a los clientes. Solo el servidor accedería, con la `service_role key`, para mantener la privacidad.
2. Reimplementar `store.ts` con `@supabase/supabase-js`, y `media.ts` con Supabase Storage usando un *bucket* privado y URLs firmadas.
3. Sustituir `bus.ts` por Supabase Realtime (canales *broadcast*) si se despliega en varias instancias.
4. Definir `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` como variables de entorno del servidor, nunca en el cliente.

---

## 7. Arquitectura

```
src/
  app/                 páginas (Next.js App Router) y API (route handlers)
    tv/ host/ c/ p/ mod/   pantallas: TV, presentador, buzón, mando móvil, moderación
    api/events/[id]/…      equipos, programa, contenido, live, stream (SSE), media, moderación…
  games/<juego>/       cada juego es un módulo:
    logic.ts             estado + reducer en el servidor + publicView (lo que puede ver la TV)
    Tv.tsx / Host.tsx    vista de la tele y controles del presentador
  games/registry.ts    registro de juegos (para añadir uno nuevo: carpeta + entrada en los 3 registros)
  server/              store (JSON atómico), auth (PIN/cookies), live (reducer global:
                       pantallas, puntos, cartas, efectos, temporizador), contributions, media
  host/                pestañas del panel (equipos, programa, contenido, aportaciones, marcador, ajustes)
  lib/                 tipos, normalización de texto, sonidos (WebAudio), seeds (pruebas, preguntas…)
```

- **Flujo en directo:** el panel envía acciones (`POST /api/events/<id>/live`). El servidor aplica el reducer, guarda y emite. Cada cliente recibe por SSE su vista: la TV la vista pública y el panel la vista completa. Los relojes se sincronizan con la hora del servidor.
- **Pruebas:** `tests/` cubre la validación del rosco, el flujo completo del rosco con rebote, cartas, privacidad de aportaciones, roscos sellados, votos y más. `scripts/e2e.mjs` juega una partida entera con 4 navegadores (presentador, TV, móvil y moderación), comprueba que la TV no filtra respuestas y guarda capturas en `test-results/`.
