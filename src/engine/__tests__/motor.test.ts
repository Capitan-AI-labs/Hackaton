import { describe, expect, it } from "vitest";
import { a, boton, botones, ctx, cuerpo, ids, local, paso, reserva, texto, agendaDemo } from "./ayuda";
import { enrutar } from "../enrutar";
import { recordatorio, tocaRecordatorio, buenDia, cierreDelDia } from "../resumenes";
import { MINUTO } from "../tiempo";

describe("5.1 · Cliente nuevo reserva", () => {
  it("hola → nombre del local y los dos primeros libres", () => {
    const r = paso(null, texto("hola"), ctx());
    expect(cuerpo(r)).toBe("Barbería Juan 💈\n¿Cuándo vienes?");
    expect(botones(r)).toEqual(["Hoy 16:00", "Hoy 17:30", "Otra hora"]);
    expect(r.estado.paso).toBe("hora");
    expect(r.efectos).toEqual([]);
  });

  it("toca la hora → ¿Qué te hacemos? con los tres servicios", () => {
    const c = ctx();
    const r1 = paso(null, texto("hola"), c);
    const r2 = paso(r1.estado, boton(ids(r1)[0], "Hoy 16:00"), c);
    expect(cuerpo(r2)).toBe("¿Qué te hacemos?");
    expect(botones(r2)).toEqual(["Corte Bs 20", "Corte+barba Bs 30", "Barba Bs 10"]);
  });

  it("toca el servicio → Listo, con la reserva y el aviso al dueño", () => {
    const c = ctx();
    const r1 = paso(null, texto("hola"), c);
    const r2 = paso(r1.estado, boton(ids(r1)[0]), c);
    const r3 = paso(r2.estado, boton(ids(r2)[0], "Corte Bs 20"), c);
    expect(cuerpo(r3)).toBe('Listo, Andrea ✅\nHoy 16:00 · Corte · Bs 20\nSi no puedes venir, escribe "cancelar".');
    expect(r3.efectos).toContainEqual(expect.objectContaining({ tipo: "crear_reserva", inicio: a("16:00"), fin: a("16:30"), servicioId: 1, precioBs: 20, nombre: "Andrea" }));
    expect(r3.efectos).toContainEqual({ tipo: "avisar_dueno", texto: "Nueva reserva: Andrea, hoy 16:00, corte Bs 20" });
    expect(r3.estado.paso).toBe("libre");
  });

  it("son 3 toques en total para el cliente nuevo (hola + hora + servicio)", () => {
    const c = ctx();
    let r = paso(null, texto("hola"), c);
    r = paso(r.estado, boton(ids(r)[0]), c);
    r = paso(r.estado, boton(ids(r)[0]), c);
    expect(r.efectos.some((e) => e.tipo === "crear_reserva")).toBe(true);
  });
});

