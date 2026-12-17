# Capitán Turnos: plan completo del MVP, el video y el pitch

Versión 2 · 17 de diciembre de 2026 · Nombre de trabajo: **Capitán Turnos**

Este documento es el encargo completo para quien implemente (Opus), de punta a punta. Está escrito para ejecutarse de noche, sin nadie a quien preguntar. Donde hay una decisión, ya está tomada. Donde algo depende de Mateo, está en la sección 18 y **no bloquea** el trabajo.

**Índice**
1. Qué es y qué tiene que lograr
2. Reglas de la noche (leer primero)
3. La realidad de Bolivia que manda sobre el diseño
4. Propuestas de MVP y decisión
5. Recorridos completos
6. Arquitectura y datos
7. Dirección de diseño y referencias
8. Sistema visual (valores exactos)
9. Pantallas, una por una
10. Movimiento, sonido y vibración
11. Textos exactos
12. Video: propuestas, guion cuadro a cuadro y Remotion
13. Pitch de mañana (hackathon)
14. Pitch en la peluquería
15. Orden de construcción y criterios de aceptación
16. Verificación obligatoria y entregables de la mañana
17. Datos externos verificados y no verificados
18. Decisiones que quedan para Mateo
19. Fuera del MVP y riesgos
20. Mensaje de arranque para Opus

---

## 1. Qué es y qué tiene que lograr

**Reservas por WhatsApp con botones para el cliente, y una app web de dos pestañas para que el peluquero vea su día y su plata.**

- El cliente nunca abre una página, no instala nada y no crea cuenta.
- El peluquero puede no abrir nunca la app y el sistema igual funciona, porque todo le llega a su WhatsApp.
- Cada local nuevo son 5 datos. El mismo motor sirve para uñas, dentistas o canchas.

| Cuándo | Meta |
|---|---|
| Mañana | Ganar la hackathon interna con un demo que se entienda sin explicar nada |
| Esta semana | 10 visitas a peluquerías de un mismo barrio con el demo en el celular |
| Antes del 1 de enero | 5 peluquerías pagando Bs 50 al mes |

---

## 2. Reglas de la noche (leer primero)

1. **No preguntar nada.** Ante una duda, elegir la opción más simple que cumpla este documento, anotarla en `DECISIONES.md` y seguir.
2. **Cero cuentas externas.** Nada de Supabase, Vercel, Meta ni servicios con registro. Todo corre local.
3. **No desplegar ni publicar nada.** No hacer `git push`. Sí `git init` y un commit local por paso terminado.
4. **No tocar nada fuera de la carpeta del proyecto.**
5. **Orden estricto de la sección 15.** No empezar un paso sin haber verificado el anterior con capturas.
6. **Si un paso opcional se traba más de 30 minutos, dejarlo anotado y pasar al siguiente.**
7. **Nada de datos reales.** Todos los nombres, teléfonos y montos son de ejemplo y se marcan como ejemplo en pantalla.
8. **Al terminar, escribir `LEEME-MAÑANA.md`** (sección 16).

---

## 3. La realidad de Bolivia que manda sobre el diseño

Si una idea rompe una de estas reglas, no entra.

| Realidad | Regla de diseño |
|---|---|
| La gente no entra a links de reserva ni llena formularios | El cliente solo toca botones dentro de WhatsApp |
| La mayoría llega sin avisar | "Cliente sin reserva" en un toque, o la plata sale mal |
| El peluquero tiene las manos ocupadas y desconfía del software | Una pantalla, botones enormes, cero configuración; lo deja instalado quien vende |
| Se confía en la persona, no en la marca | Arriba va el nombre de su local, no el logo de Capitán |
| Android modestos, pantallas de 360 px de ancho, datos prepago | App liviana; muestra lo último guardado si no hay señal |
| Pantallas baratas con poco brillo en locales iluminados | Fondo claro y texto casi negro; nada de gris sobre gris |
| Se paga en efectivo o por QR bancario | El MVP no cobra al cliente final; la suscripción se cobra por QR, a mano |
| El peluquero anota en cuaderno, o no anota | El gancho es "ves tu plata sin anotar" |
| Su número personal es su único canal con clientes | En betas no se toca su número; se usa uno de Capitán |

---

## 4. Propuestas de MVP y decisión

Tres capas del mismo producto. Cada una contiene a la anterior.

| | A · "Dos celulares" | B · "WhatsApp de verdad" | C · "La fábrica" |
|---|---|---|---|
| Qué es | Todo en la web, con WhatsApp simulado | A + número de prueba oficial de Meta | A + alta de locales en vivo, rubros, QR y vista de betas |
| Qué demuestra | Que el producto se entiende en 30 segundos | Que funciona en WhatsApp real | Que se replica: "un motor, muchos locales" |
| Depende de terceros | No | Sí: cuenta de Meta y webhook público | No |
| Riesgo de noche | Bajo | Alto | Bajo sin audio |

**Decisión para esta noche: A completa + C sin audio.** B queda fuera de la noche (necesita la cuenta de Meta de Mateo), pero el motor ya respeta los límites de WhatsApp real para que conectar B sea cambiar una pieza, no rediseñar.

---

## 5. Recorridos completos

### 5.1 Cliente nuevo reserva
```
Cliente:  hola
Bot:      Barbería Juan 💈
          ¿Cuándo vienes?
          [Hoy 16:00] [Hoy 17:30] [Otra hora]
Cliente:  (toca) Hoy 16:00
Bot:      ¿Qué te hacemos?
          [Corte Bs 20] [Corte+barba Bs 30] [Barba Bs 10]
Cliente:  (toca) Corte Bs 20
Bot:      Listo, Luis ✅
          Hoy 16:00 · Corte · Bs 20
          Si no puedes venir, escribe "cancelar".
```

### 5.2 Cliente que vuelve (dos toques)
```
Cliente:  hola
Bot:      Hola Luis 👋 ¿Lo de siempre?
          [Corte, hoy 16:00] [Otra hora] [Otro servicio]
Cliente:  (toca) Corte, hoy 16:00
Bot:      Listo, Luis ✅ Hoy 16:00 · Corte · Bs 20
```

### 5.3 Casos que el motor debe cubrir
| Caso | Respuesta |
|---|---|
| Local con un solo servicio | Se salta la pregunta del servicio |
| **[Otra hora]** | Lista con los siguientes libres de hoy y mañana, máximo 10 filas |
| Más de 3 servicios | Lista en vez de botones |
| Texto que no entiende | Repite los botones y agrega: `Si prefieres, escribe "Juan" y te paso con él.` |
| Escribe el nombre del dueño o "hablar" | `Te paso su contacto 👉` más el número del peluquero |
| Fuera de horario | `Hoy ya cerramos. ¿Mañana?` con `[Mañana 9:00] [Mañana 9:30] [Otra hora]` |
| Día sin atención | Ofrece el siguiente día hábil |
| "cancelar" con reserva activa | `Cancelada tu reserva de hoy 16:00. ¿Quieres otra hora?` con botones |
| "cancelar" sin reserva | `No tienes reservas pendientes.` |
| Ya tiene reserva y escribe "hola" | `Tienes reserva hoy 16:00.` con `[Cambiar hora] [Cancelar] [Está bien]` |
| Dos clientes tocan el mismo horario | Gana el primero; al segundo: `Uy, ese horario se acaba de ocupar.` con los siguientes libres |
| Cliente que va a dos locales | `¿Dónde quieres reservar?` con un botón por local |
| Horario elegido ya pasó (tardó en responder) | `Ese horario ya pasó.` con los siguientes libres |

El nombre sale del perfil de WhatsApp (en el simulador, del cliente ficticio elegido); nunca se pregunta.

