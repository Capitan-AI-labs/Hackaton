// Con un número de Capitán compartido, ¿a qué local le escribe el cliente?
// El texto del QR ("Hola, quiero reservar en Barbería Juan") identifica el local.

import { normalizar } from "./formato";
import { LIMITES, largo } from "./limites";
import type { Saliente } from "./tipos";

export interface LocalBasico {
  slug: string;
  nombre: string;
}

export type Ruta = { tipo: "local"; slug: string } | { tipo: "preguntar"; saliente: Saliente };

export function enrutar(texto: string, localesDelCliente: LocalBasico[], todos: LocalBasico[]): Ruta {
  const n = normalizar(texto);
  // 1. El texto nombra un local (el más largo que coincida gana).
  const nombrado = [...todos]
    .sort((a, b) => b.nombre.length - a.nombre.length)
    .find((l) => n.includes(normalizar(l.nombre)));
  if (nombrado) return { tipo: "local", slug: nombrado.slug };
  // 2. Siempre le escribe al mismo.
  if (localesDelCliente.length === 1) return { tipo: "local", slug: localesDelCliente[0].slug };
  // 3. Va a varios: que elija.
  if (localesDelCliente.length > 1) {
    const corto = (t: string) => (largo(t) <= LIMITES.caracteresBoton ? t : Array.from(t).slice(0, LIMITES.caracteresBoton - 1).join("") + "…");
    if (localesDelCliente.length <= LIMITES.botonesPorMensaje) {
      return {
        tipo: "preguntar",
        saliente: {
          tipo: "botones",
          texto: "¿Dónde quieres reservar?",
          botones: localesDelCliente.map((l) => ({ id: `local:${l.slug}`, titulo: corto(l.nombre) })),
        },
      };
    }
    return {
      tipo: "preguntar",
      saliente: {
        tipo: "lista",
        texto: "¿Dónde quieres reservar?",
        boton: "Ver locales",
        secciones: [
          {
            titulo: "Locales",
            filas: localesDelCliente.slice(0, LIMITES.filasPorLista).map((l) => ({
              id: `local:${l.slug}`,
              titulo: largo(l.nombre) <= LIMITES.caracteresFila ? l.nombre : Array.from(l.nombre).slice(0, LIMITES.caracteresFila - 1).join("") + "…",
            })),
          },
        ],
      },
    };
  }
  // 4. No sabemos: que escriba el nombre del local.
  return {
    tipo: "preguntar",
    saliente: { tipo: "texto", texto: "¡Hola! ¿En qué local quieres reservar? Escríbeme su nombre." },
  };
}
