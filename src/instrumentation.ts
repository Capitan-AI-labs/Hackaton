// Se ejecuta una vez al arrancar el servidor: prende el programador de
// recordatorios, "Buen día" y cierre del día.

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { arrancarProgramador } = await import("./server/programador");
    arrancarProgramador();
  }
}
