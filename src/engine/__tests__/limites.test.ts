import { describe, expect, it } from "vitest";
import { problemasDeSaliente, validarSaliente, LimiteWhatsAppError, LIMITES } from "../limites";
import { responder } from "../motor";
import { ESTADO_INICIAL, type Contexto, type Entrante, type EstadoConv, type Rubro, type Saliente } from "../tipos";
import { RUBROS, VERTICALES } from "../verticales";
import { recordatorio, cierreDelDia } from "../resumenes";
import { enrutar } from "../enrutar";
import { a, ctx, local, reserva } from "./ayuda";
import { sugerirNombreCorto, tituloBotonServicio } from "../formato";

function opciones(s: Saliente): Entrante[] {
  if (s.tipo === "botones") return s.botones.map((b) => ({ tipo: "boton", id: b.id, titulo: b.titulo }));
  if (s.tipo === "lista") return s.secciones.flatMap((x) => x.filas.map((f) => ({ tipo: "lista" as const, id: f.id, titulo: f.titulo })));
  return [];
}

/** Recorre todos los botones posibles hasta cierta profundidad, validando cada mensaje. */
function explorar(c: Contexto, estado: EstadoConv, entrante: Entrante, profundidad: number, vistos: { n: number }) {
  const r = responder(estado, entrante, c);
  for (const s of r.salientes) {
    const p = problemasDeSaliente(s);
    if (p.length) throw new Error(`${p.join("; ")} en ${JSON.stringify(s)}`);
    vistos.n++;
  }
  if (profundidad === 0) return;
  const ultimo = r.salientes[r.salientes.length - 1];
  for (const o of opciones(ultimo).slice(0, 4)) explorar(c, r.estado, o, profundidad - 1, vistos);
}

const HORAS = ["06:00", "08:59", "09:00", "12:10", "15:20", "18:45", "19:31", "19:50", "20:30", "23:59"];
const DIAS = ["2026-12-14", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"];

describe("Límites de WhatsApp (3 botones, 20 caracteres, 10 filas) con los tres rubros", () => {
  for (const rubro of RUBROS as Rubro[]) {
    it(`${rubro}: ningún recorrido se pasa de los límites`, () => {
      const vistos = { n: 0 };
      for (const dia of DIAS) {
        for (const h of HORAS) {
          const ahora = a(h, dia);
          const l = local(rubro);
          for (const tipo of ["nuevo", "vuelve", "con_reserva"] as const) {
            const propia = tipo === "con_reserva" ? reserva(ahora + 3 * 3_600_000, 1, { nombre: "Luis" }) : null;
            const c = ctx({ local: l, ahora, nombre: "Luis", habitual: tipo === "vuelve" ? 1 : null, reservaPropia: propia, reservas: [], bloqueos: [] });
            for (const t of ["hola", "cancelar", "xyz", "Juan", "a las 5", "mañana"]) {
              explorar(c, ESTADO_INICIAL, { tipo: "texto", texto: t }, 3, vistos);
            }
          }
        }
      }
      expect(vistos.n).toBeGreaterThan(500);
    });

    it(`${rubro}: los mensajes automáticos respetan los límites`, () => {
      const l = local(rubro);
      validarSaliente(recordatorio(reserva(a("16:00"), 1, { nombre: "Maximiliano Alejandro" }), l));
      for (const s of cierreDelDia(l, [reserva(a("10:00"))], a("20:00"))) validarSaliente(s);
    });

    it(`${rubro}: los servicios por defecto entran en un botón`, () => {
      for (const [nombre, precio] of VERTICALES[rubro].serviciosBase) {
        const corto = sugerirNombreCorto(nombre, precio);
        expect(tituloBotonServicio(corto, precio).length).toBeLessThanOrEqual(LIMITES.caracteresBoton);
      }
    });
  }

  it("el canal explota si el motor intenta pasarse", () => {
    const cuatro: Saliente = { tipo: "botones", texto: "x", botones: ["a", "b", "c", "d"].map((id) => ({ id, titulo: id })) };
    expect(() => validarSaliente(cuatro)).toThrow(LimiteWhatsAppError);
    const largo: Saliente = { tipo: "botones", texto: "x", botones: [{ id: "a", titulo: "Corte de pelo con barba Bs 30" }] };
    expect(() => validarSaliente(largo)).toThrow(/20/);
    const once: Saliente = {
      tipo: "lista", texto: "x", boton: "Ver",
      secciones: [{ titulo: "Hoy", filas: Array.from({ length: 11 }, (_, i) => ({ id: `f${i}`, titulo: `${i}` })) }],
    };
    expect(() => validarSaliente(once)).toThrow(/10/);
    const fila: Saliente = { tipo: "lista", texto: "x", boton: "Ver", secciones: [{ titulo: "Hoy", filas: [{ id: "a", titulo: "Una fila con un título demasiado largo" }] }] };
    expect(() => validarSaliente(fila)).toThrow(/24/);
  });

  it("nombres cortos sugeridos para servicios largos", () => {
    expect(sugerirNombreCorto("Corte y barba", 30)).toBe("Corte+barba");
    const corto = sugerirNombreCorto("Alisado permanente con keratina", 350);
    expect(tituloBotonServicio(corto, 350).length).toBeLessThanOrEqual(20);
  });

  it("el enrutador respeta los límites con muchos locales", () => {
    const muchos = Array.from({ length: 14 }, (_, i) => ({ slug: `l${i}`, nombre: `Peluquería de la esquina número ${i}` }));
    const r = enrutar("hola", muchos, muchos);
    if (r.tipo !== "preguntar") throw new Error("esperaba pregunta");
    validarSaliente(r.saliente);
    const dos = enrutar("hola", muchos.slice(0, 2), muchos);
    if (dos.tipo !== "preguntar") throw new Error("esperaba pregunta");
    validarSaliente(dos.saliente);
  });
});