### 5.4 Recordatorio (una hora antes)
```
Bot:      Luis, te esperamos a las 16:00 en Barbería Juan.
          [Voy] [No voy]
```
- **[Voy]** → estado `confirmada`; al peluquero no se le avisa (no es noticia).
- **[No voy]** → libera el horario y avisa al peluquero: `Luis canceló las 16:00. Quedó libre.`
- Sin respuesta → la reserva sigue en pie.

### 5.5 Peluquero por WhatsApp
Mensajes que recibe:
- `Nueva reserva: Luis, hoy 16:00, corte Bs 20`
- 8:30: `Buen día Juan. Hoy tienes 6 reservas, la primera a las 9:30.`
- Al cierre: `Hoy hiciste Bs 180 con 9 cortes. 1 no vino.` y, si quedó alguna reserva sin marcar: `¿Vinieron todos?` con `[Sí, todos] [Revisar]`

Comandos que entiende (reglas simples, sin IA; ignorar mayúsculas y tildes):
| Escribe | Efecto |
|---|---|
| `hoy` | Devuelve su agenda |
| `ocupado 1 hora` / `ocupado 30` | Bloquea desde ahora |
| `Luis 16:00` | Anota una reserva hablada |
| `cerrado hoy` | No ofrece más horarios hoy |
| `plata` | Devuelve lo que lleva hoy |

En el simulador, los mensajes al peluquero se ven en un segundo chat: `/sim/:slug?rol=dueno`.

### 5.6 Cómo llega el cliente al bot (betas con número de Capitán)
1. **QR en el local y en su Facebook:** abre WhatsApp con "Hola, quiero reservar en Barbería Juan". Ese texto identifica el local.
2. **Respuesta automática de WhatsApp Business del peluquero:** "Para reservar al toque, escribe aquí 👉 (enlace wa.me)".
3. **Reserva hablada:** el peluquero la anota con `Luis 16:00` o con **[+ Cliente]**.

---

## 6. Arquitectura y datos

```
 /sim  (WhatsApp simulado) ─┐
                            ├─► Canal ─► Motor de conversación ─► SQLite
 WhatsApp Cloud API (luego) ┘            (función pura)            ▲
                                                                   │
 /p/:slug  app del peluquero ◄── tiempo real (SSE) ────────────────┤
 /alta · /betas · /qr/:slug · /demo ───────────────────────────────┘
```

### 6.1 Stack (fijo para esta noche)
- **Next.js** (última estable, App Router) + **TypeScript** + **Tailwind**.
- **SQLite** con `better-sqlite3`. Archivo en `data/capitan.db`. Sin ORM pesado: SQL directo o Drizzle, a elección.
- **Tiempo real:** Server-Sent Events en `/api/stream/:slug`. Si SSE da problemas, refresco cada 2 segundos.
- **Animación en la app:** librería `motion`.
- **Tipografía:** paquete `geist` (se instala por npm, no depende de red al correr).
- **QR:** paquete `qrcode`.
- **Tests del motor:** `vitest`.
- **Servidor:** `next dev -H 0.0.0.0 -p 3000`, para abrirlo desde un celular en el mismo wifi.

### 6.2 Las cuatro piezas que hacen todo reutilizable
1. **Canal** (`Channel`): `sendText`, `sendButtons`, `sendList`, `onIncoming`. Esta noche solo `SimulatorChannel`. Dejar el archivo `WhatsAppCloudChannel.ts` con la interfaz y un `TODO` documentado.
2. **Motor** (`engine/`): función pura `(estado, entrante, config, ahora) → { estado, salientes, efectos }`. No importa nada de Next, de la base ni del canal. `ahora` entra como parámetro (ver 6.6).
3. **Config del local** (`tenant`): datos, no código.
4. **Plantilla de rubro** (`vertical`): vocabulario y valores por defecto.

**Regla de componentes:** todo lo visual vive en `src/ui/` como componentes puros (reciben props, no leen datos ni usan APIs de Next). Así el video los reutiliza tal cual (sección 12).

### 6.3 Rutas
| Ruta | Qué es |
|---|---|
| `/` | Redirige a `/demo` |
| `/demo` | Dos celulares lado a lado + "Reiniciar demo" |
| `/sim/:slug` | WhatsApp simulado del cliente. `?rol=dueno` muestra el chat del peluquero |
| `/p/:slug?k=TOKEN` | App del peluquero |
| `/alta` | Crear un local con 5 datos |
| `/qr/:slug` | QR imprimible |
| `/betas?k=CLAVE` | Vista de uso por local |

### 6.4 Modelo de datos
```
tenants       id, slug, nombre, rubro, color, telefono_dueno, zona_horaria,
              horario_json, duracion_min, token_privado, es_demo, creado
services      id, tenant_id, nombre, nombre_corto, precio_bs, duracion_min, orden
clients       id, tenant_id, telefono, nombre, ultima_visita, acepta_mensajes
appointments  id, tenant_id, client_id (opcional), nombre_cliente, service_id,
              inicio, fin, origen (bot | peluquero | sin_reserva),
              estado (reservada | confirmada | llego | no_vino | cancelada),
              precio_bs, creado, actualizado
blocks        id, tenant_id, inicio, fin, motivo
conversations telefono, tenant_id, estado_json, actualizado
messages      id, tenant_id, telefono, direccion (in | out), cuerpo_json, creado
events        id, tenant_id, tipo, datos_json, creado
```
- `precio_bs` se copia a la reserva al crearla: cambiar precios no altera el pasado.
- **Plata del día** = suma de `precio_bs` de reservas en estado `llego` con `inicio` hoy.
- Índice único que impida dos reservas activas del mismo local con el mismo `inicio`.
- Horas guardadas en UTC, mostradas en `America/La_Paz`.

### 6.5 Config de un local (los 5 datos) y plantilla de rubro
```json
{
  "slug": "barberia-juan",
  "nombre": "Barbería Juan",
  "rubro": "peluqueria",
  "telefono_dueno": "+591 70000001",
  "horario": { "lun": ["09:00","20:00"], "mar": ["09:00","20:00"], "mie": ["09:00","20:00"],
               "jue": ["09:00","20:00"], "vie": ["09:00","20:00"], "sab": ["09:00","20:00"], "dom": null },
  "duracion_min": 30,
  "servicios": [
    { "nombre": "Corte", "nombre_corto": "Corte", "precio_bs": 20 },
    { "nombre": "Corte y barba", "nombre_corto": "Corte+barba", "precio_bs": 30 },
    { "nombre": "Barba", "nombre_corto": "Barba", "precio_bs": 10 }
  ],
  "color": "#E11D48"
}
```
```json
{
  "peluqueria": { "emoji": "💈", "unidad": "corte", "unidades": "cortes", "pregunta": "¿Qué te hacemos?",
                  "servicios_base": [["Corte",20],["Corte y barba",30],["Barba",10]], "duracion_min": 30, "color": "#E11D48" },
  "unas":       { "emoji": "💅", "unidad": "turno", "unidades": "turnos", "pregunta": "¿Qué te hacemos?",
                  "servicios_base": [["Manicure",40],["Pedicure",50],["Acrílicas",120]], "duracion_min": 60, "color": "#DB2777" },
  "dentista":   { "emoji": "🦷", "unidad": "cita", "unidades": "citas", "pregunta": "¿Motivo de la cita?",
                  "servicios_base": [["Consulta",100],["Limpieza",200]], "duracion_min": 30, "color": "#0284C7" }
}
```
`nombre_corto` existe porque el texto de un botón de WhatsApp es muy corto: el botón se arma como `"{nombre_corto} Bs {precio}"` y **nunca puede pasar de 20 caracteres**. Validarlo al crear el local.

