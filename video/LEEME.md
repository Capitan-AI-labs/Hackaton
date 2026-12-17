# Videos de Capitán Turnos

Tres videos hechos con [Remotion](https://www.remotion.dev) con los mismos
componentes de la app (`../src/ui`) y la misma plantilla de rubros del bot
(`../src/engine`). Todo lo que se ve son datos de ejemplo y así lo dice la
pantalla. 30 cuadros por segundo, H.264, sin audio.

| Video | Para qué | Formato | Archivo |
|---|---|---|---|
| **V1 · "Un toque"** (Barbería Juan) | Estados de WhatsApp, Reels, TikTok | Vertical 1080 × 1920, 35 s | `out/un-toque.mp4` |
| **V1 personalizado** (Uñas Carla) | El mismo video con otro local | Vertical 1080 × 1920, 35 s | `out/un-toque-unas-carla.mp4` |
| **V2 · "La máquina"** | Jurado y pitch | Horizontal 1920 × 1080, 60 s | `out/la-maquina.mp4` |

- **V1**: gancho → el cliente reserva en dos toques → el peluquero toca
  "Llegó" → un cliente sin reserva → el resumen de la noche → cierre con el
  nombre del local y "Bs 50 al mes".
- **V2**: el problema → el producto en 3 pasos → el alta de un local nuevo en
  vivo ("Un motor. Cualquier negocio con turnos.") → la tabla de betas →
  cierre con la meta.

## Renderizar

```bash
cd video
npm install            # solo la primera vez
npm run render:v1      # out/un-toque.mp4
npm run render:v2      # out/la-maquina.mp4
npm run render:carla   # out/un-toque-unas-carla.mp4
npm run render         # los tres seguidos
```

## V1 para otro local

Con los datos en línea:

```bash
npx remotion render src/index.ts UnToque out/barberia-los-andes.mp4 \
  --props='{"nombre":"Barbería Los Andes","rubro":"peluqueria","color":"#0E7490"}'
```

O con un archivo: copia `props/unas-carla.json` a `props/mi-local.json`,
cambia los datos y:

```bash
npx remotion render src/index.ts UnToque out/mi-local.mp4 --props=props/mi-local.json
```

Solo `nombre` es obligatorio; lo demás sale del rubro.

| Prop | Ejemplo | Qué cambia |
|---|---|---|
| `nombre` | `"Barbería Los Andes"` | Nombre del local en el chat, la app y el cierre. |
| `rubro` | `"peluqueria"`, `"unas"` o `"dentista"` | Palabras (cortes, turnos, citas), emoji, color y servicios. |
| `color` | `"#0E7490"` | Color del local. Si es muy claro, se oscurece hasta que el texto blanco encima se lea. |
| `emoji` | `"✂️"` | Emoji del local. |
| `servicios` | `[{"nombre":"Corte","precio":25}]` | Servicios y precios en Bs. El bot ofrece los 3 primeros. |
| `cliente` | `"Diego"` | Cliente de ejemplo que reserva. |

Los montos se calculan solos con esos precios (por ejemplo Bs 140 → 160 → 180
en Barbería Juan).

## Revisar sin renderizar todo

```bash
npm run stills                                  # imágenes al 50 % en out/revision/
npm run stills -- v2 --frames=300,900           # solo V2, solo esos cuadros
npm run stills -- --props=props/mi-local.json   # V1 con otro local (out/revision/mi-local-*.png)
npm run studio -- --port=3100                   # Remotion Studio (3000 es de la app)
```

## Notas

- Si existe el Chrome Headless Shell de esta máquina (`/opt/pw-browsers/…`),
  se usa ese; si no, Remotion descarga el suyo la primera vez.
- Renderiza con 2 pestañas a la vez (`remotion.config.ts`) para no frenar la
  app. En esta máquina V1 tarda ~1 minuto y V2 ~1,5 minutos.
- Necesita el resto del repo: importa `../src/ui`, `../src/engine` y los
  colores de `../src/ui/tema.css`. La fuente Geist está en `public/fonts`.
- Licencia de Remotion: gratis para personas y empresas de hasta 3 personas;
  más grandes necesitan licencia de empresa (remotion.dev/license).
