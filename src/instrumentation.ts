// Se ejecuta una vez al arrancar el servidor: siembra la base si está vacía
// (primer arranque) y prende el programador de recordatorios, "Buen día" y
// cierre del día.

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { db } = await import("./server/db");
    const { asegurarDatos } = await import("./server/semilla");
    if (asegurarDatos(db())) console.log("[capitán] Base nueva: datos de ejemplo listos.");
    const { arrancarProgramador } = await import("./server/programador");
    arrancarProgramador();
  }
}
