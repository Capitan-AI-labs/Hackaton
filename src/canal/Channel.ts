// La pieza "Canal" (sección 6.2): por dónde entran y salen los mensajes.
// Esta noche solo existe el simulador; WhatsApp Cloud API queda preparado
// en WhatsAppCloudChannel.ts. El motor no sabe cuál se usa.

import type { Boton, Entrante, Saliente, SeccionLista } from "@/engine/tipos";

export interface Channel {
  sendText(to: string, texto: string): void;
  sendButtons(to: string, texto: string, botones: Boton[]): void;
  sendList(to: string, texto: string, boton: string, secciones: SeccionLista[]): void;
  sendContact(to: string, texto: string, nombre: string, telefono: string): void;
  /** Registra quién atiende los mensajes que llegan. */
  onIncoming(handler: (from: string, nombrePerfil: string, entrante: Entrante) => void): void;
}

/** Manda cualquier saliente del motor por el canal que toque. */
export function enviar(canal: Channel, to: string, s: Saliente) {
  switch (s.tipo) {
    case "texto":
      return canal.sendText(to, s.texto);
    case "botones":
      return canal.sendButtons(to, s.texto, s.botones);
    case "lista":
      return canal.sendList(to, s.texto, s.boton, s.secciones);
    case "contacto":
      return canal.sendContact(to, s.texto, s.nombre, s.telefono);
  }
}
