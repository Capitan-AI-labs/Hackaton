// Geist, la misma tipografía de la app, desde un archivo local (sin internet).
// loadFont retiene el render hasta que la fuente está lista.
import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const FAMILIA = "Geist";

export const fuenteLista = loadFont({
  family: FAMILIA,
  url: staticFile("fonts/Geist-Variable.woff2"),
  weight: "100 900",
  format: "woff2",
});
