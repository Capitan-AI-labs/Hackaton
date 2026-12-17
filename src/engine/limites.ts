// Límites de WhatsApp que el simulador aplica desde hoy (sección 6.8 del plan).
// El canal llama a validarSaliente antes de mandar: si el motor se pasa, explota.

import type { Saliente } from "./tipos";

export const LIMITES = {
  botonesPorMensaje: 3,
  caracteresBoton: 20,
  filasPorLista: 10,
  caracteresFila: 24,
  caracteresDescripcionFila: 72,
  caracteresBotonLista: 20,
  caracteresTituloSeccion: 24,
  caracteresCuerpo: 1024,
  caracteresTexto: 4096,
} as const;

export class LimiteWhatsAppError extends Error {
  constructor(mensaje: string) {
    super(`Límite de WhatsApp: ${mensaje}`);
    this.name = "LimiteWhatsAppError";
  }
}

/** Cuenta caracteres como los cuenta WhatsApp (por punto de código, no por unidad UTF-16). */
export function largo(texto: string): number {
  return Array.from(texto).length;
}

export function problemasDeSaliente(s: Saliente): string[] {
  const p: string[] = [];
  if (s.tipo === "texto") {
    if (!s.texto.trim()) p.push("texto vacío");
    if (largo(s.texto) > LIMITES.caracteresTexto) p.push("texto demasiado largo");
    return p;
  }
  if (s.tipo === "contacto") {
    if (!s.telefono) p.push("contacto sin teléfono");
    return p;
  }
  if (!s.texto.trim()) p.push("cuerpo vacío");
  if (largo(s.texto) > LIMITES.caracteresCuerpo) p.push(`cuerpo de ${largo(s.texto)} caracteres`);
  if (s.tipo === "botones") {
    if (s.botones.length === 0) p.push("mensaje de botones sin botones");
    if (s.botones.length > LIMITES.botonesPorMensaje) p.push(`${s.botones.length} botones (máximo ${LIMITES.botonesPorMensaje})`);
    const ids = new Set<string>();
    for (const b of s.botones) {
      if (largo(b.titulo) > LIMITES.caracteresBoton) p.push(`botón "${b.titulo}" tiene ${largo(b.titulo)} caracteres (máximo ${LIMITES.caracteresBoton})`);
      if (!b.titulo.trim()) p.push("botón sin texto");
      if (ids.has(b.id)) p.push(`id de botón repetido: ${b.id}`);
      ids.add(b.id);
    }
  }
  if (s.tipo === "lista") {
    const filas = s.secciones.flatMap((x) => x.filas);
    if (filas.length === 0) p.push("lista sin filas");
    if (filas.length > LIMITES.filasPorLista) p.push(`${filas.length} filas (máximo ${LIMITES.filasPorLista})`);
    if (largo(s.boton) > LIMITES.caracteresBotonLista) p.push(`botón de lista "${s.boton}" muy largo`);
    const ids = new Set<string>();
    for (const sec of s.secciones) {
      if (largo(sec.titulo) > LIMITES.caracteresTituloSeccion) p.push(`sección "${sec.titulo}" muy larga`);
    }
    for (const f of filas) {
      if (largo(f.titulo) > LIMITES.caracteresFila) p.push(`fila "${f.titulo}" tiene ${largo(f.titulo)} caracteres (máximo ${LIMITES.caracteresFila})`);
      if (f.descripcion && largo(f.descripcion) > LIMITES.caracteresDescripcionFila) p.push(`descripción de fila muy larga`);
      if (ids.has(f.id)) p.push(`id de fila repetido: ${f.id}`);
      ids.add(f.id);
    }
  }
  return p;
}

export function validarSaliente(s: Saliente): void {
  const p = problemasDeSaliente(s);
  if (p.length) throw new LimiteWhatsAppError(p.join("; "));
}
