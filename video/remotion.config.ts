// Configuración de Remotion para los videos de Capitán Turnos.
// Docs: https://www.remotion.dev/docs/config
import fs from "node:fs";
import { Config } from "@remotion/cli/config";
import { enableTailwind } from "@remotion/tailwind-v4";

// En esta máquina ya hay un Chrome Headless Shell (el de Playwright). Si no
// existe (por ejemplo en otra compu), Remotion descarga el suyo.
const CHROME_LOCAL = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (fs.existsSync(CHROME_LOCAL)) Config.setBrowserExecutable(CHROME_LOCAL);

// La máquina se comparte con la app: dos pestañas a la vez alcanza.
Config.setConcurrency(2);
// PNG + BT.709 en rango limitado: el estándar de video HD. Así el rojo del
// local se ve igual en WhatsApp, TikTok o la compu (con JPEG salía en rango
// "pc" y matriz BT.601, que algunos reproductores leen mal).
Config.setVideoImageFormat("png");
Config.setColorSpace("bt709");
Config.setCodec("h264");
Config.setCrf(20);
Config.setPixelFormat("yuv420p");
Config.setOverwriteOutput(true);

// Tailwind v4 con los mismos tokens que la app (../src/ui/tema.css).
Config.overrideWebpackConfig((actual) => enableTailwind(actual));