### 6.6 Reloj de demo (importante)
El demo de mañana puede ser de noche, con la barbería "cerrada". Para que el guion funcione a cualquier hora:
- Si `tenant.es_demo` es verdadero, `ahora` es **hoy a las 15:20** (hora de La Paz), y avanza en tiempo real desde que se toca "Reiniciar demo".
- Para locales reales, `ahora` es el reloj real.
- El motor y la app siempre reciben `ahora` por parámetro; nadie llama a `Date.now()` directo.

### 6.7 Cálculo de horarios
- Jornada del día partida en bloques de `duracion_min`, menos reservas activas y bloqueos.
- No ofrecer horarios que empiecen en menos de 15 minutos.
- Botones: los **dos primeros libres** + **[Otra hora]**. Etiquetas `Hoy 16:00` / `Mañana 9:00`.
- Un solo sillón por local.

### 6.8 Límites de WhatsApp que el simulador aplica desde hoy
- Máximo **3 botones** por mensaje. Texto del botón: máximo **20 caracteres**.
- Listas: máximo **10 filas** en total. Título de fila: máximo **24 caracteres**.
- El canal lanza error si el motor intenta pasarse. Hay un test que lo comprueba con todos los rubros.

### 6.9 Datos de ejemplo
Al iniciar y al tocar "Reiniciar demo":
- **Barbería Juan** (`es_demo`): hoy con 7 cortes ya marcados `llego` que suman **Bs 140**; 1 `no_vino`; reservas pendientes a las 17:00 (Marco, Corte y barba) y 18:30 (Dani, Corte); 16:00 y 17:30 libres. Además, 3 semanas de historial creíble para "Mi plata" (viernes y sábado altos, martes bajo; semana actual Bs 820, anterior Bs 730).
- Clientes ficticios del simulador: **Luis** (ya vino antes, su "de siempre" es Corte), **Marco**, **Cliente nuevo** ("Andrea").
- 9 locales más para `/betas` con uso variado: 4 en verde, 3 en amarillo, 2 en rojo. Nombres inventados y genéricos ("Barbería El Prado", "Salón Rosita"…); no usar nombres de negocios reales.

---

## 7. Dirección de diseño y referencias

### 7.1 La idea central
**"La app no es una agenda. Es el cuaderno donde el peluquero ve su plata."**
Todo el diseño ordena la pantalla alrededor de un número: lo que ganó hoy. La agenda existe para alimentar ese número.

### 7.2 A qué se tiene que parecer (y qué tomar de cada uno)
| Referencia | Qué se toma | Dónde se aplica |
|---|---|---|
| **Yape / pagos por QR en Bolivia** | El "ya está": una pantalla, una confirmación grande, cero pasos después | Confirmación de reserva; momento [Llegó] |
| **Cash App** | Un número gigante como protagonista y casi nada más | Monto del día en "Hoy" |
| **Yango Pro / Uber Driver** | Tarjeta de "lo que sigue" con una sola acción, y ganancias del día siempre visibles. Es la app que un trabajador independiente boliviano ya entiende | Tarjeta SIGUE; pestaña "Mi plata" |
| **Caja de Square / pantallas de cocina** | Botones enormes para manos ocupadas o mojadas | [Llegó], [+ Cliente], hoja de servicios |
| **Gmail "Deshacer"** | Nunca confirmar antes; dejar deshacer después | Todas las acciones del peluquero |
| **Things 3** | Completar algo se siente bien: la fila se va con gracia | Salida de la tarjeta al tocar [Llegó] |
| **Apple Wallet** | La reserva como boleto: pocos datos, jerarquía clara | Tarjeta SIGUE |
| **App de comercios de PedidosYa** | Un pedido nuevo entra con sonido y resalte imposible de ignorar | Reserva nueva entrando |
| **WhatsApp** | No inventar nada: burbujas, botones de respuesta, listas | Simulador y todo el flujo del cliente |
| **Duolingo** | Una celebración pequeña y rara, no constante | Solo en la primera reserva por bot y en "mejor día" |

### 7.3 A qué no se puede parecer
- **Booksy, Fresha, Calendly:** grillas de calendario, links de reserva, selección de profesional. Es lo que en Bolivia no se usa.
- **Paneles de administración:** menú lateral, tablas, filtros, gráficos de torta.
- **Apps "con IA":** nada de brillos, gradientes violeta ni "asistente". Aquí no aparece la palabra IA.

### 7.4 Principios (en orden de prioridad cuando choquen)
1. **Un pulgar.** Todo lo que se toca está en la mitad de abajo de la pantalla.
2. **Se lee a un metro.** El celular está apoyado junto al espejo.
3. **Cada toque responde en menos de 100 ms.** La interfaz cambia primero y guarda después.
4. **Deshacer, nunca confirmar.**
5. **Una acción principal por pantalla.**
6. **Es suya:** su nombre y su color. "Capitán" solo en letra chica.
7. **Ante la duda, más vacío.**

### 7.5 Los tres momentos que tienen que dar gusto
1. **[Llegó]:** la tarjeta se va, el monto rueda de 140 a 160, vibra corto. Es el momento firma del producto; merece el mayor cuidado.
2. **Entra una reserva sola:** suena, aparece arriba con un aro de su color. El peluquero no hizo nada y ya tiene un cliente.
3. **El cierre de la noche:** "Hoy hiciste Bs 180 con 9 cortes." Es la razón para volver mañana.

---

## 8. Sistema visual (valores exactos)

Tema claro "papel" con una tarjeta negra para la plata. Se eligió claro porque se lee mejor en pantallas baratas dentro de locales iluminados; la tarjeta negra le da carácter y hace que el número mande. (Esto reemplaza el fondo oscuro de la versión 1 del plan.)

### 8.1 Color
| Token | Valor | Uso |
|---|---|---|
| `--papel` | `#F5F4F0` | Fondo de la app |
| `--superficie` | `#FFFFFF` | Tarjetas y hojas |
| `--tinta` | `#0E0E10` | Texto principal; fondo de la tarjeta de plata |
| `--tinta-2` | `#55555C` | Texto secundario |
| `--tinta-3` | `#8A8A93` | Solo para "libre" y pies de página |
| `--linea` | `#E4E2DC` | Separadores y bordes |
| `--sobre-tinta` | `#FFFFFF` | Texto sobre la tarjeta negra |
| `--sobre-tinta-2` | `#A3A3AD` | Texto secundario sobre la tarjeta negra |
| `--sube` | `#16A34A` | "↑ más que…" sobre fondo claro |
| `--sube-oscuro` | `#4ADE80` | Lo mismo sobre la tarjeta negra |
| `--baja` | `#B45309` | "↓ menos que…" (ámbar, no rojo: no se regaña al peluquero) |
| `--peligro` | `#DC2626` | Solo errores reales |
| `--acento` | por local, por defecto `#E11D48` | Botón principal, aro de reserva nueva, barra del día actual |

Regla del acento: el texto sobre `--acento` es blanco. Al crear un local, si el contraste con blanco es menor a 4,5:1, oscurecer el color automáticamente hasta cumplir.

### 8.2 Tipografía
Familia única: **Geist Sans**. Números siempre con `font-variant-numeric: tabular-nums`.

| Estilo | Tamaño / interlineado | Peso | Otros |
|---|---|---|---|
| Monto principal | 72 / 72 px | 800 | `letter-spacing: -0.03em` |
| Monto secundario (Mi plata) | 48 / 52 px | 800 | `-0.02em` |
| Título de tarjeta (nombre del cliente) | 28 / 32 px | 700 | |
| Hora en tarjeta | 20 / 24 px | 700 | |
| Cuerpo | 17 / 24 px | 500 | |
| Fila de agenda | 17 / 24 px | 600 la hora, 500 el resto | |
| Etiqueta | 13 / 16 px | 600 | mayúsculas, `0.06em` |
| Botón | 18 / 24 px | 700 | |
| Pie | 12 / 16 px | 500 | |

