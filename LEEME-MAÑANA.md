# Capitán Turnos · Léeme mañana

## 1. Cómo arrancar

```bash
npm install
npm run demo        # build de producción y servidor en el puerto 3000
```

- Abrir **http://localhost:3000/demo** en la laptop.
- Desde los celulares (mismo wifi): `/demo` muestra dos QR, "Cliente" y "Peluquero", con la IP local ya puesta (algo como `http://192.168.1.23:3000`). Si no abren, el firewall de la laptop está bloqueando a Node en el puerto 3000: permitirlo.
- Para trabajar en el código: `npm run dev` (mismo puerto, recarga sola).
- La base (`data/capitan.db`) se crea y se siembra sola la primera vez.
- **Antes del pitch:** `npm run reiniciar` (base limpia, borra también los locales de prueba creados en `/alta`) y después, en `/demo`, el botón **Reiniciar demo** entre ensayo y ensayo.
- Probado con Node 22. Correr un solo servidor a la vez: dos servidores sobre la misma base no se avisan los cambios en vivo.

## 2. Links

Con `localhost` en la laptop; en el celular, la IP que muestra `/demo`.

| Qué | Link |
|---|---|
| Demo (dos celulares, Reiniciar demo, QR) | `/demo` |
| Cliente (chat simulado) | `/sim/barberia-juan` · `?c=101` Luis, `?c=102` Marco, `?c=103` Andrea (nueva) |
| Chat del peluquero (comandos y avisos) | `/sim/barberia-juan?rol=dueno` |
| App del peluquero | `/p/barberia-juan?k=demo` |
| Alta de un local | `/alta` |
| Betas | `/betas?k=capitan` |
| QR imprimible | `/qr/barberia-juan` |
| Galería de componentes | `/ui` |

## 3. Qué quedó hecho

| # | Paso | |
|---|---|---|
| 1 | Proyecto, base SQLite, datos de ejemplo, reloj de demo, `npm run reiniciar` | ✅ |
| 2 | Motor de conversación + 63 tests (`npm test`) | ✅ |
| 3 | Sistema visual y componentes puros (`/ui`) | ✅ |
| 4 | Simulador: cliente nuevo en 3 toques, el que vuelve en 2 | ✅ |
| 5 | "Hoy" en tiempo real: la reserva aparece en ~0,1 s; Llegó con su animación; Deshacer | ✅ |
| 6 | + Cliente, No vino, horarios libres, bloqueos, precio (mantener apretado) | ✅ |
| 7 | Mi plata: hoy, semana, mes, comparación y frase | ✅ |
| 8 | `/demo` con los dos celulares y Reiniciar demo; guion corrido dos veces seguidas | ✅ |
| 9 | `/alta` con vista previa del bot, `/qr/:slug`; "Uñas Carla" habla con su vocabulario y su color | ✅ |
| 10 | `/betas` con semáforo y resumen | ✅ |
| 11 | Chat del dueño: `hoy`, `ocupado 1 hora`, `Luis 16:00`, `plata`, `cerrado hoy`, avisos de reserva | ✅ |
| 12 | Sonido, vibración, sin señal (cola con reintento), ícono instalable, movimiento reducido; probado en 360 × 800 y 390 × 844 | ✅ |
| 13 | Video V1 "Un toque": `video/out/un-toque.mp4`; cuadros de revisión mirados uno por uno | ✅ |
| 14 | Video V2 "La máquina" y V1 para "Uñas Carla": `la-maquina.mp4` y `un-toque-unas-carla.mp4` | ✅ |
| 15 | Este archivo, `DECISIONES.md` y `capturas/` | ✅ |

Verificado además: el guion completo del pitch dos veces seguidas en desarrollo **y** en producción, sin errores en la consola; contraste revisado con axe en todas las pantallas (0 problemas); nada se desborda en 360 px.

## 4. Qué no quedó y por qué

- **WhatsApp real:** fuera del MVP. `src/canal/WhatsAppCloudChannel.ts` tiene la pieza lista para completar (variables, formato de los mensajes y lo que falta: cuenta de Meta, número y plantillas).
- **Service worker:** a propósito no hay. Por la IP local (http) el navegador no lo activa y en el demo no conviene una caché vieja. "Agregar a pantalla de inicio" funciona igual, con el nombre y el ícono del local.
- **Video V3** (tomas reales en una peluquería): para después, como dice el plan.
- **Música de los videos:** salen sin audio; la música se agrega después.

## 5. Problemas conocidos

