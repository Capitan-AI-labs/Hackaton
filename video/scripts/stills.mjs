// Imágenes fijas de revisión (12.5): un solo bundle y un solo navegador.
// Uso: node scripts/stills.mjs [v1|v2|carla ...] [--frames=45,150] [--scale=0.5]
//      node scripts/stills.mjs --props=props/mi-local.json   (V1 con otro local)
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { enableTailwind } from "@remotion/tailwind-v4";

const raiz = path.resolve(import.meta.dirname, "..");
const CHROME = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const args = process.argv.slice(2);
const soloCuadros = args.find((a) => a.startsWith("--frames="))?.slice(9).split(",").map(Number);
const escala = Number(args.find((a) => a.startsWith("--scale="))?.slice(8) ?? 0.5);
const filtro = args.filter((a) => !a.startsWith("--"));
const propsArg = args.find((a) => a.startsWith("--props="))?.slice(8);

const TRABAJOS = [
  { id: "UnToque", prefijo: "v1", pad: 3, props: {}, cuadros: [45, 150, 240, 320, 420, 500, 560, 660, 740, 830, 980] },
  { id: "UnToque", prefijo: "carla", pad: 3, props: { nombre: "Uñas Carla", rubro: "unas" }, cuadros: [150, 240, 320, 500, 660, 740, 830, 980] },
  { id: "LaMaquina", prefijo: "v2", pad: 4, props: {}, cuadros: [75, 300, 600, 900, 1150, 1300, 1450, 1600, 1750] },
];

// --props: V1 con los datos de otro local (archivo JSON o JSON en línea).
if (propsArg) {
  const enLinea = propsArg.trim().startsWith("{");
  const props = JSON.parse(enLinea ? propsArg : fs.readFileSync(path.resolve(propsArg), "utf8"));
  const prefijo = enLinea
    ? String(props.nombre ?? "local").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
    : path.basename(propsArg, path.extname(propsArg));
  TRABAJOS.splice(0, TRABAJOS.length, { ...TRABAJOS[0], prefijo, props });
  filtro.length = 0;
}

const inicio = Date.now();
const serveUrl = await bundle({
  entryPoint: path.join(raiz, "src/index.ts"),
  publicDir: path.join(raiz, "public"),
  webpackOverride: (c) => enableTailwind(c),
});
const browser = await openBrowser("chrome", { browserExecutable: fs.existsSync(CHROME) ? CHROME : null });
fs.mkdirSync(path.join(raiz, "out/revision"), { recursive: true });

for (const t of TRABAJOS) {
  if (filtro.length && !filtro.includes(t.prefijo)) continue;
  const composition = await selectComposition({ serveUrl, id: t.id, inputProps: t.props, puppeteerInstance: browser });
  for (const frame of soloCuadros ?? t.cuadros) {
    const output = path.join(raiz, "out/revision", `${t.prefijo}-${String(frame).padStart(t.pad, "0")}.png`);
    await renderStill({ composition, serveUrl, output, frame, inputProps: t.props, imageFormat: "png", scale: escala, puppeteerInstance: browser });
    console.log(path.relative(raiz, output));
  }
}
await browser.close({ silent: true });
console.log(`listo en ${((Date.now() - inicio) / 1000).toFixed(1)} s`);