"Bs" va al 45% del tamaño del número, alineado a la línea base, con 6 px de separación. Sin decimales. Miles con punto: `Bs 1.240`.

### 8.3 Forma y espacio
- Rejilla de 4 px. Espacios: 4, 8, 12, 16, 24, 32.
- Margen lateral de pantalla: 16 px.
- Radios: tarjetas 20 px · botones 16 px · píldoras 999 px · hoja inferior 24 px arriba.
- Botón principal: alto 64 px. Mínimo de cualquier área tocable: 56 × 56 px.
- Sombras: solo una, en la hoja inferior y el aviso de deshacer: `0 8px 32px rgba(14,14,16,0.16)`. Las tarjetas no llevan sombra, llevan borde de 1 px `--linea`.
- Sin gradientes. Sin íconos decorativos. Íconos solo donde reemplazan texto (campana de sonido, flecha).
- Pantalla de diseño: **360 × 800 px**. Debe verse perfecta ahí y en 390 × 844.

### 8.4 Simulador de WhatsApp (tema claro)
| Elemento | Valor |
|---|---|
| Fondo del chat | `#EFEAE2` |
| Encabezado | `#008069`, texto blanco |
| Burbuja entrante | `#FFFFFF`, texto `#111B21` |
| Burbuja saliente | `#D9FDD3`, texto `#111B21` |
| Hora del mensaje | `#667781`, 11 px |
| Botón de respuesta | fondo `#FFFFFF`, texto `#008069` 15 px peso 500, alto 44 px, separados por 1 px `#E9EDEF`, pegados bajo la burbuja |
| Barra de escritura | fondo `#F0F2F5`, campo blanco redondeado |
| Radio de burbuja | 8 px, con la esquina del emisor en 0 |

Encabezado: círculo con el emoji del rubro, nombre del local y debajo "Simulación" en vez de "en línea". No usar el logo ni el nombre de WhatsApp en ninguna parte.

---

## 9. Pantallas, una por una

### 9.1 App del peluquero · pestaña "Hoy" (`/p/:slug`)
```
┌──────────────────────────────────────┐ 360
│ Barbería Juan                    🔔  │ 56  encabezado: nombre 17/600, campana de sonido
│                                      │
│ ┌──────────────────────────────────┐ │
│ │ HOY                              │ │     tarjeta negra, radio 20, padding 24
│ │                                  │ │
│ │ Bs 140                           │ │     72/800 blanco
│ │ 7 cortes · 1 no vino             │ │     17/500 --sobre-tinta-2
│ └──────────────────────────────────┘ │
│                                      │ 16
│ ┌──────────────────────────────────┐ │
│ │ SIGUE · 16:00                    │ │     tarjeta blanca, borde 1px
│ │ Luis                             │ │     28/700
│ │ Corte · Bs 20                    │ │     17/500 --tinta-2
│ │                                  │ │
│ │ ┌────────────────┐ ┌───────────┐ │ │
│ │ │     Llegó      │ │  No vino  │ │ │     64 alto. Llegó: --acento, 62% del ancho
│ │ └────────────────┘ └───────────┘ │ │     No vino: borde --linea, texto --tinta
│ └──────────────────────────────────┘ │
│                                      │ 24
│ MÁS TARDE                            │     etiqueta 13/600
│ 17:00   Marco   Corte y barba   30   │     filas de 56 px, separador --linea
│ 17:30   libre                        │     "libre" en --tinta-3
│ 18:00   libre                        │
│ 18:30   Dani    Corte           20   │
│                                      │
│ ┌──────────────────────────────────┐ │
│ │          + Cliente               │ │     botón fijo, 64 alto, fondo --tinta, texto blanco
│ └──────────────────────────────────┘ │
│      Hoy              Mi plata       │ 64  barra de pestañas
└──────────────────────────────────────┘
```
Comportamiento:
- **SIGUE** muestra la reserva pendiente más próxima. Si su hora ya pasó hace más de 10 minutos, la etiqueta cambia a `ESPERANDO · 16:00` en `--baja`.
- **[Llegó]** → ver 10.1. La siguiente reserva sube a SIGUE.
- **[No vino]** → la tarjeta se desvanece; el contador "no vino" sube; el horario vuelve a "libre".
- **Tocar una fila con reserva** → hoja inferior con `[Llegó] [No vino] [Cancelar reserva]`.
- **Tocar una fila libre** → hoja con `[Anotar reserva] [Bloquear este horario]`.
- **[+ Cliente]** → hoja inferior: título `¿Qué le hiciste?`, un botón de 64 px por servicio (`Corte · Bs 20`). Un toque lo suma como `llego` ahora, con `origen = sin_reserva`. Sin pedir nombre.
- **Tocar el monto** → va a "Mi plata".
- **Mantener apretado un precio** en la hoja de servicios → editar precio con teclado numérico.
- **Lista "Más tarde"**: muestra solo desde ahora hasta el cierre. Los atendidos no se listan; ya están en el monto.
- **Sin SIGUE** (no hay reservas pendientes): en su lugar, tarjeta con `Sin reservas por ahora` y un botón secundario `Ver mi QR`.
- **Fuera de horario:** la tarjeta negra dice `HOY · CERRADO` y muestra el total final.
- **Sin conexión:** franja de 32 px arriba, fondo `--tinta`, texto `Sin señal. Mostrando lo último guardado.` Las acciones se encolan y se envían al volver.
- **Primera vez:** ningún tutorial. La app abre directo en "Hoy".
- Pie, bajo la lista, en 12 px `--tinta-3`: `Capitán Turnos`. Si el local es de ejemplo: píldora `Datos de ejemplo` junto al nombre.

### 9.2 App del peluquero · pestaña "Mi plata"
```
┌──────────────────────────────────────┐
│ Barbería Juan                        │
│  ( Hoy )  ( Semana )  ( Mes )        │  selector segmentado, 48 alto; por defecto Semana
│                                      │
│ ESTA SEMANA                          │
│ Bs 820                               │  48/800
│ ↑ Bs 90 más que la semana pasada     │  17/600 --sube
│                                      │
│   ▂   ▁   ▃   ▄   █   ▇   ·          │  7 barras, alto máx. 120 px, ancho 32, radio 8
│   L   M   X   J   V   S   D          │  día actual en --acento, resto en --tinta
│                                      │
│ ┌────────────┬────────────┬────────┐ │
│ │ 41         │ 3          │ 6      │ │  tres cifras 28/700 con etiqueta 13/600
│ │ CORTES     │ NO VINIERON│ SIN RES│ │
│ └────────────┴────────────┴────────┘ │
│                                      │
│ Tu martes está flojo.                │  una frase, 17/500, solo si aplica
└──────────────────────────────────────┘
```
- Tocar una barra: se resalta y muestra encima `Viernes · Bs 210 · 11 cortes`.
- **Mes:** misma estructura con 4 o 5 barras (una por semana).
- **Hoy:** el monto del día y la lista de atendidos con hora, servicio y precio.
- La frase solo aparece con 2 semanas o más de datos. Reglas, en este orden, y solo una:
  1. Hoy es su mejor día de la semana → `Hoy es tu mejor día de la semana.`
  2. Un día hábil rinde menos de la mitad del promedio → `Tu {día} está flojo.`
  3. 3 o más "no vino" en la semana → `Esta semana {n} no vinieron. Los recordatorios ayudan.`
- Sin datos suficientes: `Todavía estamos juntando tus números. Vuelve en unos días.`
- Días futuros: barra punteada sin relleno.

