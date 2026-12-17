// node scripts/captura.cjs <url> <salida.png> [ancho] [alto] [--completa] [--escala=2]
// Captura de pantalla con Chromium (Playwright), a 360 × 800 por defecto.
// Si Playwright no está en el proyecto, usar: NODE_PATH=$(npm root -g) node scripts/captura.cjs ...
const { chromium } = require("playwright");

(async () => {
  const [url, salida, ancho = "360", alto = "800", ...resto] = process.argv.slice(2);
  const completa = resto.includes("--completa");
  const escala = Number((resto.find((x) => x.startsWith("--escala=")) || "--escala=1").split("=")[1]);
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ viewport: { width: Number(ancho), height: Number(alto) }, deviceScaleFactor: escala });
  const errores = [];
  pagina.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); });
  pagina.on("pageerror", (e) => errores.push(String(e)));
  await pagina.goto(url, { waitUntil: "networkidle" });
  await pagina.evaluate(() => document.fonts.ready);
  await pagina.waitForTimeout(500);
  await pagina.screenshot({ path: salida, fullPage: completa });
  if (errores.length) console.log("ERRORES:\n" + errores.join("\n"));
  await navegador.close();
  console.log("ok", salida);
})();