describe("5.2 · Cliente que vuelve (dos toques)", () => {
  it("hola → ¿Lo de siempre? con su servicio y la primera hora libre", () => {
    const r = paso(null, texto("hola"), ctx({ nombre: "Luis", habitual: 1 }));
    expect(cuerpo(r)).toBe("Hola Luis 👋 ¿Lo de siempre?");
    expect(botones(r)).toEqual(["Corte, hoy 16:00", "Otra hora", "Otro servicio"]);
  });

  it("un toque en lo de siempre → reserva lista", () => {
    const c = ctx({ nombre: "Luis", habitual: 1 });
    const r1 = paso(null, texto("hola"), c);
    const r2 = paso(r1.estado, boton(ids(r1)[0], "Corte, hoy 16:00"), c);
    expect(cuerpo(r2)).toBe('Listo, Luis ✅\nHoy 16:00 · Corte · Bs 20\nSi no puedes venir, escribe "cancelar".');
    expect(r2.efectos[0]).toMatchObject({ tipo: "crear_reserva", inicio: a("16:00"), servicioId: 1 });
  });

  it("[Otra hora] mantiene su servicio: elige hora y queda reservado", () => {
    const c = ctx({ nombre: "Luis", habitual: 1 });
    const r1 = paso(null, texto("hola"), c);
    const r2 = paso(r1.estado, boton("otra_hora"), c);
    expect(r2.salientes[0].tipo).toBe("lista");
    expect(ids(r2)).not.toContain(`h:${a("16:00")}`);
    const r3 = paso(r2.estado, { tipo: "lista", id: `h:${a("18:00")}`, titulo: "18:00" }, c);
    expect(cuerpo(r3)).toContain("Hoy 18:00 · Corte · Bs 20");
  });

  it("[Otro servicio] mantiene la hora: elige servicio y queda reservado", () => {
    const c = ctx({ nombre: "Luis", habitual: 1 });
    const r1 = paso(null, texto("hola"), c);
    const r2 = paso(r1.estado, boton("otro_serv"), c);
    expect(cuerpo(r2)).toBe("¿Qué te hacemos?");
    const r3 = paso(r2.estado, boton("s:3", "Barba Bs 10"), c);
    expect(cuerpo(r3)).toContain("Hoy 16:00 · Barba · Bs 10");
  });

  it("si el botón no entra en 20 caracteres, se acorta sin perder la hora", () => {
    const r = paso(null, texto("hola"), ctx({ nombre: "Marco", habitual: 2, ahora: a("08:00") }));
    // "Corte+barba, hoy 9:00" tiene 21 caracteres.
    expect(botones(r)[0]).toBe("Sí, hoy 9:00");
    expect(cuerpo(r)).toBe("Hola Marco 👋 ¿Lo de siempre? Corte y barba, hoy 9:00.");
  });
});