### 9.3 Simulador (`/sim/:slug`)
- A pantalla completa en celular; se ve como un chat de WhatsApp (valores en 8.4).
- Arriba del chat, **fuera del marco**, una tira gris de 36 px: `Simulación · Cliente: [Luis ▾]` para cambiar de cliente ficticio y un enlace `Reiniciar`.
- Al abrir, el chat está vacío con un botón sugerido `Escribir "hola"` sobre la barra de texto (toque único para arrancar). También se puede escribir de verdad.
- Los mensajes del bot aparecen tras un "escribiendo…" de 500 ms.
- Al tocar un botón de respuesta, se envía como burbuja saliente con ese texto y los botones de ese mensaje quedan desactivados, como en WhatsApp.
- Las listas se abren como hoja inferior con filas de 56 px.
- Auto-desplazamiento al último mensaje.

### 9.4 Pantalla de demo (`/demo`)
- Escritorio (1280 px o más): fondo `--tinta`, dos marcos de celular de 360 × 760 centrados con 64 px entre ellos. Sobre cada uno, etiqueta 13/600 en `--sobre-tinta-2`: `EL CLIENTE` y `EL PELUQUERO`.
- Abajo al centro: `Reiniciar demo` (botón discreto) y, a la derecha, un QR pequeño por marco con el texto `Ábrelo en tu celular` (apunta a la IP local, no a `localhost`).
- Los marcos cargan `/sim/barberia-juan` y `/p/barberia-juan` reales en `iframe`, no maquetas.
- En celular, `/demo` muestra dos botones grandes: `Soy el cliente` y `Soy el peluquero`.

### 9.5 Alta de local (`/alta`)
Una sola pantalla, estilo "papel", pensada para que la llene quien vende, de pie, en el local.
1. **Rubro:** tres tarjetas grandes con emoji (`💈 Peluquería` · `💅 Uñas` · `🦷 Dentista`). Al elegir, se rellenan servicios, duración y color por defecto.
2. **Nombre del local.**
3. **WhatsApp del dueño** (campo con `+591` fijo).
4. **Horario:** dos selectores `De 09:00 a 20:00` y píldoras de días `L M X J V S D` (domingo apagado por defecto).
5. **Servicios y precios:** filas editables `Corte · Bs [20]`, con `+ Agregar` y quitar.
- Color: 6 círculos para elegir; el del rubro viene marcado.
- A la derecha (o debajo, en celular), **vista previa en vivo** del primer mensaje del bot con los datos escritos.
- Botón `Crear local` (64 px, `--acento`).
- Al crear: pantalla de éxito con tres tarjetas: `App del peluquero` (link + copiar), `Probar como cliente` (link al simulador) y `QR para imprimir`. Texto: `Listo. {Nombre} ya recibe reservas.`

### 9.6 QR imprimible (`/qr/:slug`)
Media hoja carta, blanco y negro más el acento. De arriba abajo: nombre del local (grande), `Reserva tu hora por WhatsApp`, QR de 7 cm, `Escanea y escribe "hola"`. Pie mínimo `Capitán Turnos`. Botón `Imprimir` que se oculta al imprimir. Durante las betas simuladas el QR apunta al simulador; dejar una constante para cambiarlo a `wa.me` después.

### 9.7 Vista de betas (`/betas`)
Escritorio. Título `Betas` y un resumen arriba: `10 locales · 4 al día · 3 flojos · 3 en riesgo`.
Tabla, una fila por local, ordenada con los rojos primero:
| Columna | Contenido |
|---|---|
| Local | Nombre + emoji del rubro |
| Estado | Punto verde (usó hoy), amarillo (2–3 días), rojo (más de 3) |
| Última vez | `Hoy 15:10` / `Hace 4 días` |
| Reservas por bot (7 días) | Número |
| Tocó "Llegó" (7 días) | Número |
| Plata registrada (7 días) | `Bs 820` |
| No entendidos | Mensajes que el bot no entendió |
Etiqueta visible `Datos de ejemplo` mientras no haya locales reales. Clic en una fila abre su app en una pestaña.

---

## 10. Movimiento, sonido y vibración

Curva única: `cubic-bezier(0.16, 1, 0.3, 1)`. Duraciones: rápida 180 ms · normal 240 ms · lenta 400 ms. Respetar `prefers-reduced-motion`: sin desplazamientos, solo fundidos de 120 ms.

### 10.1 [Llegó] (el momento firma)
1. 0 ms: el botón se hunde (`scale 0.97`, 80 ms). Vibración `navigator.vibrate(12)` si existe.
2. 80 ms: la tarjeta SIGUE se desliza 100% a la derecha con fundido (240 ms).
3. 200 ms: el monto rueda de 140 a 160 en 600 ms; cada dígito que cambia sube como odómetro. El número hace un pulso (`scale 1.04 → 1`, 400 ms). El subtítulo pasa a `8 cortes · 1 no vino`.
4. 320 ms: la siguiente reserva sube a SIGUE (altura y fundido, 240 ms).
5. Aviso inferior durante 5 s: `Luis llegó · Bs 20` + `Deshacer`. Al deshacer, todo vuelve con la animación inversa.
6. Sonido: un "tic" suave de 60 ms (ver 10.4), si el sonido está activo.

### 10.2 Entra una reserva sola
- La fila nueva aparece en su lugar de la lista con resorte (`stiffness 400, damping 30`) y un aro de 2 px en `--acento` que se apaga en 1,2 s.
- Si queda como la más próxima, entra directo como SIGUE con el mismo aro.
- Vibración `[8, 40, 8]`. Sonido: dos notas ascendentes de 90 ms.
- Aviso inferior 4 s: `Nueva reserva: Luis, 16:00`.
- **Primera reserva por bot de la historia del local:** una sola vez, el aviso dice `Tu primera reserva por WhatsApp 🎉` y dura 6 s. Nada de confeti.

### 10.3 Resto
- Hojas inferiores: suben 240 ms; fondo oscurecido `rgba(14,14,16,0.4)`; se cierran arrastrando hacia abajo o tocando fuera.
- Cambio de pestaña: fundido cruzado de 180 ms, sin deslizamiento.
- Barras de "Mi plata": crecen desde cero, escalonadas 40 ms entre sí, 400 ms cada una.
- Simulador: las burbujas entran con fundido y 8 px de subida, 180 ms.

### 10.4 Sonido
Generado con Web Audio (osciladores), sin archivos. Apagado hasta el primer toque del usuario (los navegadores lo exigen). La campana del encabezado lo activa o silencia; el estado se guarda en el dispositivo. Volumen bajo: es un local con clientes.

---

## 11. Textos exactos

Tono: español boliviano simple, de tú, frases cortas, sin tecnicismos. Nunca "usuario", "agendar", "dashboard", "ingresos", "ausente", "IA".

| Lugar | Texto |
|---|---|
| Pestañas | `Hoy` · `Mi plata` |
| Tarjeta de plata | `HOY` / `Bs 140` / `7 cortes · 1 no vino` |
| Singulares | `1 corte` · `nadie faltó` cuando "no vino" es 0 |
| Tarjeta siguiente | `SIGUE · 16:00` / `ESPERANDO · 16:00` |
| Botones | `Llegó` · `No vino` · `+ Cliente` |
| Hoja de cliente | `¿Qué le hiciste?` |
| Avisos | `Luis llegó · Bs 20` · `Luis no vino` · `Cliente sin reserva · Bs 20` · `Deshacer` |
| Horario libre | `libre` |
| Sin reservas | `Sin reservas por ahora` · `Ver mi QR` |
| Sin señal | `Sin señal. Mostrando lo último guardado.` |
| Comparación | `↑ Bs 90 más que la semana pasada` · `↓ Bs 40 menos que la semana pasada` · `Igual que la semana pasada` |
| Cifras | `CORTES` · `NO VINIERON` · `SIN RESERVA` |
| Ejemplo | `Datos de ejemplo` |
| Error genérico | `No se pudo guardar. Reintentando…` |

