// Adónde lleva el QR impreso del local (9.6).
// Durante las betas simuladas abre el simulador. Cuando Capitán tenga su número
// de WhatsApp conectado, cambiar QR_DESTINO a "wa.me" y poner el número real.

export const QR_DESTINO: "simulador" | "wa.me" = "simulador";

/** Número de WhatsApp de Capitán Turnos, sin "+" ni espacios. De ejemplo: no existe todavía. */
export const NUMERO_CAPITAN = "59170000000";

/** El texto que identifica al local cuando el cliente escribe por primera vez (5.6). */
export function textoInicial(nombreLocal: string): string {
  return `Hola, quiero reservar en ${nombreLocal}`;
}

export function destinoQr(base: string, local: { slug: string; nombre: string }): string {
  if (QR_DESTINO === "wa.me") return `https://wa.me/${NUMERO_CAPITAN}?text=${encodeURIComponent(textoInicial(local.nombre))}`;
  return `${base}/sim/${local.slug}`;
}
