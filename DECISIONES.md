# Decisiones tomadas sin preguntar

Una línea por decisión. Ante la duda se eligió lo más simple y se siguió (regla 1 de la sección 2).

## Entorno y entrega
- El trabajo se hizo en un contenedor temporal en la nube: para que el código no se pierda se sube **solo** a la rama `claude/friendly-davinci-msl1ob` del repositorio. No se desplegó ni se publicó nada.
- Cero cuentas externas: SQLite local, fuentes Geist desde `node_modules`, QR generados sin red, íconos dibujados en el servidor.
- `npm run demo` = build de producción + servidor en el puerto 3000 (probado con el guion completo). `npm run dev` sigue sirviendo para trabajar.
- La base se siembra sola al arrancar el servidor si está vacía (`src/instrumentation.ts`). Antes se sembraba dentro de `db()`, y eso armaba un ciclo de imports que rompía el build de producción.
- Las reglas de lint pensadas para el React Compiler quedaron como aviso: lo que marcan es a propósito (animaciones que arrancan al cambiar un valor, refs de animación).

## Datos de ejemplo y reloj
- El demo vive a las 15:20 de hoy en La Paz y avanza en tiempo real desde el último "Reiniciar demo". Si hoy es domingo, usa el último día que atiende.
- Los locales de ejemplo de `/betas` también viven en el reloj del demo, para que a cualquier hora cuenten la misma tarde. Los locales creados en `/alta` usan el reloj real.
- En la semilla, las 16:30 están bloqueadas para que el bot ofrezca `[Hoy 16:00] [Hoy 17:30]`.
- "Barbería Los Pinos" usó la app hace 4 días, para que el resumen de betas dé exacto `10 locales · 4 al día · 3 flojos · 3 en riesgo`.
- Clientes del simulador: Luis (vuelve), Marco (vuelve) y "Andrea (nueva)". `?c=101/102/103` elige uno.
- "Reiniciar demo" vuelve a sembrar el demo y los ejemplos pero **conserva** los locales creados en `/alta`. `npm run reiniciar` borra todo.
- El botón "Reiniciar" del simulador borra solo ese chat.

## Motor y reglas
- Una sola reserva activa por cliente.
- Los que llegan sin reserva (+ Cliente) no ocupan un horario del bot.
- El recordatorio de una hora antes solo sale si la reserva se hizo con al menos 90 minutos de anticipación.
- Si el peluquero cancela desde la app, al cliente no le llega mensaje (no hay plantilla para eso todavía).
- Los botones de un mensaje del bot solo funcionan si es el último mensaje del bot después de lo último que escribió el cliente.
- Tocar una fila de la lista manda la respuesta al instante (sin botón "Enviar").
- Al editar un precio, el nombre corto del botón se acorta solo para que `Nombre Bs precio` no pase de 20 caracteres.
- El dueño puede anotar por chat (`Luis 16:00`) en un horario que él mismo bloqueó: manda él.
- Las llegadas antes de hora cuentan en la semana y el mes aunque su hora sea posterior a "ahora".
- Pista neutra del bot: `Si prefieres, escribe "Juan" y te paso su contacto.`

## Pantallas
- El chat del peluquero se llama "Capitán Turnos" (los avisos le llegan desde el número de Capitán) y trae chips con los comandos.
- En el simulador nunca aparece el nombre ni el logo de WhatsApp: el chip dice `Chat simulado · Datos de ejemplo`. El QR impreso y `/alta` sí dicen "WhatsApp" porque el plan pide esos textos.
- Colores del sistema oscurecidos lo mínimo para llegar a 4,5:1: `tinta-3 #6E6E77`, `sube #15803D`, hora del chat `#5E6D75`.
- En las filas de la agenda el precio va sin "Bs" (el monto grande sí lo lleva).
- Los horarios bloqueados se ven como "ocupado".
- "No vino" en plural: `2 no vinieron`. Día sin nadie todavía: `Todavía no llegó nadie`.
- `/demo` suma dos atajos para mostrar (mandar el recordatorio y el resumen del cierre) y un selector "App / Su WhatsApp" en el celular del peluquero.
- Sonido prendido por defecto; los navegadores lo habilitan recién con el primer toque en la pantalla del peluquero.
- El aviso de deshacer va en 16 px (no 17) para que `Cliente sin reserva · Bs 120` y `Deshacer` entren en una línea a 360 px. El botón `Deshacer` mide 56 px de alto, el mínimo del plan.
- En el encabezado, un nombre largo (`Consultorio Dental Norte`) pasa a dos líneas en vez de cortarse con "…".

## Alta, QR y betas
- `/alta` pide también el nombre del dueño (lo usa el bot y el resumen de la noche) y valida el celular: 8 dígitos que empiezan con 6 o 7.
- `/alta` muestra "Cada turno dura" (el rubro lo rellena) porque el horario depende de eso.
- Seis colores: rojo, rosa, azul, violeta, verde y naranja, oscurecidos lo justo para leerse con texto blanco.
- Hasta 10 servicios (el límite de filas de una lista de WhatsApp). Si un botón no entra en 20 caracteres se acorta y se muestra cómo quedará.
- La vista previa de `/alta` usa el motor real: lo que se ve es exactamente lo que contestará el bot.
- La pantalla de éxito vive en `/alta/listo/:slug?k=TOKEN` (no se pierde al recargar) y trae el QR de la app para escanearlo con el celular del dueño.
- El QR impreso apunta al simulador. Para pasarlo a WhatsApp real: `QR_DESTINO = "wa.me"` y el número en `src/compartido/qr.ts`.
- Clave de betas: `capitan`. "Usar" = algo que hizo el peluquero (abrir la app, tocar un botón, un comando). Lo que hace el bot solo no cuenta. Abrir una app desde `/betas` tampoco.
- Semáforo: verde si usó hoy, amarillo de 1 a 3 días, rojo más de 3 (el plan dejaba sin color el "hace 1 día").
- Ícono instalable: manifest por local con su nombre, su color y la inicial de su local. Sin service worker: en el demo no conviene una caché vieja y por la IP local (http) el navegador no lo usaría.

## Videos
- Proyecto Remotion aparte en `video/`, con su propio `package.json`, que importa los componentes puros de `src/ui/`.
- Si la máquina ya tiene el Chrome Headless Shell de Playwright, se usa ese; si no (por ejemplo en otra compu), Remotion descarga el suyo la primera vez.
- V1 recibe el local por props: `nombre` es obligatorio; `rubro`, `color`, `emoji`, `servicios` y `cliente` son opcionales y salen de la misma plantilla de rubro que usa el bot. `dueno` se acepta pero no aparece en pantalla.
- Los subtítulos `Te reservan por WhatsApp.` y `1 · Reservan por WhatsApp` quedan como los pide el guion. Dentro del chat no aparece ni el nombre ni el logo de WhatsApp.
- En V2, "3 · Ve su plata" muestra la semana de Mi plata; el resumen de la noche va justo antes.
- La tabla de betas y la semana de Mi plata del video tienen los mismos números que la app después del guion: Bs 860 y 43 cortes en la semana; `10 locales · 4 al día · 3 flojos · 3 en riesgo`.
- Render en PNG y color BT.709 (rango limitado), el estándar de video HD, para que el color del local se vea igual en cualquier reproductor. Dos pestañas a la vez, para no frenar la app.
- Sin audio: la música se agrega después.