La palabra "cortes" sale de la plantilla de rubro (`turnos`, `citas`). Los mensajes del bot están en la sección 5.

---

## 12. Video: propuestas, guion cuadro a cuadro y Remotion

### 12.1 Tres propuestas
| | V1 · "Un toque" | V2 · "La máquina" | V3 · "El sábado de Juan" |
|---|---|---|---|
| Para quién | El peluquero, en la visita; TikTok | La hackathon y redes | Publicidad, más adelante |
| Formato | Vertical 1080 × 1920, 35 s | Horizontal 1920 × 1080, 60 s | Vertical, 30 s |
| Cómo se hace | 100% animado por código | 100% animado por código, reutiliza las escenas de V1 | Tomas reales en una peluquería + las escenas de V1 encima |
| Quién | Opus, esta noche | Opus, esta noche | Mateo, cuando haya un cliente real que acepte salir |

**Decisión: Opus hace V1 y V2.** Comparten escenas, así que V2 cuesta poco más. V3 queda para después y no se simula con personas generadas: a un peluquero de barrio le convence más una toma real de Cochabamba.

**La idea extra que hace de esto una fábrica:** V1 recibe el local por parámetro. Con un comando sale un video **con el nombre, el color y los precios de esa peluquería**, para mandárselo por WhatsApp después de la visita.

### 12.2 Reglas de Remotion (obligatorias)
- Proyecto aparte en `video/`, con su propio `package.json`. Importa los componentes puros de `../src/ui/`.
- **Toda animación se calcula desde `useCurrentFrame()`** con `interpolate` y `spring`. Prohibido en el video: transiciones CSS, la librería `motion`, `setTimeout`, cualquier cosa que dependa del reloj. Por eso los componentes de `src/ui/` reciben el estado visual por props (por ejemplo `monto={152}`), y la app los anima con `motion` mientras el video los anima por cuadro.
- 30 cuadros por segundo. Sin audio (Mateo pone música después).
- Tipografía cargada antes de renderizar (misma Geist). Tailwind configurado para Remotion.
- Subtítulos siempre dentro de la zona segura: en vertical, nada importante en los 250 px de arriba ni en los 400 px de abajo.
- Subtítulos: 64 px peso 800 en vertical, 56 px en horizontal; máximo 2 líneas; blanco sobre `--tinta` o tinta sobre `--papel`.
- El "dedo": círculo de 56 px, blanco al 85% con borde `rgba(0,0,0,0.15)`, que se achica a 0,85 al tocar y deja una onda.
- Entrada de cada escena: fundido y 24 px de subida en 12 cuadros. Sin transiciones llamativas.
- Skill opcional: dentro de `video/`, intentar `npx remotion skills add` para cargar las buenas prácticas oficiales. Si falla o pide algo interactivo, seguir sin ella.

### 12.3 V1 · "Un toque" (1050 cuadros)
Props: `{ nombre, color, emoji, servicios, dueno }`. Por defecto, Barbería Juan.

| Cuadros | Escena | En pantalla | Subtítulo |
|---|---|---|---|
| 0–90 | 1 · Gancho | Fondo `--tinta`. El texto entra palabra por palabra | `¿Cuántos clientes se te van cuando estás lleno?` |
| 90–330 | 2 · El cliente | Celular centrado con el chat. Se escribe "hola" → llega el mensaje con 3 botones → el dedo toca `Hoy 16:00` → llega la pregunta de servicio → toca `Corte Bs 20` → `Listo, Luis ✅` | `Te reservan por WhatsApp.` luego `Dos toques. Sin apps.` |
| 330–570 | 3 · El peluquero | Corte a la app. La reserva de Luis cae en SIGUE con el aro de color → el dedo toca `Llegó` → la tarjeta se va → el monto rueda 140 → 160 (acercamiento suave al número, escala 1 → 1,15) | `Tú solo tocas "Llegó".` |
| 570–750 | 4 · Sin reserva | Dedo en `+ Cliente` → sube la hoja → toca `Corte · Bs 20` → 160 → 180 | `¿Llegó sin avisar? Un toque.` |
| 750–900 | 5 · La noche | Fondo `--tinta`. Una sola burbuja de chat grande: `Hoy hiciste Bs 180 con 9 cortes.` | `Cada noche sabes cuánto ganaste.` |
| 900–1050 | 6 · Cierre | Fondo `--acento`. `{nombre}` grande → debajo `Bs 50 al mes` → `Te lo dejamos funcionando hoy.` Pie: `Capitán Turnos` | — |

### 12.4 V2 · "La máquina" (1800 cuadros)
| Cuadros | Escena | En pantalla |
|---|---|---|
| 0–150 | 1 · Problema | Dos frases, una tras otra, sobre `--tinta`: `En Bolivia nadie entra a un link para reservar.` / `Y el peluquero no sabe cuánto ganó hoy.` |
| 150–1050 | 2 · Producto | Celular a la izquierda con las escenas 2 a 5 de V1 comprimidas; a la derecha, tres títulos que se van encendiendo: `1 · Reservan por WhatsApp` · `2 · Él toca "Llegó"` · `3 · Ve su plata` |
| 1050–1500 | 3 · Fábrica | El formulario de alta se llena solo (5 campos, uno por uno, con un contador `5 datos`) → al tocar `Crear local`, el celular se multiplica en tres: Barbería Juan (rojo), Uñas Carla (rosa), Dental Sonrisa (azul), cada uno con su primer mensaje. Título: `Un motor. Cualquier negocio con turnos.` |
| 1500–1680 | 4 · Control | La tabla de betas con los semáforos. Título: `Sabemos quién lo usa y a quién cobrarle.` Etiqueta `Datos de ejemplo` visible |
| 1680–1800 | 5 · Cierre | `Bs 50 al mes.` / `Meta: 5 pagando antes del 1 de enero.` / `Capitán Turnos` |

### 12.5 Render y revisión
```bash
cd video
npx remotion render UnToque out/un-toque.mp4
npx remotion render LaMaquina out/la-maquina.mp4
npx remotion render UnToque out/un-toque-unas-carla.mp4 --props='{"nombre":"Uñas Carla","rubro":"unas"}'
```
Antes de dar el video por terminado, exportar imágenes fijas y **mirarlas**:
```bash
npx remotion still UnToque out/revision/v1-045.png --frame=45
```
Cuadros a revisar de V1: 45, 150, 240, 320, 420, 500, 560, 660, 740, 830, 980. De V2: 75, 300, 600, 900, 1150, 1300, 1450, 1600, 1750.
En cada uno comprobar: ningún texto cortado ni fuera de la zona segura, tipografía correcta (no la del sistema), el dedo sobre el botón que toca, montos coherentes con el guion, sin escenas vacías.

Si el render falla por falta del navegador que Remotion descarga, intentarlo una vez más y, si no, dejar el proyecto listo para previsualizar con `npx remotion studio` y anotarlo.

---

## 13. Pitch de mañana (hackathon)

Rivales: Rodrigo y Ronaldo, cada uno con su prototipo para peluquerías. **Ángulo para ganar: ellos traen una app; tú traes un producto que se entiende en 30 segundos, hecho para cómo reserva la gente aquí, y la máquina para repetirlo.**