describe("5.3 · Casos que el motor cubre", () => {
  it("local con un solo servicio: se salta la pregunta del servicio", () => {
    const l = local("peluqueria", [["Corte", "Corte", 25]]);
    const c = ctx({ local: l });
    const r1 = paso(null, texto("hola"), c);
    const r2 = paso(r1.estado, boton(ids(r1)[0]), c);
    expect(cuerpo(r2)).toContain("Hoy 16:00 · Corte · Bs 25");
  });

  it("[Otra hora]: lista con los siguientes libres de hoy y mañana, máximo 10 filas", () => {
    const c = ctx();
    const r1 = paso(null, texto("hola"), c);
    const r2 = paso(r1.estado, boton("otra_hora"), c);
    const s = r2.salientes[0];
    expect(s.tipo).toBe("lista");
    if (s.tipo !== "lista") return;
    expect(s.secciones.map((x) => x.titulo)).toEqual(["Hoy", "Mañana"]);
    expect(s.secciones.flatMap((x) => x.filas).length).toBeLessThanOrEqual(10);
    expect(s.secciones[0].filas.map((f) => f.titulo)).toEqual(["18:00", "19:00", "19:30"]);
    expect(s.secciones[1].filas[0].titulo).toBe("9:00");
  });

  it("más de 3 servicios: lista en vez de botones", () => {
    const l = local("unas", [["Manicure", "Manicure", 40], ["Pedicure", "Pedicure", 50], ["Acrílicas", "Acrílicas", 120], ["Kapping gel", "Kapping", 80]]);
    const c = ctx({ local: l, ahora: a("10:00"), reservas: [], bloqueos: [] });
    const r1 = paso(null, texto("hola"), c);
    const r2 = paso(r1.estado, boton(ids(r1)[0]), c);
    expect(r2.salientes[0].tipo).toBe("lista");
    expect(botones(r2)).toContain("Servicios Kapping gel");
  });

  it("texto que no entiende: repite los botones y agrega la pista del contacto", () => {
    const c = ctx();
    const r1 = paso(null, texto("hola"), c);
    const r2 = paso(r1.estado, texto("jajaja ok mmm"), c);
    expect(cuerpo(r2)).toBe('¿Cuándo vienes?\nSi prefieres, escribe "Juan" y te paso su contacto.');
    expect(botones(r2)).toEqual(["Hoy 16:00", "Hoy 17:30", "Otra hora"]);
    expect(r2.efectos).toContainEqual({ tipo: "evento", nombre: "no_entendido" });
  });

  it('escribe "Juan" o "hablar": le pasa el contacto y avisa al dueño', () => {
    for (const t of ["Juan", "quiero hablar con alguien"]) {
      const r = paso(null, texto(t), ctx());
      expect(r.salientes[0]).toEqual({ tipo: "contacto", texto: "Te paso su contacto 👉", nombre: "Juan", telefono: "+591 70000001" });
      expect(r.efectos[0]).toMatchObject({ tipo: "avisar_dueno" });
    }
  });

  it("fuera de horario: Hoy ya cerramos. ¿Mañana?", () => {
    const r = paso(null, texto("hola"), ctx({ ahora: a("20:30") }));
    expect(cuerpo(r)).toBe("Barbería Juan 💈\nHoy ya cerramos. ¿Mañana?");
    expect(botones(r)).toEqual(["Mañana 9:00", "Mañana 9:30", "Otra hora"]);
  });

  it("sábado de noche: el siguiente día hábil es el lunes", () => {
    const r = paso(null, texto("hola"), ctx({ ahora: a("21:00", "2026-12-19"), reservas: [], bloqueos: [] }));
    expect(cuerpo(r)).toBe("Barbería Juan 💈\nHoy ya cerramos. ¿El lunes?");
    expect(botones(r)).toEqual(["Lunes 9:00", "Lunes 9:30", "Otra hora"]);
  });

  it("día sin atención (domingo): ofrece el siguiente día hábil", () => {
    const r = paso(null, texto("hola"), ctx({ ahora: a("11:00", "2026-12-20"), reservas: [], bloqueos: [] }));
    expect(cuerpo(r)).toBe("Barbería Juan 💈\nHoy no atendemos. ¿Mañana?");
    expect(botones(r)).toEqual(["Mañana 9:00", "Mañana 9:30", "Otra hora"]);
  });

  it("cliente que vuelve fuera de horario: lo de siempre, mañana", () => {
    const r = paso(null, texto("hola"), ctx({ ahora: a("20:30"), nombre: "Luis", habitual: 1 }));
    expect(cuerpo(r)).toBe("Hola Luis 👋 Hoy ya cerramos. ¿Lo de siempre, mañana?");
    expect(botones(r)).toEqual(["Corte, mañana 9:00", "Otra hora", "Otro servicio"]);
  });

  it('"cancelar" con reserva activa: cancela, avisa y ofrece otra hora', () => {
    const propia = reserva(a("16:00"), 1, { nombre: "Luis", telefono: "+591 70000101" });
    const r = paso(null, texto("cancelar"), ctx({ nombre: "Luis", reservaPropia: propia }));
    expect(cuerpo(r)).toBe("Cancelada tu reserva de hoy 16:00. ¿Quieres otra hora?");
    expect(botones(r)).toEqual(["Hoy 17:30", "Hoy 18:00", "Otra hora"]);
    expect(r.efectos).toContainEqual({ tipo: "cancelar_reserva", reservaId: propia.id });
    expect(r.efectos).toContainEqual({ tipo: "avisar_dueno", texto: "Luis canceló las 16:00. Quedó libre." });
  });

  it('"cancelar" sin reserva', () => {
    const r = paso(null, texto("Cancelar"), ctx());
    expect(cuerpo(r)).toBe("No tienes reservas pendientes.");
    expect(r.efectos).toEqual([]);
  });

  it('ya tiene reserva y escribe "hola"', () => {
    const propia = reserva(a("16:00"), 1, { nombre: "Luis" });
    const r = paso(null, texto("hola"), ctx({ nombre: "Luis", habitual: 1, reservaPropia: propia }));
    expect(cuerpo(r)).toBe("Tienes reserva hoy 16:00.");
    expect(botones(r)).toEqual(["Cambiar hora", "Cancelar", "Está bien"]);
  });

  it("cambiar hora: mueve la reserva y avisa al dueño", () => {
    const propia = reserva(a("16:00"), 1, { nombre: "Luis" });
    const c = ctx({ nombre: "Luis", habitual: 1, reservaPropia: propia });
    const r1 = paso(null, texto("hola"), c);
    const r2 = paso(r1.estado, boton("cambiar"), c);
    expect(cuerpo(r2)).toBe("¿A qué hora te la cambio?");
    expect(botones(r2)).toEqual(["Hoy 17:30", "Hoy 18:00", "Otra hora"]);
    const r3 = paso(r2.estado, boton(ids(r2)[0]), c);
    expect(r3.efectos[0]).toEqual({ tipo: "mover_reserva", reservaId: propia.id, inicio: a("17:30"), fin: a("18:00") });
    expect(r3.efectos[1]).toEqual({ tipo: "avisar_dueno", texto: "Luis cambió su hora: ahora hoy 17:30 (antes 16:00)." });
    expect(cuerpo(r3)).toContain("Cambiamos tu hora.\nHoy 17:30 · Corte · Bs 20");
  });

  it("dos clientes tocan el mismo horario: gana el primero; al segundo se le ofrecen los siguientes", () => {
    const c1 = ctx();
    const r1 = paso(null, texto("hola"), c1);
    // Mientras tanto, otro cliente tomó las 16:00.
    const demo = agendaDemo();
    const c2 = ctx({ reservas: [...demo.reservas, reserva(a("16:00"), 1, { nombre: "Luis" })] });
    const r2 = paso(r1.estado, boton(`h:${a("16:00")}`, "Hoy 16:00"), c2);
    expect(cuerpo(r2)).toBe("Uy, ese horario se acaba de ocupar.");
    expect(botones(r2)).toEqual(["Hoy 17:30", "Hoy 18:00", "Otra hora"]);
    expect(r2.efectos).toEqual([]);
  });

  it("el horario elegido ya pasó (tardó en responder)", () => {
    const r1 = paso(null, texto("hola"), ctx());
    const tarde = ctx({ ahora: a("16:05") });
    const r2 = paso(r1.estado, boton(`h:${a("16:00")}`), tarde);
    expect(cuerpo(r2)).toBe("Ese horario ya pasó.");
    expect(botones(r2)[0]).toBe("Hoy 17:30");
  });

  it("cliente que va a dos locales: ¿Dónde quieres reservar?", () => {
    const locales = [{ slug: "barberia-juan", nombre: "Barbería Juan" }, { slug: "unas-carla", nombre: "Uñas Carla" }];
    const r = enrutar("hola", locales, locales);
    expect(r.tipo).toBe("preguntar");
    if (r.tipo === "preguntar" && r.saliente.tipo === "botones") {
      expect(r.saliente.texto).toBe("¿Dónde quieres reservar?");
      expect(r.saliente.botones.map((b) => b.titulo)).toEqual(["Barbería Juan", "Uñas Carla"]);
    } else throw new Error("esperaba botones");
    expect(enrutar("Hola, quiero reservar en Barbería Juan", locales, locales)).toEqual({ tipo: "local", slug: "barberia-juan" });
    expect(enrutar("hola", [locales[1]], locales)).toEqual({ tipo: "local", slug: "unas-carla" });
  });

  it("entiende horas escritas: «a las 6» → 18:00 y pregunta el servicio", () => {
    const c = ctx();
    const r1 = paso(null, texto("hola"), c);
    const r2 = paso(r1.estado, texto("a las 6"), c);
    expect(cuerpo(r2)).toBe("¿Qué te hacemos?");
    expect(r2.estado.hora).toBe(a("18:00"));
  });

  it("hora escrita ocupada: ofrece las más cercanas", () => {
    const c = ctx();
    const r1 = paso(null, texto("hola"), c);
    const r2 = paso(r1.estado, texto("17:00"), c);
    expect(cuerpo(r2)).toBe("Uy, ese horario se acaba de ocupar.");
    const r3 = paso(r1.estado, texto("16:15"), c);
    expect(cuerpo(r3)).toBe("A las 16:15 no tengo.");
    expect(botones(r3)).toEqual(["Hoy 16:00", "Hoy 17:30", "Otra hora"]);
  });

  it("entiende el servicio escrito", () => {
    const c = ctx();
    let r = paso(null, texto("hola"), c);
    r = paso(r.estado, boton(ids(r)[0]), c);
    r = paso(r.estado, texto("corte y barba porfa"), c);
    expect(cuerpo(r)).toContain("Hoy 16:00 · Corte y barba · Bs 30");
  });
});

