import { describe, expect, it } from "vitest";
import { responderDueno, type ContextoDueno } from "../dueno";
import { a, agendaDemo, local, reserva } from "./ayuda";
import type { Entrante, Reserva } from "../tipos";

const t = (x: string): Entrante => ({ tipo: "texto", texto: x });

function ctxDueno(ahora = a("15:20"), extra: Reserva[] = []): ContextoDueno {
  const demo = agendaDemo();
  const llego = (h: string, p: number) => reserva(a(h), 1, { estado: "llego", precioBs: p });
  return {
    ahora,
    local: local(),
    reservas: [...demo.reservas, llego("09:00", 20), llego("10:30", 30), reserva(a("13:00"), 1, { estado: "no_vino" }), ...extra],
    bloqueos: demo.bloqueos,
    urlApp: "http://localhost:3000/p/barberia-juan?k=demo",
  };
}

const primerTexto = (r: ReturnType<typeof responderDueno>) => (r.salientes[0].tipo === "texto" ? r.salientes[0].texto : "");

describe("Comandos del peluquero", () => {
  it("hoy → su agenda", () => {
    const r = responderDueno(t("Hoy"), ctxDueno());
    expect(primerTexto(r)).toBe(
      "Hoy tienes 2 reservas:\n17:00 Marco · Corte y barba\n18:30 Dani · Corte\nLibres: 15:30, 16:00, 17:30, 18:00, 19:00 y 19:30.",
    );
    expect(r.efectos).toContainEqual({ tipo: "evento", nombre: "uso_dueno" });
  });

  it("ocupado 1 hora → bloquea desde ahora y avisa si choca con alguien", () => {
    const r = responderDueno(t("ocupado 1 hora"), ctxDueno(a("16:10")));
    expect(primerTexto(r)).toBe("Listo. No ofrezco horarios hasta las 17:10.\nOjo: Marco a las 17:00 sigue en pie.");
    expect(r.efectos).toContainEqual({ tipo: "bloquear", inicio: a("16:10"), fin: a("17:10"), motivo: "Ocupado" });
  });

  it("ocupado 30 → bloquea 30 minutos", () => {
    const r = responderDueno(t("Ocupado 30"), ctxDueno());
    expect(primerTexto(r)).toBe("Listo. No ofrezco horarios hasta las 15:50.");
    expect(r.efectos).toContainEqual({ tipo: "bloquear", inicio: a("15:20"), fin: a("15:50"), motivo: "Ocupado" });
  });

  it("Luis 16:00 → anota una reserva hablada", () => {
    const r = responderDueno(t("Luis 16:00"), ctxDueno());
    expect(primerTexto(r)).toBe("Anotado: Luis, hoy 16:00 · Corte.");
    expect(r.efectos).toContainEqual({ tipo: "anotar_reserva", inicio: a("16:00"), fin: a("16:30"), nombre: "Luis", servicioId: 1, precioBs: 20 });
  });

  it("Luis 17:30 → respeta los minutos", () => {
    const r = responderDueno(t("Luis 17:30"), ctxDueno());
    expect(primerTexto(r)).toBe("Anotado: Luis, hoy 17:30 · Corte.");
  });

  it("Ana 6 barba → entiende la tarde y el servicio", () => {
    const r = responderDueno(t("Ana 6 barba"), ctxDueno());
    expect(primerTexto(r)).toBe("Anotado: Ana, hoy 18:00 · Barba.");
  });

  it("no deja anotar encima de otra reserva", () => {
    const r = responderDueno(t("Luis 17:00"), ctxDueno());
    expect(primerTexto(r)).toBe("A las 17:00 ya tienes a Marco.");
    expect(r.efectos.some((e) => e.tipo === "anotar_reserva")).toBe(false);
  });

  it("anota igual en un horario que él mismo bloqueó", () => {
    const r = responderDueno(t("Luis 16:30"), ctxDueno());
    expect(primerTexto(r)).toBe("Anotado: Luis, hoy 16:30 · Corte.");
    expect(r.efectos).toContainEqual({ tipo: "anotar_reserva", inicio: a("16:30"), fin: a("17:00"), nombre: "Luis", servicioId: 1, precioBs: 20 });
  });

  it("cerrado hoy → no ofrece más horarios hoy", () => {
    const r = responderDueno(t("cerrado hoy"), ctxDueno());
    expect(primerTexto(r)).toBe("Listo. Hoy ya no ofrezco más horarios.\nOjo: todavía tienes 2 reservas hoy (17:00 Marco y 18:30 Dani).");
    expect(r.efectos).toContainEqual({ tipo: "bloquear", inicio: a("15:20"), fin: a("20:00"), motivo: "Cerrado" });
  });

  it("plata → lo que lleva hoy", () => {
    expect(primerTexto(responderDueno(t("PLATA"), ctxDueno()))).toBe("Hoy llevas Bs 50 con 2 cortes. 1 no vino.");
  });

  it("[Sí, todos] marca como llegados a los que quedaron sin marcar", () => {
    const r = responderDueno({ tipo: "boton", id: "todos_si", titulo: "Sí, todos" }, ctxDueno(a("20:05")));
    expect(primerTexto(r)).toBe("Listo. Hoy hiciste Bs 100 con 4 cortes.");
    expect(r.efectos.find((e) => e.tipo === "marcar_llego")).toBeTruthy();
  });

  it("texto desconocido → ayuda", () => {
    expect(primerTexto(responderDueno(t("qué onda"), ctxDueno()))).toContain("No te entendí.");
  });
});