### 13.1 Estructura (5 minutos)
| Tiempo | Qué pasa | Qué decir |
|---|---|---|
| 0:00 | Pantalla en negro | "Todos los sistemas de reservas fallan en Bolivia por lo mismo: te mandan a un link. Aquí nadie entra a un link. Y hay un segundo problema: el peluquero no sabe cuánto ganó hoy." |
| 0:25 | Le pasas un celular a Ronaldo con el simulador | "Ronaldo, eres cliente. Escríbele 'hola' a tu peluquero." |
| 0:45 | Ronaldo reserva en dos toques. Suena el otro celular, en manos de Rodrigo | "Rodrigo, tú eres Juan. No hiciste nada y te llegó un cliente." |
| 1:05 | Rodrigo toca **Llegó**; el monto sube a 160 | "Esa es toda la capacitación: un botón." |
| 1:20 | **+ Cliente** → Corte → 180 | "La mayoría llega sin avisar. Un toque, y su plata sigue cuadrando." |
| 1:35 | Pestaña **Mi plata** | "Su semana, sin cuaderno. Y cada noche le llega: 'Hoy hiciste Bs 180'." |
| 1:55 | `/alta`: creas "Uñas Carla" en vivo | "Ahora lo importante. Cinco datos…" (crear) "…y ya existe otro negocio, de otro rubro, con su bot, su app y su QR." |
| 2:40 | `/betas` | "Y así sé quién lo usa, quién lo está dejando y a quién ya le puedo cobrar." |
| 3:00 | Video V1 con otro nombre | "Y este video sale con un comando, con el nombre de cada peluquería, para mandárselo después de la visita." |
| 3:40 | Cierre | "Hoy el chat es simulado; el motor ya respeta los límites de WhatsApp real, así que conectarlo es cambiar una pieza. Bs 50 al mes. Propongo que el sábado lo probemos en 10 peluquerías de la Villavicencio, y que lo mejor de los tres prototipos entre aquí." |

El cierre invita a sumar lo de ellos. La hackathon es para elegir un camino, no para que alguien pierda.

### 13.2 Preparación
- Llegar 10 minutos antes: servidor corriendo, `Reiniciar demo`, dos celulares en el mismo wifi con cada pantalla abierta, sonido activado en el del peluquero.
- Ensayar el guion completo dos veces con cronómetro.
- **Plan B si falla el wifi:** `/demo` en la laptop con los dos marcos. **Plan C:** el video V2.
- No abrir el código salvo que lo pidan.

### 13.3 Preguntas que van a hacer
| Pregunta | Respuesta |
|---|---|
| "¿Eso es WhatsApp real?" | "Hoy no, y lo digo de frente. Es un simulador con las mismas reglas: 3 botones, 20 caracteres. Falta la cuenta de Meta, que es trámite, no código." |
| "A Lucho no le gusta sacar cita." | "Por eso no es obligatorio reservar. El que llega sin avisar entra con un toque y cuenta igual. El producto no pelea con cómo trabajan." |
| "¿Y si el peluquero no toca nada?" | "Las reservas igual le llegan a su WhatsApp. Y en la vista de betas veo quién dejó de tocar, para visitarlo." |
| "¿Cuánto cuesta por local?" | "El servidor, casi nada. Lo que falta medir es el costo por mensaje de Meta; se calcula antes de fijar los Bs 50." |
| "¿Por qué pagarían Bs 50?" | "Son dos cortes y medio. Con tres clientes que no se van porque reservaron, se paga. Y lo sabremos el sábado, no en teoría." |
| "¿Qué nos diferencia de los que cobran 360?" | "Cero aprendizaje, instalado por nosotros en 5 minutos, y la séptima parte del precio." |
| "¿Sirve para otros rubros?" | (Mostrar Uñas Carla.) "Ya sirve." |

---

## 14. Pitch en la peluquería

### 14.1 Antes de entrar
- Elegir **locales con sillas vacías a ratos**, no los siempre llenos.
- Ir entre 10:00 y 12:00 o a media tarde. Nunca en hora pico ni sábado por la tarde.
- Crear el local en `/alta` **antes de entrar**, con su nombre real y precios aproximados (se ven en el letrero).
- Llevar su QR impreso. Mantener todo privado hasta que acepte.

### 14.2 El guion (90 segundos)
1. **Entrar como vecino.** "Hola, soy Mateo, vivo por aquí. Hice algo para peluquerías del barrio. ¿Te muestro un minuto?"
2. **Una pregunta.** "¿Cuánta gente te escribe al WhatsApp preguntando si hay campo?"
3. **Que lo haga él.** Pasarle el celular: "Escríbele 'hola' a tu propia peluquería." Que vea su nombre y sus precios.
4. **Su pantalla.** "Y esto te aparece a ti. Toca Llegó." Que vea subir el monto.
5. **El gancho.** "Cada noche te llega cuánto hiciste. Sin anotar nada."
6. **La oferta.** "Te lo dejo andando, yo lo instalo. Son Bs 50 al mes. Si en un mes no te sirvió, te los devuelvo."
7. **Cierre con acción.** "¿Te pego el QR aquí en el espejo?"

Mientras el chat sea simulado, decirlo: "Esto es la muestra; en unos días queda conectado a WhatsApp de verdad y vuelvo a dejártelo." No cobrar hasta que funcione con WhatsApp real.

### 14.3 Objeciones
| Dice | Responder |
|---|---|
| "Mis clientes no usan esas cosas" | "No usan nada nuevo. Te escriben por WhatsApp como hoy." |
| "No tengo tiempo para aprender" | "Es un botón. Y si no abres la app, igual te llega todo al WhatsApp." |
| "Aquí vienen sin avisar" | "Por eso está este botón: llega alguien, tocas, y cuenta tu plata igual." |
| "¿Y si se cae?" | "Me escribes a mí. Vivo aquí cerca." |
| "Está caro" | "Son dos cortes y medio al mes." |
| "Déjame pensarlo" | "Dale. Paso el sábado. ¿Te dejo el video con tu nombre?" |
| "¿Qué hacen con mis datos?" | "Son tuyos. No se venden ni se comparten, y si quieres se borran." |

### 14.4 Después
- Anotar: nombre, local, qué dijo, qué pidió que no existe.
- Mandarle su video personalizado (V1 con su nombre).
- Volver en persona a los 2 días. La segunda visita importa más que la primera.
- Lo que pidan tres peluqueros distintos es el siguiente módulo de pago.

### 14.5 Reglas que no se rompen
- No se venden ni comparten datos de clientes ni de locales. Va escrito en el acuerdo.
- No se graba a nadie sin permiso.
- No se mandan mensajes masivos a clientes que no aceptaron recibirlos.
- Comisión para quien vende: sobre venta cobrada, nunca por reclutar gente.

---

## 15. Orden de construcción y criterios de aceptación

| # | Paso | Listo cuando |
|---|---|---|
| 1 | Proyecto, `git init`, base, datos de ejemplo, reloj de demo | La base tiene Barbería Juan con Bs 140 y 7 cortes; un script `npm run reiniciar` la restaura |
| 2 | Motor de conversación + tests | Todos los casos de 5.1 a 5.5 pasan en `vitest`; test de límites (3 botones, 20 caracteres, 10 filas) con los tres rubros |
| 3 | Sistema visual y componentes puros en `src/ui/` | Página interna `/ui` que muestra todos los componentes en 360 px; captura revisada contra la sección 8 |
| 4 | Simulador `/sim/:slug` | Cliente nuevo reserva en 3 toques y cliente que vuelve en 2; captura |
| 5 | Pestaña "Hoy" con tiempo real | La reserva del simulador aparece sola en menos de 1 s; [Llegó] sube el monto con la animación de 10.1; Deshacer funciona |
| 6 | [+ Cliente], [No vino], horarios libres, bloqueos, editar precio | Un cliente sin reserva suma a la plata; no se pueden crear dos reservas en el mismo horario |
| 7 | Pestaña "Mi plata" | Semana, mes y hoy con datos de ejemplo; comparación y frase correctas |
| 8 | `/demo` con dos marcos y "Reiniciar demo" | El guion de 13.1 corre de corrido dos veces seguidas sin recargar a mano |
| — | **Hasta aquí es el mínimo para mañana** | |
| 9 | `/alta`, rubros, `/qr/:slug` | Se crea "Uñas Carla" y su bot habla con su vocabulario y su color |
| 10 | `/betas` | 10 locales con semáforo y resumen |
| 11 | Chat del dueño y comandos (`?rol=dueno`) | `hoy`, `ocupado 1 hora`, `Luis 16:00`, `plata` funcionan; llegan los avisos de reserva |
| 12 | Pulido: sonido, vibración, sin señal, ícono instalable, movimiento reducido | Probado en 360 × 800 y 390 × 844 |
| 13 | Video V1 | `video/out/un-toque.mp4` existe y los cuadros de revisión pasan |
| 14 | Video V2 y V1 personalizado | `la-maquina.mp4` y `un-toque-unas-carla.mp4` existen y pasan revisión |
| 15 | `LEEME-MAÑANA.md` y capturas | Ver sección 16 |