describe("5.4 · Recordatorio una hora antes", () => {
  const l = local();
  const r = reserva(a("16:00"), 1, { nombre: "Luis", telefono: "+591 70000101", creado: a("10:00") });

  it("el texto y los botones", () => {
    const s = recordatorio(r, l);
    expect(s).toEqual({
      tipo: "botones",
      texto: "Luis, te esperamos a las 16:00 en Barbería Juan.",
      botones: [{ id: `voy:${r.id}`, titulo: "Voy" }, { id: `novoy:${r.id}`, titulo: "No voy" }],
    });
  });

  it("toca una hora antes y solo si reservó con tiempo", () => {
    expect(tocaRecordatorio(r, a("14:30"))).toBe(false);
    expect(tocaRecordatorio(r, a("15:01"))).toBe(true);
    expect(tocaRecordatorio({ ...r, creado: a("15:00") }, a("15:10"))).toBe(false);
    expect(tocaRecordatorio({ ...r, estado: "confirmada" }, a("15:10"))).toBe(false);
  });

  it("[Voy] confirma sin avisar al dueño", () => {
    const out = paso(null, boton(`voy:${r.id}`, "Voy"), ctx({ nombre: "Luis", reservaPropia: r, ahora: a("15:05") }));
    expect(out.efectos).toEqual([{ tipo: "confirmar_reserva", reservaId: r.id }]);
  });

  it("[No voy] libera el horario y avisa al dueño", () => {
    const out = paso(null, boton(`novoy:${r.id}`, "No voy"), ctx({ nombre: "Luis", reservaPropia: r, ahora: a("15:05") }));
    expect(out.efectos).toContainEqual({ tipo: "cancelar_reserva", reservaId: r.id });
    expect(out.efectos).toContainEqual({ tipo: "avisar_dueno", texto: "Luis canceló las 16:00. Quedó libre." });
  });
});

