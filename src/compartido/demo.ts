// Constantes del demo compartidas entre servidor y pantallas.

export const SLUG_DEMO = "barberia-juan";
export const TOKEN_DEMO = "demo";

export interface ClienteSimulado {
  telefono: string;
  nombre: string;
  etiqueta: string;
}

/** Clientes ficticios del simulador (sección 6.9). */
export const CLIENTES_SIMULADOR: ClienteSimulado[] = [
  { telefono: "+591 70000101", nombre: "Luis", etiqueta: "Luis" },
  { telefono: "+591 70000102", nombre: "Marco", etiqueta: "Marco" },
  { telefono: "+591 70000103", nombre: "Andrea", etiqueta: "Cliente nuevo (Andrea)" },
];

/**
 * A dónde apunta el QR de cada local. Durante las betas simuladas, al
 * simulador; cuando haya número de WhatsApp real, cambiar a "whatsapp".
 */
export const QR_DESTINO: "simulador" | "whatsapp" = "simulador";
/** Número de Capitán para wa.me (solo cuando QR_DESTINO sea "whatsapp"). */
export const NUMERO_CAPITAN = "59170000000";