### Criterios generales (valen para todos los pasos)
- Reservar: máximo 2 toques para quien vuelve, 3 para quien es nuevo.
- Ninguna acción del peluquero pide confirmación; todas se deshacen.
- Toda respuesta a un toque es visible en menos de 100 ms.
- Ningún texto en inglés en pantalla. Ningún `undefined`, `NaN` ni fecha en formato técnico.
- Ningún gris sobre gris: contraste mínimo 4,5:1 en todo el texto.
- Nada se desborda ni se corta en 360 px de ancho.
- El simulador nunca manda más de 3 botones, ni botones de más de 20 caracteres.
- Sin errores en la consola del navegador durante el guion del demo.

---

## 16. Verificación obligatoria y entregables de la mañana

### 16.1 Verificar con los ojos, no solo con tests
Después de cada paso con interfaz: abrir la pantalla en el navegador a **360 × 800**, tomar captura, guardarla en `capturas/paso-N-nombre.png` y compararla contra la sección 9. Si no se parece, corregir antes de seguir. Antes de terminar, recorrer el guion completo de 13.1 en el navegador, de principio a fin, dos veces.

### 16.2 `LEEME-MAÑANA.md` (en español, corto)
1. **Cómo arrancar:** el comando exacto, y cómo abrirlo desde el celular (IP local y puerto).
2. **Links:** demo, simulador, app del peluquero (con su token), alta, betas (con su clave).
3. **Qué quedó hecho**, paso por paso, con ✅ o ❌.
4. **Qué no quedó y por qué.**
5. **Problemas conocidos**, sin maquillar.
6. **Dónde están los videos** y cómo sacar uno con otro nombre.
7. **Lo primero que Mateo debería probar** (el guion de 13.1).

### 16.3 Otros archivos
- `DECISIONES.md`: cada decisión tomada sin preguntar, en una línea.
- `capturas/`: una por pantalla, en 360 × 800.
- `video/out/`: los MP4 y `revision/` con los cuadros.

---

## 17. Datos externos verificados y no verificados

Revisado el 17 de diciembre de 2026.

| Dato | Estado |
|---|---|
| WhatsApp permite hasta 3 botones de respuesta por mensaje | Confirmado en la documentación de Meta |
| Las listas admiten hasta 10 filas en total | Confirmado en la documentación de Meta |
| Texto de botón: 20 caracteres; título de fila: 24 | Lo dicen proveedores (CM.com, Exotel); no lo vi en una página de Meta. Se respeta igual |
| Fuera de las 24 horas desde el último mensaje del cliente hacen falta plantillas aprobadas | Confirmado |
| Meta cobra por mensaje desde julio de 2025 y Bolivia cae en "Resto de Latinoamérica" | Confirmado el modelo; **la tarifa no**. Proveedores citan cerca de USD 0,011 a 0,012 por mensaje de utilidad, con cifras distintas entre sí, y hubo cambios en octubre de 2026 |
| Si las respuestas dentro de las 24 horas son gratis | Fuentes contradictorias. Revisar la tabla oficial de Meta |
| Se puede usar el mismo número en la app WhatsApp Business y en la API ("coexistencia") | Existe, pero solo en algunos países. **No confirmé que Bolivia esté incluida** |
| Remotion es gratis para personas y equipos de hasta 3 personas | Confirmado. Con 4 o más hace falta licencia de empresa. Fundadores más Checo y Quique ya serían más de 3: revisarlo antes de usar los videos comercialmente |
| Skills oficiales de Remotion para Claude Code | Existen: `npx remotion skills add` dentro del proyecto, o el plugin `remotion-dev/claude-code-plugin` |

Fuentes: documentación de Meta para desarrolladores (mensajes interactivos y precios), documentación de CM.com y Exotel, páginas de licencia y de skills de remotion.dev, y documentación de coexistencia de 360dialog, Infobip y SleekFlow.

---

## 18. Decisiones que quedan para Mateo (no bloquean la noche)

1. **Carpeta del proyecto:** que Opus trabaje en una carpeta propia y permanente, no en una temporal.
2. **Dónde vive el código y de quién es:** repositorio de la empresa y acuerdo escrito, antes de sumar más manos.
3. **Cuenta de Meta Business:** a nombre de quién. Quien la tenga controla el canal.
4. **Chip nuevo** dedicado para el bot; no usar un número personal.
5. **Confirmar con Meta:** tarifa por mensaje para Bolivia y si la coexistencia está disponible.
6. **Licencia de Remotion** según cuántos sean en el equipo.
7. **Nombre visible:** "Capitán Turnos" es provisional.
8. **Barrio de lanzamiento y precio:** Villavicencio y Bs 50 son el punto de partida.

---

## 19. Fuera del MVP y riesgos

**Fuera:** pagos en línea, varios peluqueros por local, catálogo de cortes, chatbot que conversa, inventario, facturación, puntos, mensajes masivos, app en Play Store, filtros o exportación, login con contraseña, alta por audio, conexión real a WhatsApp.

| Riesgo | Señal | Qué hacer |
|---|---|---|
| El peluquero no toca [Llegó] | En betas: reservas sí, "llegó" en cero | El cierre de la noche pregunta `¿Vinieron todos?` |
| Los clientes no escriben al número de Capitán | Pocas reservas por bot | Adelantar la conexión del número propio |
| El costo de mensajes se come el margen | Más de ~Bs 10 por local al mes | Recortar avisos: solo reserva nueva y cierre |
| Meta demora la verificación | Sin número productivo | Iniciar el trámite ya; seguir mostrando con el simulador |
| "Qué bonito", pero no pagan | 10 visitas, 0 interesados | Cambiar a quién se visita antes de cambiar el producto |
| El demo falla en vivo | — | Plan B y C de la sección 13.2 |

---

## 20. Mensaje de arranque para Opus

Copiar tal cual, junto con este archivo:

> Implementa el proyecto descrito en `plan-mvp-peluquerias.md`, en esta carpeta. Lee primero la sección 2 (reglas de la noche) y síguelas al pie de la letra: no me preguntes nada, no uses cuentas ni servicios externos, no despliegues ni hagas push. Sigue el orden de la sección 15 sin saltarte la verificación con capturas de la sección 16. Las secciones 8 a 11 son el contrato de diseño: valores exactos, no aproximados. Los pasos 1 a 8 son obligatorios; del 9 al 14, hasta donde llegues, en orden. Si algo te traba más de 30 minutos, anótalo en `DECISIONES.md` y sigue. Termina escribiendo `LEEME-MAÑANA.md` con lo que quedó hecho, lo que no, y los problemas conocidos sin maquillar.