describe("5.5 · Mensajes al peluquero", () => {
  const l = local();
  it("buen día", () => {
    const rs = [reserva(a("09:30")), reserva(a("11:00")), reserva(a("12:00")), reserva(a("15:00")), reserva(a("17:00")), reserva(a("18:30"))];
    expect(buenDia(l, rs, a("08:30"))).toEqual({ tipo: "texto", texto: "Buen día Juan. Hoy tienes 6 reservas, la primera a las 9:30." });
  });

  it("cierre del día con la pregunta de si vinieron todos", () => {
    const llego = (h: string, p: number, origen: "bot" | "sin_reserva" = "bot") => reserva(a(h), 1, { estado: "llego", precioBs: p, origen });
    const rs = [
      llego("09:00", 20), llego("09:30", 20), llego("10:00", 30), llego("10:47", 10, "sin_reserva"), llego("12:00", 20),
      llego("14:00", 20), llego("14:38", 20, "sin_reserva"), llego("16:00", 20), llego("16:20", 20, "sin_reserva"),
      reserva(a("13:00"), 1, { estado: "no_vino" }),
      reserva(a("18:30"), 1, { estado: "reservada" }),
    ];
    const s = cierreDelDia(l, rs, a("20:00"));
    expect(s[0]).toEqual({ tipo: "texto", texto: "Hoy hiciste Bs 180 con 9 cortes. 1 no vino." });
    expect(s[1]).toMatchObject({ tipo: "botones", texto: "¿Vinieron todos?", botones: [{ titulo: "Sí, todos" }, { titulo: "Revisar" }] });
  });

  it("sin reservas sin marcar no pregunta nada", () => {
    expect(cierreDelDia(l, [], a("20:00"))).toEqual([{ tipo: "texto", texto: "Hoy hiciste Bs 0 con 0 cortes. Nadie faltó." }]);
  });

  void MINUTO;
});
