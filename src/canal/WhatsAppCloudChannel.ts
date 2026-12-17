// Canal de WhatsApp Cloud API (Meta). NO se usa esta noche: no hay cuenta de
// Meta y la regla es cero cuentas externas. Queda la interfaz lista para
// cambiar una pieza cuando exista el número.
//
// TODO (cuando haya cuenta de Meta y número aprobado):
// 1. Variables de entorno: WHATSAPP_TOKEN (token permanente del sistema),
//    WHATSAPP_PHONE_ID (id del número), WHATSAPP_VERIFY_TOKEN (para el webhook).
// 2. Enviar: POST https://graph.facebook.com/v{versión}/{WHATSAPP_PHONE_ID}/messages
//    con Authorization: Bearer {WHATSAPP_TOKEN}. Formatos:
//    - Texto:   { messaging_product: "whatsapp", to, type: "text", text: { body } }
//    - Botones: { ..., type: "interactive", interactive: { type: "button", body: { text },
//                 action: { buttons: [{ type: "reply", reply: { id, title } }] } } }   (máx. 3, título ≤ 20)
//    - Lista:   { ..., type: "interactive", interactive: { type: "list", body: { text },
//                 action: { button, sections: [{ title, rows: [{ id, title, description }] }] } } } (máx. 10 filas, título ≤ 24)
//    - Contacto: type: "contacts" con name.formatted_name y phones[].phone.
// 3. Recibir: ruta GET /api/whatsapp para verificar (hub.mode, hub.verify_token,
//    hub.challenge) y POST /api/whatsapp para los mensajes. Un toque de botón
//    llega como interactive.button_reply { id, title }; una fila de lista como
//    interactive.list_reply { id, title }. El nombre viene en contacts[0].profile.name.
// 4. Ventana de 24 h: fuera de ella solo se pueden mandar plantillas aprobadas
//    (recordatorio, buen día y cierre del peluquero necesitan plantilla).
// 5. El motor no cambia: los límites ya se validan con validarSaliente().

import { validarSaliente } from "@/engine/limites";
import type { Boton, Entrante, SeccionLista } from "@/engine/tipos";
import type { Channel } from "./Channel";

export class WhatsAppCloudChannel implements Channel {
  sendText(to: string, texto: string): void {
    validarSaliente({ tipo: "texto", texto });
    throw new Error(`WhatsApp Cloud API todavía no está conectado (mensaje a ${to}).`);
  }

  sendButtons(to: string, texto: string, botones: Boton[]): void {
    validarSaliente({ tipo: "botones", texto, botones });
    throw new Error(`WhatsApp Cloud API todavía no está conectado (mensaje a ${to}).`);
  }

  sendList(to: string, texto: string, boton: string, secciones: SeccionLista[]): void {
    validarSaliente({ tipo: "lista", texto, boton, secciones });
    throw new Error(`WhatsApp Cloud API todavía no está conectado (mensaje a ${to}).`);
  }

  sendContact(to: string, texto: string, nombre: string, telefono: string): void {
    validarSaliente({ tipo: "contacto", texto, nombre, telefono });
    throw new Error(`WhatsApp Cloud API todavía no está conectado (mensaje a ${to}).`);
  }

  onIncoming(handler: (from: string, nombrePerfil: string, entrante: Entrante) => void): void {
    void handler; // TODO: lo llama la ruta del webhook (ver arriba).
  }
}
