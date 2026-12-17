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
  { telefono: "+591 70000103", nombre: "Andrea", etiqueta: "Andrea (nueva)" },
];

/** Clave de la vista de betas (/betas?k=capitan). */
export const CLAVE_BETAS = "capitan";