- **El sonido necesita un toque.** Los navegadores no dejan sonar nada hasta que se toca la pantalla: en el celular del peluquero, tocar la pantalla una vez antes de empezar (en `/demo`, un clic sobre el celular del peluquero).
- **iPhone no vibra** (Safari no tiene vibración). En Android sí.
- **Los locales creados en `/alta` usan el reloj real**, no el del demo: de noche ofrecen "Mañana 9:00". Barbería Juan y los ejemplos de betas viven siempre a las 15:20.
- **Crear dos veces "Uñas Carla"** da `unas-carla-2`. Para repetir el alta limpia: `npm run reiniciar`.
- **Al recargar `/alta/listo/...`** sigue funcionando, pero ese link lleva el token del peluquero: no compartirlo en pantalla grande más de lo necesario.
- `npm run lint` muestra 8 avisos (no errores) de reglas pensadas para el React Compiler; están explicados en `eslint.config.mjs`.

## 6. Videos

Ya están hechos, en `video/out/` (H.264, 30 cuadros por segundo, sin audio):

| Archivo | Qué es | Formato |
|---|---|---|
| `un-toque.mp4` | V1 "Un toque", Barbería Juan: para el peluquero y para Estados, Reels o TikTok | Vertical 1080 × 1920, 35 s, 0,9 MB |
| `la-maquina.mp4` | V2 "La máquina": para el jurado (y plan C del pitch) | Horizontal 1920 × 1080, 60 s, 1,5 MB |
| `un-toque-unas-carla.mp4` | V1 con otro local: Uñas Carla, rosa, 💅, "turnos" y sus precios | Vertical 1080 × 1920, 35 s |

Los cuadros que se revisaron están en `video/out/revision/`.

**Sacar el V1 de otra peluquería** (tarda ~1 minuto):

1. Copiar `video/props/unas-carla.json` como `video/props/los-andes.json` y cambiar los datos, por ejemplo:
   `{ "nombre": "Barbería Los Andes", "rubro": "peluqueria", "color": "#0E7490" }`
2. Correr:

```bash
cd video
npm install          # solo la primera vez
npx remotion render src/index.ts UnToque out/los-andes.mp4 --props=props/los-andes.json
```

El video queda en `video/out/los-andes.mp4`. En Mac o Linux también se pueden pasar los datos en la misma línea: `--props='{"nombre":"Barbería Los Andes"}'`.

Solo `nombre` es obligatorio. Lo demás es opcional y, si falta, sale del rubro:
- `rubro`: `peluqueria`, `unas` o `dentista` (cambia las palabras, el emoji, el color y los servicios).
- `color`: si es muy claro, se oscurece hasta que el texto blanco encima se lea.
- `emoji`, `cliente` (el nombre del que reserva).
- `servicios`: `[{"nombre":"Corte","precio":25},{"nombre":"Barba","precio":15}]`. El bot del video ofrece los 3 primeros.

Los montos del video se calculan solos con esos precios.

**Volver a sacar los tres:** `npm run render` (o `render:v1`, `render:v2`, `render:carla`; ~4 minutos en total). **Revisar sin renderizar:** `npm run stills` (imágenes en `out/revision/`) o `npm run studio -- --port=3100` (el 3000 es de la app). Más detalle en `video/LEEME.md`.

El proyecto de video usa el resto del repo (`src/ui`, `src/engine`): hay que correrlo desde esta carpeta, no copiarlo solo. Remotion es gratis para personas y equipos de hasta 3; una empresa más grande necesita su licencia.

## 7. Lo primero que hay que probar: el guion del pitch (13.1)

1. `npm run reiniciar` y `npm run demo`. Abrir `/demo` en la laptop.
2. Celular A (el "cliente"): escanear el QR **Cliente**. Celular B (el "peluquero"): escanear el QR **Peluquero** y tocar la pantalla una vez (sonido).
3. En A escribir `hola` → tocar **[Corte, hoy 16:00]**. Son dos toques: "Listo, Luis ✅".
4. En B entra sola "Luis 16:00" con aro y sonido. Tocar **Llegó**: el monto pasa de **Bs 140 a Bs 160**.
5. En B: **+ Cliente** → **Corte** (Bs 20) → **Bs 180**.
6. En B: pestaña **Mi plata** (semana, mes y la frase).
7. En `/demo`: "Mandar resumen del cierre" → en "Su WhatsApp" llega `Hoy hiciste Bs 180 con 9 cortes. 1 no vino.`
8. `/alta`: elegir 💅 Uñas, escribir "Uñas Carla", un celular (8 dígitos, empieza con 6 o 7) y "Carla" → **Crear local** → abrir el chat de prueba y escribir `hola`.
9. `/betas?k=capitan`: el semáforo, y Uñas Carla aparece como "Nuevo".
10. Mostrar el video con otro nombre (sección 6).
11. **Reiniciar demo** y repetir con cronómetro.

Plan B si falla el wifi: todo desde `/demo` en la laptop. Plan C: el video V2.
