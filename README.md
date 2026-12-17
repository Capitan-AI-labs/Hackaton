# Capitán Turnos

Reservas por WhatsApp para peluquerías (y cualquier negocio con turnos), con la plata del día a la vista.

- **El cliente** reserva en un chat, sin apps ni links: dos toques si ya vino antes, tres si es nuevo.
- **El peluquero** tiene una sola pantalla: quién sigue, un botón **Llegó** y cuánto lleva hoy. Lo que entra sin reserva se suma con **+ Cliente**.
- **Cada noche** le llega: "Hoy hiciste Bs 180 con 9 cortes."
- **Un local nuevo** se crea con cinco datos en `/alta` y sale con su bot, su app y su QR. El mismo motor sirve para uñas o un dentista.

> Hoy el chat es un simulador con las mismas reglas que WhatsApp (3 botones, 20 caracteres, listas de 10 filas). Conectarlo de verdad es cambiar una pieza (`src/canal/`).

## Correrlo

```bash
npm install
npm run demo     # build de producción + servidor en http://localhost:3000
# o: npm run dev
```

Abrir `/demo`: los dos celulares lado a lado y dos QR para abrirlo desde celulares del mismo wifi. Todo corre local, sin cuentas externas; la base SQLite se crea y se siembra sola. Más detalles en [`LEEME-MAÑANA.md`](LEEME-MAÑANA.md).

| | |
|---|---|
| `/demo` | Cliente y peluquero lado a lado, Reiniciar demo |
| `/sim/barberia-juan` | Chat del cliente (`?rol=dueno`: chat del peluquero) |
| `/p/barberia-juan?k=demo` | App del peluquero |
| `/alta` | Crear un local |
| `/betas?k=capitan` | Quién lo usa y quién lo está dejando |
| `/qr/barberia-juan` | QR imprimible |

## Cómo está armado

| Carpeta | Qué hay |
|---|---|
| `src/engine/` | El motor, puro y con tests: conversación del cliente, comandos del dueño, horarios, plata, límites de WhatsApp, plantillas por rubro |
| `src/canal/` | Por dónde salen los mensajes: el simulador hoy, la API de WhatsApp Cloud mañana |
| `src/server/` | SQLite, el runtime que une motor + base + tiempo real (SSE), el reloj del demo y el programador de recordatorios y cierres |
| `src/ui/` | Componentes puros del sistema visual; los usan la app y los videos |
| `src/app/` | Pantallas y API (Next.js) |
| `video/` | Videos con Remotion, proyecto aparte que reutiliza `src/ui/` |

```bash
npm test         # 63 tests del motor y de los datos de ejemplo
```

Todos los nombres, teléfonos y montos son de ejemplo.
