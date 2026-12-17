// Los datos de ejemplo cuentan la historia del pitch: un viernes, la semana
// va Bs 820 contra Bs 730 de la anterior, y el martes está flojo.

import { describe, expect, it } from "vitest";
import { calcularPlata } from "@/engine/plata";
import { DIA, inicioDelDia, msDeClaveYHora } from "@/engine/tiempo";
import { abrirDb } from "../db";
import { ahoraDe } from "../reloj";
import { localPorSlug, reservasEntre } from "../repo";
import { sembrarTodo } from "../semilla";

const Z = "America/La_Paz";

function plataDelDemo(realAhora: number) {
  const d = abrirDb(":memory:");
  sembrarTodo(d, realAhora);
  const fila = localPorSlug(d, "barberia-juan")!;
  const ahora = ahoraDe(d, fila, realAhora);
  const desde = inicioDelDia(ahora, Z);
  const reservas = reservasEntre(d, fila.id, desde - 70 * DIA, desde + DIA);
  return { plata: calcularPlata(reservas, ahora, Z, "cortes", "corte", () => ""), reservas, d, fila, ahora };
}

describe("datos de ejemplo", () => {
  it("un viernes: Bs 820 contra Bs 730, 41 cortes, 3 no vinieron, 6 sin reserva y martes flojo", () => {
    // Viernes 18 de diciembre de 2026, 10:00 en La Paz (el demo pone las 15:20).
    const { plata } = plataDelDemo(msDeClaveYHora("2026-12-18", "10:00", Z));
    expect(plata.hoy.monto).toBe(140);
    expect(plata.hoy.cifras.cortes).toBe(7);
    expect(plata.hoy.cifras.noVino).toBe(1);
    expect(plata.semana.monto).toBe(820);
    expect(plata.semana.comparacion?.texto).toBe("↑ Bs 90 más que la semana pasada");
    expect(plata.semana.cifras).toMatchObject({ cortes: 41, noVino: 3, sinReserva: 6 });
    expect(plata.frase).toBe("Tu martes está flojo.");
  });

  it("un domingo (no atiende) usa el sábado anterior", () => {
    const { ahora } = plataDelDemo(msDeClaveYHora("2026-12-20", "11:00", Z));
    expect(new Date(ahora).toISOString().slice(0, 10)).toBe("2026-12-19");
  });

  it("hoy: 7 atendidos que suman Bs 140, Marco 17:00 y Dani 18:30 pendientes, sin horarios repetidos", () => {
    const { reservas, ahora, d, fila } = plataDelDemo(msDeClaveYHora("2026-12-17", "04:00", Z));
    const desde = inicioDelDia(ahora, Z);
    const deHoy = reservas.filter((r) => r.inicio >= desde && r.inicio < desde + DIA);
    const pendientes = deHoy.filter((r) => r.estado === "reservada").map((r) => r.nombre);
    expect(pendientes).toEqual(["Marco", "Dani"]);
    const repetidos = d
      .prepare(
        "SELECT inicio, COUNT(*) n FROM appointments WHERE tenant_id = ? AND estado IN ('reservada','confirmada','llego') AND origen <> 'sin_reserva' GROUP BY inicio HAVING n > 1",
      )
      .all(fila.id);
    expect(repetidos).toEqual([]);
  });

  it("quien llega antes de su hora también suma en la semana", () => {
    const { reservas, ahora } = plataDelDemo(msDeClaveYHora("2026-12-18", "10:00", Z));
    const marco = reservas.find((r) => r.nombre === "Marco" && r.estado === "reservada")!;
    const marcadas = reservas.map((r) => (r.id === marco.id ? { ...r, estado: "llego" as const } : r));
    const p = calcularPlata(marcadas, ahora, Z, "cortes", "corte", () => "");
    expect(p.hoy.monto).toBe(170);
    expect(p.semana.monto).toBe(850);
  });
});
