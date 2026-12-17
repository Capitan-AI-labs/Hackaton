// Canal del simulador: guarda los mensajes en la base para que /sim los
// muestre. Aplica desde hoy los límites de WhatsApp real (sección 6.8):
// si el motor intenta pasarse, lanza LimiteWhatsAppError y no se guarda nada.

import { validarSaliente } from "@/engine/limites";
import type { Boton, Entrante, Saliente, SeccionLista } from "@/engine/tipos";
import type { DB } from "@/server/db";
import { guardarMensaje } from "@/server/repo";
import type { Channel } from "./Channel";

export class SimulatorChannel implements Channel {
  /** Teléfonos a los que se escribió (para avisar por tiempo real). */
  readonly destinos = new Set<string>();
  private handler: ((from: string, nombrePerfil: string, entrante: Entrante) => void) | null = null;

  constructor(
    private readonly d: DB,
    private readonly tenantId: number,
    /** Hora del local para sellar los mensajes (reloj de demo si corresponde). */
    private readonly ahora: number,
  ) {}

  private guardar(to: string, s: Saliente) {
    validarSaliente(s);
    guardarMensaje(this.d, this.tenantId, to, "out", s, this.ahora);
    this.destinos.add(to);
  }

  sendText(to: string, texto: string) {
    this.guardar(to, { tipo: "texto", texto });
  }

  sendButtons(to: string, texto: string, botones: Boton[]) {
    this.guardar(to, { tipo: "botones", texto, botones });
  }

  sendList(to: string, texto: string, boton: string, secciones: SeccionLista[]) {
    this.guardar(to, { tipo: "lista", texto, boton, secciones });
  }

  sendContact(to: string, texto: string, nombre: string, telefono: string) {
    this.guardar(to, { tipo: "contacto", texto, nombre, telefono });
  }

  onIncoming(handler: (from: string, nombrePerfil: string, entrante: Entrante) => void) {
    this.handler = handler;
  }

  /** El simulador entrega aquí lo que escribe o toca el cliente. */
  recibir(from: string, nombrePerfil: string, entrante: Entrante) {
    this.handler?.(from, nombrePerfil, entrante);
  }
}
